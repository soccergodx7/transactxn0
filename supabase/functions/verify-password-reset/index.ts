import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VerifyPasswordResetRequest {
  email: string;
  date_of_birth: string; // YYYY-MM-DD format
  phone_last_4: string;
}

// Generate a 6-digit reset code
function generateResetCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { email, date_of_birth, phone_last_4 }: VerifyPasswordResetRequest = await req.json();

    console.log('Processing password reset verification for:', email);

    // Validate inputs
    if (!email || !date_of_birth || !phone_last_4) {
      return new Response(JSON.stringify({ 
        success: false,
        error: 'All fields are required' 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    if (phone_last_4.length !== 4 || !/^\d{4}$/.test(phone_last_4)) {
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Please enter exactly 4 digits for phone number' 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Get user profile by email
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, date_of_birth, phone')
      .eq('email', email.toLowerCase().trim())
      .single();

    if (profileError || !profileData) {
      console.log('User not found:', email);
      // Don't reveal whether user exists
      return new Response(JSON.stringify({ 
        success: false,
        error: 'The information provided does not match our records' 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Verify date of birth
    const userDob = profileData.date_of_birth;
    if (!userDob || userDob !== date_of_birth) {
      console.log('DOB mismatch');
      return new Response(JSON.stringify({ 
        success: false,
        error: 'The information provided does not match our records' 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Verify last 4 digits of phone
    const userPhone = profileData.phone?.replace(/\D/g, ''); // Remove non-digits
    if (!userPhone || !userPhone.endsWith(phone_last_4)) {
      console.log('Phone mismatch');
      return new Response(JSON.stringify({ 
        success: false,
        error: 'The information provided does not match our records' 
      }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // All verifications passed - generate reset code
    const resetCode = generateResetCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Clean up any existing reset requests for this email
    await supabase
      .from('password_reset_requests')
      .delete()
      .eq('email', email.toLowerCase().trim());

    // Store the reset code
    const { error: insertError } = await supabase
      .from('password_reset_requests')
      .insert({
        email: email.toLowerCase().trim(),
        reset_code: resetCode,
        expires_at: expiresAt.toISOString()
      });

    if (insertError) {
      console.error('Error storing reset code:', insertError);
      return new Response(JSON.stringify({ 
        success: false,
        error: 'Failed to generate reset code. Please try again.' 
      }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    console.log('Identity verified, reset code generated for:', email);

    return new Response(JSON.stringify({ 
      success: true,
      message: 'Identity verified. Reset code will be sent to your email.',
      reset_code: resetCode, // This will be used by send-password-reset
      user_name: profileData.full_name
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error in password reset verification:", error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: 'An unexpected error occurred' 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });
  }
};

serve(handler);
