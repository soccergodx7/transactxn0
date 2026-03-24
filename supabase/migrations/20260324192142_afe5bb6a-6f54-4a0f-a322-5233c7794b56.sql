
-- The enum value 'virtual_admin' was already added in a previous migration.
-- Now create the is_any_admin function using plpgsql to avoid the enum literal issue.
CREATE OR REPLACE FUNCTION public.is_any_admin(_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND (role = 'admin' OR role = 'virtual_admin')
  );
END;
$$;

-- Update all RLS policies to use is_any_admin

-- profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (is_any_admin(auth.uid()));

-- accounts
DROP POLICY IF EXISTS "Admins can manage accounts" ON public.accounts;
CREATE POLICY "Admins can manage accounts" ON public.accounts FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all accounts" ON public.accounts;
CREATE POLICY "Admins can view all accounts" ON public.accounts FOR SELECT USING (is_any_admin(auth.uid()));

-- transactions
DROP POLICY IF EXISTS "Admins can manage transactions" ON public.transactions;
CREATE POLICY "Admins can manage transactions" ON public.transactions FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all transactions" ON public.transactions;
CREATE POLICY "Admins can view all transactions" ON public.transactions FOR SELECT USING (is_any_admin(auth.uid()));

-- user_roles
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (is_any_admin(auth.uid()));

