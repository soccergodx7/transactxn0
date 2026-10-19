CREATE OR REPLACE FUNCTION public.admin_disable_security_code(p_user_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin')
     OR (public.has_role(auth.uid(), 'virtual_admin')
         AND EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id AND created_by_admin = auth.uid()))) THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;
  UPDATE public.user_security SET security_code_enabled = false, security_code_hash = NULL,
    account_locked_until = NULL, failed_verification_attempts = 0, last_failed_attempt = NULL,
    backup_codes = '[]'::jsonb, backup_codes_generated_at = NULL, updated_at = now()
  WHERE user_id = p_user_id;
  INSERT INTO public.admin_activities (admin_id, action, details)
  VALUES (auth.uid(), 'security_code_disabled', jsonb_build_object('target_user_id', p_user_id, 'disabled_at', now())::text);
  RETURN jsonb_build_object('success', true, 'user_id', p_user_id);
END;
$function$;