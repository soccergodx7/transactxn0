import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Verify the request is from an authenticated admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify the user is an admin
    const token = authHeader.replace('Bearer ', '')
    const { data: user, error: userError } = await supabaseAdmin.auth.getUser(token)
    
    if (userError || !user.user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authorization' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user is admin (using user_roles table for proper security)
    const { data: userRole } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', user.user.id)
      .single()

    const { userId } = await req.json()

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let allowed = userRole?.role === 'admin'
    if (!allowed && userRole?.role === 'virtual_admin') {
      const { data: target } = await supabaseAdmin
        .from('profiles').select('created_by_admin').eq('id', userId).maybeSingle()
      allowed = target?.created_by_admin === user.user.id
    }

    if (!allowed) {
      return new Response(
        JSON.stringify({ error: 'You are not allowed to delete this user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Starting complete user deletion for:', userId)

    // First delete all public schema data using the existing function
    const { data: publicDeletionResult, error: publicDeletionError } = await supabaseAdmin
      .rpc('delete_user_completely', { user_id_to_delete: userId })

    if (publicDeletionError) {
      console.error('Error deleting public data:', publicDeletionError)
      return new Response(
        JSON.stringify({ error: 'Failed to delete user data from public schema' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!publicDeletionResult.success) {
      // If user not found, they may already be deleted - treat as success
      if (publicDeletionResult.error === 'User not found') {
        console.log('User already deleted from public schema:', userId)
      } else {
        return new Response(
          JSON.stringify({ error: publicDeletionResult.error }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Now delete from auth.users using the admin client
    const { error: authDeletionError } = await supabaseAdmin.auth.admin.deleteUser(userId)

    if (authDeletionError) {
      // If user not found in auth, they're already fully deleted - treat as success
      if (authDeletionError.message?.includes('not found') || authDeletionError.message?.includes('User not found')) {
        console.log('User already deleted from auth:', userId)
      } else {
        console.error('Error deleting auth user:', authDeletionError)
        return new Response(
          JSON.stringify({ 
            error: 'User data deleted but failed to remove authentication record', 
            details: authDeletionError.message 
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    console.log('User completely deleted:', userId)

    // Log admin activity
    try {
      await supabaseAdmin
        .from('admin_activities')
        .insert({
          admin_id: user.user.id,
          action: 'user_deleted',
          details: JSON.stringify({
            deleted_user_id: userId,
            deleted_at: new Date().toISOString()
          })
        });
    } catch (logError) {
      console.error('Failed to log admin activity:', logError);
      // Don't fail the deletion if logging fails
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'User and all associated data deleted successfully including authentication record' 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in delete-user-completely function:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})