-- admin_activities
DROP POLICY IF EXISTS "Admins can log own activities" ON public.admin_activities;
CREATE POLICY "Admins can log own activities" ON public.admin_activities FOR INSERT WITH CHECK (is_any_admin(auth.uid()) AND (admin_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can view activities" ON public.admin_activities;
CREATE POLICY "Admins can view activities" ON public.admin_activities FOR SELECT USING (is_any_admin(auth.uid()));

-- admin_notifications
DROP POLICY IF EXISTS "Admins can manage admin notifications" ON public.admin_notifications;
CREATE POLICY "Admins can manage admin notifications" ON public.admin_notifications FOR ALL USING (is_any_admin(auth.uid()));

-- support_tickets
DROP POLICY IF EXISTS "Admins can manage tickets" ON public.support_tickets;
CREATE POLICY "Admins can manage tickets" ON public.support_tickets FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all tickets" ON public.support_tickets;
CREATE POLICY "Admins can view all tickets" ON public.support_tickets FOR SELECT USING (is_any_admin(auth.uid()));

-- kyc_documents
DROP POLICY IF EXISTS "Admins can manage documents" ON public.kyc_documents;
CREATE POLICY "Admins can manage documents" ON public.kyc_documents FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all documents" ON public.kyc_documents;
CREATE POLICY "Admins can view all documents" ON public.kyc_documents FOR SELECT USING (is_any_admin(auth.uid()));

-- loans
DROP POLICY IF EXISTS "Admins can manage loans" ON public.loans;
CREATE POLICY "Admins can manage loans" ON public.loans FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all loans" ON public.loans;
CREATE POLICY "Admins can view all loans" ON public.loans FOR SELECT USING (is_any_admin(auth.uid()));

-- loan_applications
DROP POLICY IF EXISTS "Admins can manage loan applications" ON public.loan_applications;
CREATE POLICY "Admins can manage loan applications" ON public.loan_applications FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all loan applications" ON public.loan_applications;
CREATE POLICY "Admins can view all loan applications" ON public.loan_applications FOR SELECT USING (is_any_admin(auth.uid()));

-- loan_payments
DROP POLICY IF EXISTS "Admins can manage loan payments" ON public.loan_payments;
CREATE POLICY "Admins can manage loan payments" ON public.loan_payments FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all loan payments" ON public.loan_payments;
CREATE POLICY "Admins can view all loan payments" ON public.loan_payments FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert loan payments" ON public.loan_payments;
CREATE POLICY "Admins can insert loan payments" ON public.loan_payments FOR INSERT TO authenticated WITH CHECK (is_any_admin(auth.uid()));

-- loan_interest_rates
DROP POLICY IF EXISTS "Admins can manage interest rates" ON public.loan_interest_rates;
CREATE POLICY "Admins can manage interest rates" ON public.loan_interest_rates FOR ALL TO authenticated USING (is_any_admin(auth.uid())) WITH CHECK (is_any_admin(auth.uid()));

-- foreign_remittances
DROP POLICY IF EXISTS "Admins can manage remittances" ON public.foreign_remittances;
CREATE POLICY "Admins can manage remittances" ON public.foreign_remittances FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all remittances" ON public.foreign_remittances;
CREATE POLICY "Admins can view all remittances" ON public.foreign_remittances FOR SELECT USING (is_any_admin(auth.uid()));

-- check_deposits
DROP POLICY IF EXISTS "Admins can manage check deposits" ON public.check_deposits;
CREATE POLICY "Admins can manage check deposits" ON public.check_deposits FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all check deposits" ON public.check_deposits;
CREATE POLICY "Admins can view all check deposits" ON public.check_deposits FOR SELECT USING (is_any_admin(auth.uid()));

-- crypto_deposits
DROP POLICY IF EXISTS "Admins can manage crypto deposits" ON public.crypto_deposits;
CREATE POLICY "Admins can manage crypto deposits" ON public.crypto_deposits FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all crypto deposits" ON public.crypto_deposits;
CREATE POLICY "Admins can view all crypto deposits" ON public.crypto_deposits FOR SELECT USING (is_any_admin(auth.uid()));

-- crypto_deposit_config
DROP POLICY IF EXISTS "Admins can manage crypto config" ON public.crypto_deposit_config;
CREATE POLICY "Admins can manage crypto config" ON public.crypto_deposit_config FOR ALL USING (is_any_admin(auth.uid()));

-- email_templates
DROP POLICY IF EXISTS "Admins can manage email templates" ON public.email_templates;
CREATE POLICY "Admins can manage email templates" ON public.email_templates FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view email templates" ON public.email_templates;
CREATE POLICY "Admins can view email templates" ON public.email_templates FOR SELECT USING (is_any_admin(auth.uid()));

-- website_settings
DROP POLICY IF EXISTS "Admins can manage website settings" ON public.website_settings;
CREATE POLICY "Admins can manage website settings" ON public.website_settings FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all website settings" ON public.website_settings;
CREATE POLICY "Admins can view all website settings" ON public.website_settings FOR SELECT USING (is_any_admin(auth.uid()));

-- user_security
DROP POLICY IF EXISTS "Admins can update all security settings" ON public.user_security;
CREATE POLICY "Admins can update all security settings" ON public.user_security FOR UPDATE USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all security settings" ON public.user_security;
CREATE POLICY "Admins can view all security settings" ON public.user_security FOR SELECT USING (is_any_admin(auth.uid()));

-- notifications
DROP POLICY IF EXISTS "Admins can manage notifications" ON public.notifications;
CREATE POLICY "Admins can manage notifications" ON public.notifications FOR ALL TO authenticated USING (is_any_admin(auth.uid()));

-- account_statements
DROP POLICY IF EXISTS "Admins can manage account statements" ON public.account_statements;
CREATE POLICY "Admins can manage account statements" ON public.account_statements FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all account statements" ON public.account_statements;
CREATE POLICY "Admins can view all account statements" ON public.account_statements FOR SELECT USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can insert account statements" ON public.account_statements;
CREATE POLICY "Admins can insert account statements" ON public.account_statements FOR INSERT TO authenticated WITH CHECK (is_any_admin(auth.uid()));

-- transfer_charges
DROP POLICY IF EXISTS "Admins can manage transfer charges" ON public.transfer_charges;
CREATE POLICY "Admins can manage transfer charges" ON public.transfer_charges FOR ALL USING (is_any_admin(auth.uid()));

-- transfers
DROP POLICY IF EXISTS "Admins can manage transfers" ON public.transfers;
CREATE POLICY "Admins can manage transfers" ON public.transfers FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all transfers" ON public.transfers;
CREATE POLICY "Admins can view all transfers" ON public.transfers FOR SELECT USING (is_any_admin(auth.uid()));

-- password_reset_audit
DROP POLICY IF EXISTS "Admins can view password reset audit" ON public.password_reset_audit;
CREATE POLICY "Admins can view password reset audit" ON public.password_reset_audit FOR SELECT USING (is_any_admin(auth.uid()));

-- security_code_verification_attempts
DROP POLICY IF EXISTS "Admins can view all verification attempts" ON public.security_code_verification_attempts;
CREATE POLICY "Admins can view all verification attempts" ON public.security_code_verification_attempts FOR SELECT USING (is_any_admin(auth.uid()));

-- payees
DROP POLICY IF EXISTS "Admins can view all payees" ON public.payees;
CREATE POLICY "Admins can view all payees" ON public.payees FOR SELECT USING (is_any_admin(auth.uid()));

-- next_of_kin
DROP POLICY IF EXISTS "Admins can manage all next of kin" ON public.next_of_kin;
CREATE POLICY "Admins can manage all next of kin" ON public.next_of_kin FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all next of kin" ON public.next_of_kin;
CREATE POLICY "Admins can view all next of kin" ON public.next_of_kin FOR SELECT USING (is_any_admin(auth.uid()));

-- support_ticket_messages
DROP POLICY IF EXISTS "Users and admins can send messages" ON public.support_ticket_messages;
CREATE POLICY "Users and admins can send messages" ON public.support_ticket_messages FOR INSERT WITH CHECK (
  (auth.uid() = sender_id) AND (
    (EXISTS (SELECT 1 FROM support_tickets WHERE support_tickets.id = support_ticket_messages.ticket_id AND support_tickets.user_id = auth.uid()))
    OR is_any_admin(auth.uid())
  )
);

DROP POLICY IF EXISTS "Admins can view all messages" ON public.support_ticket_messages;
CREATE POLICY "Admins can view all messages" ON public.support_ticket_messages FOR SELECT USING (is_any_admin(auth.uid()));

-- account_applications
DROP POLICY IF EXISTS "Admins can manage applications" ON public.account_applications;
CREATE POLICY "Admins can manage applications" ON public.account_applications FOR ALL USING (is_any_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all applications" ON public.account_applications;
CREATE POLICY "Admins can view all applications" ON public.account_applications FOR SELECT USING (is_any_admin(auth.uid()));
