import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.75.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CheckAccountRequest {
  email: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { email }: CheckAccountRequest = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    console.log('Checking account status for:', email);

    // Query the profiles table for the account_locked status and user_id
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, account_locked')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
      console.error('Error fetching profile:', error);
      return new Response(
        JSON.stringify({ error: 'Failed to check account status' }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // If profile not found, account doesn't exist yet (could be during signup)
    if (!profile) {
      console.log('Profile not found for email:', email);
      return new Response(
        JSON.stringify({ 
          exists: false,
          locked: false,
          requires_security_code: false
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Check if security code is required
    const { data: securitySettings } = await supabase
      .from('user_security')
      .select('security_code_enabled')
      .eq('user_id', profile.id)
      .maybeSingle();

    const isLocked = profile.account_locked || false;
    const requiresSecurityCode = securitySettings?.security_code_enabled || false;
    
    console.log('Account status:', { email, locked: isLocked, requires_security_code: requiresSecurityCode });

    return new Response(
      JSON.stringify({ 
        exists: true,
        locked: isLocked,
        requires_security_code: requiresSecurityCode,
        user_id: profile.id
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error in check-account-status function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
