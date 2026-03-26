
-- Update admin_create_transaction (5-param version) to allow virtual admins
CREATE OR REPLACE FUNCTION public.admin_create_transaction(p_account_id uuid, p_transaction_type transaction_type, p_amount numeric, p_description text DEFAULT NULL::text, p_status transaction_status DEFAULT 'completed'::transaction_status)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_transaction_id UUID;
BEGIN
  IF NOT is_any_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_amount IS NULL OR p_amount = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Amount cannot be zero');
  END IF;

  IF p_amount::TEXT ~ '\.\d{3,}' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Amount must have at most 2 decimal places');
  END IF;

  INSERT INTO transactions (
    account_id, transaction_type, amount, description, status, completed_at, created_by
  ) VALUES (
    p_account_id, p_transaction_type, p_amount, p_description, p_status,
    CASE WHEN p_status = 'completed' THEN now() ELSE NULL END,
    auth.uid()
  )
  RETURNING id INTO new_transaction_id;

  IF p_status = 'completed' THEN
    UPDATE accounts SET balance = balance + p_amount WHERE id = p_account_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'transaction_id', new_transaction_id);
END;
$function$;

-- Update admin_create_transaction (6-param version with date) to allow virtual admins
CREATE OR REPLACE FUNCTION public.admin_create_transaction(p_account_id uuid, p_transaction_type transaction_type, p_amount numeric, p_description text DEFAULT NULL::text, p_status transaction_status DEFAULT 'completed'::transaction_status, p_transaction_date timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  new_transaction_id UUID;
BEGIN
  IF NOT is_any_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF p_amount IS NULL OR p_amount = 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Amount cannot be zero');
  END IF;

  IF p_amount::TEXT ~ '\.\d{3,}' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Amount must have at most 2 decimal places');
  END IF;

  INSERT INTO transactions (
    account_id, transaction_type, amount, description, status, completed_at, created_by, created_at
  ) VALUES (
    p_account_id, p_transaction_type, p_amount, p_description, p_status,
    CASE WHEN p_status = 'completed' THEN p_transaction_date ELSE NULL END,
    auth.uid(),
    p_transaction_date
  )
  RETURNING id INTO new_transaction_id;

  IF p_status = 'completed' THEN
    UPDATE accounts SET balance = balance + p_amount WHERE id = p_account_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'transaction_id', new_transaction_id,
    'new_balance', (SELECT balance FROM accounts WHERE id = p_account_id),
    'reference_number', (SELECT reference_number FROM transactions WHERE id = new_transaction_id)
  );
END;
$function$;

-- Update admin_update_transaction to allow virtual admins
CREATE OR REPLACE FUNCTION public.admin_update_transaction(transaction_id uuid, new_amount numeric DEFAULT NULL::numeric, new_description text DEFAULT NULL::text, new_date timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_transaction transactions%ROWTYPE;
  v_account accounts%ROWTYPE;
  v_old_amount NUMERIC;
  v_amount_difference NUMERIC;
BEGIN
  IF NOT is_any_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  SELECT * INTO v_transaction FROM transactions WHERE id = transaction_id;
  IF v_transaction.id IS NULL THEN
    RAISE EXCEPTION 'Transaction not found';
  END IF;

  SELECT * INTO v_account FROM accounts WHERE id = v_transaction.account_id;
  IF v_account.id IS NULL THEN
    RAISE EXCEPTION 'Account not found';
  END IF;

  IF new_amount IS NOT NULL THEN
    v_old_amount := v_transaction.amount;
    v_amount_difference := new_amount - v_old_amount;

    IF v_transaction.transaction_type = 'deposit' THEN
      UPDATE accounts SET balance = balance + v_amount_difference, updated_at = now() WHERE id = v_transaction.account_id;
    ELSIF v_transaction.transaction_type = 'withdrawal' THEN
      UPDATE accounts SET balance = balance + v_amount_difference, updated_at = now() WHERE id = v_transaction.account_id;
    END IF;

    UPDATE transactions SET amount = new_amount WHERE id = transaction_id;
  END IF;

  IF new_description IS NOT NULL THEN
    UPDATE transactions SET description = new_description WHERE id = transaction_id;
  END IF;

  IF new_date IS NOT NULL THEN
    UPDATE transactions SET created_at = new_date WHERE id = transaction_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Transaction updated successfully',
    'transaction_id', transaction_id
  );
END;
$function$;

-- Update admin_delete_transaction to allow virtual admins
CREATE OR REPLACE FUNCTION public.admin_delete_transaction(transaction_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_transaction RECORD;
BEGIN
  IF NOT is_any_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_transaction FROM public.transactions WHERE id = transaction_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Transaction not found');
  END IF;

  UPDATE public.accounts
  SET balance = balance - v_transaction.amount, updated_at = now()
  WHERE id = v_transaction.account_id;

  DELETE FROM public.transactions WHERE id = transaction_id;

  INSERT INTO public.admin_activities (admin_id, action, details)
  VALUES (
    auth.uid(),
    'transaction_deleted',
    jsonb_build_object(
      'transaction_id', transaction_id,
      'account_id', v_transaction.account_id,
      'amount_reversed', v_transaction.amount,
      'original_type', v_transaction.transaction_type,
      'description', v_transaction.description
    )::text
  );

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Transaction deleted and balance adjusted',
    'amount_reversed', v_transaction.amount
  );
END;
$function$;
