import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create admin client to bypass RLS
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Get user ID from request body
    const { user_id } = await req.json();
    
    if (!user_id) {
      console.error('No user_id provided');
      return new Response(
        JSON.stringify({ error: 'user_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract client IP from headers
    const forwardedFor = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfConnectingIp = req.headers.get('cf-connecting-ip');
    
    // Priority: CF-Connecting-IP > X-Forwarded-For (first IP) > X-Real-IP > fallback
    let clientIp = 'Unknown';
    if (cfConnectingIp) {
      clientIp = cfConnectingIp;
    } else if (forwardedFor) {
      // X-Forwarded-For can contain multiple IPs, take the first (client IP)
      clientIp = forwardedFor.split(',')[0].trim();
    } else if (realIp) {
      clientIp = realIp;
    }

    console.log(`Tracking login for user ${user_id} from IP: ${clientIp}`);

    // First, get current login data to shift to previous
    const { data: currentData, error: fetchError } = await supabaseAdmin
      .from('user_security')
      .select('last_login, last_login_ip')
      .eq('user_id', user_id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error fetching current login data:', fetchError);
    }

    const now = new Date().toISOString();

    // Update user_security: shift current to previous, set new current
    const { error: updateError } = await supabaseAdmin
      .from('user_security')
      .update({
        previous_login_ip: currentData?.last_login_ip || null,
        previous_login_at: currentData?.last_login || null,
        last_login_ip: clientIp,
        last_login: now,
        updated_at: now,
      })
      .eq('user_id', user_id);

    if (updateError) {
      console.error('Error updating login tracking:', updateError);
      
      // If record doesn't exist, try to insert
      if (updateError.code === 'PGRST116') {
        const { error: insertError } = await supabaseAdmin
          .from('user_security')
          .insert({
            user_id,
            last_login_ip: clientIp,
            last_login: now,
            created_at: now,
            updated_at: now,
          });
          
        if (insertError) {
          console.error('Error inserting login tracking:', insertError);
          return new Response(
            JSON.stringify({ error: 'Failed to track login' }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } else {
        return new Response(
          JSON.stringify({ error: 'Failed to track login' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    console.log(`Successfully tracked login for user ${user_id}`);

    return new Response(
      JSON.stringify({ success: true, ip: clientIp }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error in track-login:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
