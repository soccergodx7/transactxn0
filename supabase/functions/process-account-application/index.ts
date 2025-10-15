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
