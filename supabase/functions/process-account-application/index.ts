import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const formData = await req.formData();
    const dataStr = formData.get('data') as string;
    const applicationData = JSON.parse(dataStr);
    const idDocument = formData.get('idDocument') as File;
    const proofDocument = formData.get('proofDocument') as File;

    // Upload documents
    const timestamp = Date.now();
    const idPath = `${timestamp}_id_${idDocument.name}`;
    const proofPath = `${timestamp}_proof_${proofDocument.name}`;

    const { error: idUploadError } = await supabaseAdmin.storage
      .from('kyc-applications')
      .upload(idPath, idDocument);

    if (idUploadError) throw idUploadError;

    const { error: proofUploadError } = await supabaseAdmin.storage
      .from('kyc-applications')
      .upload(proofPath, proofDocument);

    if (proofUploadError) throw proofUploadError;

    // Create application record
    // SECURITY: Do NOT store the password - it will be generated server-side during approval
    // The password field from the form is validated client-side but never persisted
    const { data: application, error: insertError } = await supabaseAdmin
      .from('account_applications')
      .insert({
        title: applicationData.title,
        first_name: applicationData.firstName,
        middle_name: applicationData.middleName,
        last_name: applicationData.lastName,
        date_of_birth: applicationData.dateOfBirth,
        street_address: applicationData.streetAddress,
        apartment: applicationData.apartment,
        city: applicationData.city,
        state: applicationData.state,
        postal_code: applicationData.postalCode,
        country: applicationData.country,
        phone_number: applicationData.phoneNumber,
        email: applicationData.email,
        account_ownership: applicationData.accountOwnership,
        account_name: applicationData.accountName,
        account_type: applicationData.accountType,
        joint_applicant_data: applicationData.jointApplicant,
        business_registration_number: applicationData.businessRegistrationNumber,
        company_name: applicationData.companyName,
        tax_country: applicationData.taxCountry,
        tax_identification_number: applicationData.taxIdentificationNumber,
        employment_status: applicationData.employmentStatus,
        source_of_funds: applicationData.sourceOfFunds,
        id_type: applicationData.idType,
        id_full_name: applicationData.idFullName,
        id_number: applicationData.idNumber,
        id_document_url: idPath,
        proof_of_address_type: applicationData.proofOfAddressType,
        proof_of_address_date: applicationData.proofOfAddressDate,
        proof_of_address_url: proofPath,
        desired_username: applicationData.desiredUsername,
        // SECURITY FIX: password_hash is intentionally NOT set
        // Passwords are generated server-side during approval to prevent plaintext storage
        password_hash: null,
        next_of_kin_name: applicationData.nextOfKinName,
        next_of_kin_relationship: applicationData.nextOfKinRelationship,
        next_of_kin_phone: applicationData.nextOfKinPhone,
        next_of_kin_email: applicationData.nextOfKinEmail,
        next_of_kin_address: applicationData.nextOfKinAddress,
        marketing_consent: applicationData.marketingConsent,
        terms_accepted: applicationData.termsAccepted,
        accuracy_confirmed: applicationData.accuracyConfirmed,
        electronic_consent: applicationData.electronicConsent,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Fetch website settings for bank info
    const { data: settingsData } = await supabaseAdmin.rpc('get_website_settings');
    const settings = settingsData?.[0] || {};
    
    const bankName = settings.bank_name || 'Capital Investment Bank';
    const bankEmail = settings.bank_email || settings.support_email || 'support@bank.com';
    const bankPhone = settings.bank_phone || '';

    // Fetch submission confirmation email template
    const { data: templateData } = await supabaseAdmin
      .from('email_templates')
      .select('*')
      .eq('template_name', 'application_submitted')
      .eq('is_active', true)
      .single();

    if (templateData) {
      const applicantName = `${applicationData.firstName} ${applicationData.lastName}`;
      const applicationDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      let htmlContent = templateData.html_template;
      let subjectContent = templateData.subject_template;

      // Replace template variables
      const replacements: Record<string, string> = {
        '{{bank_name}}': bankName,
        '{bank_name}': bankName,
        '{{bank_email}}': bankEmail,
        '{bank_email}': bankEmail,
        '{{bank_phone}}': bankPhone,
        '{bank_phone}': bankPhone,
        '{{applicant_name}}': applicantName,
        '{applicant_name}': applicantName,
        '{{reference_number}}': application.reference_number,
        '{reference_number}': application.reference_number,
        '{{application_date}}': applicationDate,
        '{application_date}': applicationDate,
      };

      for (const [key, value] of Object.entries(replacements)) {
        htmlContent = htmlContent.split(key).join(value);
        subjectContent = subjectContent.split(key).join(value);
      }

      // Send confirmation email
      try {
        await supabaseAdmin.functions.invoke('send-email-smtp', {
          body: {
            to: applicationData.email,
            subject: subjectContent,
            html: htmlContent,
            from_name: bankName,
          }
        });
        console.log('Application submission confirmation email sent to:', applicationData.email);
      } catch (emailError) {
        console.error('Error sending confirmation email:', emailError);
        // Don't throw - application was created successfully
      }
    }

    return new Response(
      JSON.stringify({ success: true, referenceNumber: application.reference_number }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error processing application:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
