ALTER TYPE public.transaction_status ADD VALUE IF NOT EXISTS 'on_hold';
ALTER TYPE public.remittance_status ADD VALUE IF NOT EXISTS 'on_hold';

CREATE OR REPLACE FUNCTION public.admin_put_transfer_on_hold(
  p_transfer_id uuid,
  p_transfer_type text,
  p_admin_notes text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_remittance RECORD;
  v_transaction RECORD;
  v_linked_transaction_id uuid;
BEGIN
  IF NOT public.is_any_admin(auth.uid()) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  IF p_transfer_type = 'international' THEN
    SELECT * INTO v_remittance
    FROM public.foreign_remittances
    WHERE id = p_transfer_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'error', 'Remittance not found');
    END IF;

    IF v_remittance.status != 'pending' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Only pending transfers can be placed on hold');
    END IF;

    UPDATE public.transactions
    SET status = 'on_hold',
        reviewed_by = auth.uid(),
        reviewed_at = now()
    WHERE reference_number = v_remittance.reference_number
      AND status = 'pending'
    RETURNING id INTO v_linked_transaction_id;

    IF v_linked_transaction_id IS NULL THEN
      RAISE EXCEPTION 'Linked transaction not found or already processed';
    END IF;

    UPDATE public.foreign_remittances
    SET status = 'on_hold',
        admin_notes = NULLIF(BTRIM(p_admin_notes), ''),
        reviewed_by = auth.uid(),
        reviewed_at = now()
    WHERE id = p_transfer_id;

    INSERT INTO public.admin_activities (admin_id, action, details)
    VALUES (
      auth.uid(),
      'international_transfer_on_hold',
      'Placed international transfer ' || COALESCE(v_remittance.reference_number, p_transfer_id::text) || ' on hold. ' || COALESCE(NULLIF(BTRIM(p_admin_notes), ''), '')
    );

    RETURN jsonb_build_object('success', true, 'message', 'Transfer placed on hold');

  ELSIF p_transfer_type = 'domestic' THEN
    SELECT * INTO v_transaction
    FROM public.transactions
    WHERE id = p_transfer_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success', false, 'error', 'Transaction not found');
    END IF;

    IF v_transaction.transaction_type != 'transfer' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Transaction is not a transfer');
    END IF;

    IF v_transaction.status != 'pending' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Only pending transfers can be placed on hold');
    END IF;

    UPDATE public.transactions
    SET status = 'on_hold',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        description = CASE
          WHEN NULLIF(BTRIM(p_admin_notes), '') IS NOT NULL
            THEN description || ' (On Hold: ' || BTRIM(p_admin_notes) || ')'
          ELSE description
        END
    WHERE id = p_transfer_id;

    INSERT INTO public.admin_activities (admin_id, action, details)
    VALUES (
      auth.uid(),
      'external_transfer_on_hold',
      'Placed external transfer ' || COALESCE(v_transaction.reference_number, p_transfer_id::text) || ' on hold. ' || COALESCE(NULLIF(BTRIM(p_admin_notes), ''), '')
    );

    RETURN jsonb_build_object('success', true, 'message', 'Transfer placed on hold');
  ELSE
    RETURN jsonb_build_object('success', false, 'error', 'Invalid transfer type');
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_put_transfer_on_hold(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_put_transfer_on_hold(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_external_transfer(
  p_transaction_id uuid,
  p_approve boolean,
  p_admin_notes text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_transaction RECORD;
  v_new_balance NUMERIC;
BEGIN
  SELECT * INTO v_transaction
  FROM transactions
  WHERE id = p_transaction_id
  FOR UPDATE;

  IF v_transaction IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction not found');
  END IF;

  IF v_transaction.status NOT IN ('pending', 'on_hold') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction is not pending or on hold');
  END IF;

  IF p_approve THEN
    UPDATE transactions
    SET
      status = 'completed',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      completed_at = now(),
      description = CASE
        WHEN p_admin_notes IS NOT NULL THEN description || ' (Approved: ' || p_admin_notes || ')'
        ELSE description
      END
    WHERE id = p_transaction_id;

    INSERT INTO admin_activities (admin_id, action, details)
    VALUES (auth.uid(), 'approved_external_transfer',
      'Approved external transfer ' || v_transaction.reference_number || ' for amount ' || ABS(v_transaction.amount));

    RETURN jsonb_build_object('success', true, 'message', 'Transfer approved successfully');
  ELSE
    UPDATE accounts
    SET balance = balance + ABS(v_transaction.amount),
        updated_at = now()
    WHERE id = v_transaction.account_id
    RETURNING balance INTO v_new_balance;

    UPDATE transactions
    SET
      status = 'failed',
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      description = description || ' (Rejected: ' || COALESCE(p_admin_notes, 'by admin') || ')'
    WHERE id = p_transaction_id;

    INSERT INTO transactions (
      account_id, transaction_type, amount, balance_after, description,
      status, reference_number, created_by
    ) VALUES (
      v_transaction.account_id, 'deposit', ABS(v_transaction.amount), v_new_balance,
      'Reversal: External transfer rejected - ' || COALESCE(p_admin_notes, 'by admin'),
      'completed', 'REV-' || v_transaction.reference_number, auth.uid()
    );

    INSERT INTO admin_activities (admin_id, action, details)
    VALUES (auth.uid(), 'rejected_external_transfer',
      'Rejected external transfer ' || v_transaction.reference_number || ' for amount ' || ABS(v_transaction.amount) || '. Funds reversed.');

    RETURN jsonb_build_object('success', true, 'message', 'Transfer rejected and funds reversed to account');
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.approve_foreign_remittance(
  remittance_id uuid,
  approve boolean,
  notes text DEFAULT NULL::text,
  p_value_date date DEFAULT NULL::date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_remittance RECORD;
  v_new_balance NUMERIC;
  v_reversal_ref TEXT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  SELECT * INTO v_remittance
  FROM public.foreign_remittances
  WHERE id = remittance_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Remittance not found');
  END IF;

  IF v_remittance.status NOT IN ('pending', 'on_hold') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Remittance already processed');
  END IF;

  IF approve THEN
    UPDATE public.foreign_remittances
    SET status = 'approved',
        admin_notes = notes,
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        completed_at = now(),
        value_date = p_value_date
    WHERE id = remittance_id;

    UPDATE public.transactions
    SET status = 'completed',
        completed_at = now(),
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        description = 'International Transfer to ' || v_remittance.recipient_name || ' (Completed)'
    WHERE reference_number = v_remittance.reference_number
      AND status IN ('pending', 'on_hold');

    INSERT INTO admin_activities (admin_id, action, details)
    VALUES (auth.uid(), 'international_transfer_approved',
      'Approved international transfer of ' || v_remittance.amount || ' ' || v_remittance.currency || ' to ' || v_remittance.recipient_name);

    RETURN jsonb_build_object('success', true, 'message', 'Transfer approved successfully');
  ELSE
    UPDATE public.accounts
    SET balance = balance + v_remittance.amount,
        updated_at = now()
    WHERE id = v_remittance.account_id
    RETURNING balance INTO v_new_balance;

    UPDATE public.foreign_remittances
    SET status = 'rejected',
        admin_notes = notes,
        reviewed_at = now(),
        reviewed_by = auth.uid()
    WHERE id = remittance_id;

    UPDATE public.transactions
    SET status = 'failed',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        description = 'International Transfer to ' || v_remittance.recipient_name || ' (Rejected: ' || COALESCE(notes, 'No reason provided') || ')'
    WHERE reference_number = v_remittance.reference_number
      AND status IN ('pending', 'on_hold');

    v_reversal_ref := 'REV-' || v_remittance.reference_number;

    INSERT INTO public.transactions (
      account_id, transaction_type, amount, balance_after, description,
      status, reference_number, completed_at, reviewed_by, reviewed_at
    ) VALUES (
      v_remittance.account_id, 'deposit', v_remittance.amount, v_new_balance,
      'Reversal: International Transfer to ' || v_remittance.recipient_name || ' rejected - ' || COALESCE(notes, 'Transfer rejected by admin'),
      'completed', v_reversal_ref, now(), auth.uid(), now()
    );

    INSERT INTO admin_activities (admin_id, action, details)
    VALUES (auth.uid(), 'international_transfer_rejected',
      'Rejected international transfer of ' || v_remittance.amount || ' ' || v_remittance.currency || ' to ' || v_remittance.recipient_name || '. Funds returned to customer. Reason: ' || COALESCE(notes, 'No reason provided'));

    RETURN jsonb_build_object('success', true, 'message', 'Transfer rejected and funds returned to customer account');
  END IF;
END;
$function$;
