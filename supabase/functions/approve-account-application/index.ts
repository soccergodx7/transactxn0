import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ApproveApplicationRequest {
  application_id: string;
  admin_notes?: string;
}

// Generate a unique account number with type prefix
function generateAccountNumber(accountType: string): string {
  const prefixes: Record<string, string> = {
    'checking': 'CHK',
    'premium-checking': 'PCK',
    'savings': 'SAV',
    'premium-savings': 'PSV',
    'high-yield-savings': 'HYS',
    'escrow': 'ESC',
    'call': 'CAL',
    'investment': 'INV',
    'trust': 'TRU'
  };
  const prefix = prefixes[accountType] || 'ACC';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}-${timestamp}${random}`;
}

// Generate a fallback temporary password (only used if application password not found)
function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify admin authorization
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Unauthorized');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user: callingUser }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !callingUser) {
      throw new Error('Unauthorized');
    }

    // Check if caller is admin
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', callingUser.id)
      .single();

    if (roleError || roleData?.role !== 'admin') {
      throw new Error('Unauthorized: Admin access required');
    }

    const { application_id, admin_notes }: ApproveApplicationRequest = await req.json();

    if (!application_id) {
      throw new Error('Missing application_id');
    }

    console.log('Approving application:', application_id);

    // Fetch the application
    const { data: application, error: appError } = await supabaseAdmin
      .from('account_applications')
      .select('*')
      .eq('id', application_id)
      .single();

    if (appError || !application) {
      throw new Error('Application not found');
    }

    if (application.status !== 'pending') {
      throw new Error('Application has already been processed');
    }

    // Check if user already exists with this email
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const userExists = existingUsers?.users?.some(u => u.email?.toLowerCase() === application.email.toLowerCase());
    
    if (userExists) {
      // Use generic error to prevent email enumeration
      throw new Error('Unable to process this application. Please contact support.');
    }

    // Use the password from the application form, or generate temp if not available
    const userPassword = application.password_hash || generateTemporaryPassword();
    const isUsingApplicationPassword = !!application.password_hash;
    
    // Create the user in auth.users with the password they set during application
    const { data: newUser, error: createUserError } = await supabaseAdmin.auth.admin.createUser({
      email: application.email,
      password: userPassword,
      email_confirm: true,
      user_metadata: {
        full_name: `${application.first_name} ${application.last_name}`,
        phone: application.phone_number
      }
    });

    if (createUserError || !newUser.user) {
      console.error('Error creating user:', createUserError);
      throw new Error(`Failed to create user: ${createUserError?.message}`);
    }

    const userId = newUser.user.id;
    console.log('Created auth user:', userId);

    // Create or update profile (use upsert to handle race condition with auth trigger)
    const fullName = [application.title, application.first_name, application.middle_name, application.last_name]
      .filter(Boolean)
      .join(' ');

    const profileData = {
      id: userId,
      email: application.email,
      full_name: fullName,
      phone: application.phone_number,
      address: [application.street_address, application.apartment, application.city, application.state, application.postal_code, application.country]
        .filter(Boolean)
        .join(', '),
      date_of_birth: application.date_of_birth
    };

    // Use upsert with onConflict to handle the case where a trigger already created the profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(profileData, { onConflict: 'id' });

    if (profileError) {
      console.error('Error upserting profile:', profileError);
      // Clean up: delete the auth user
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error(`Failed to create profile: ${profileError.message}`);
    }
    
    console.log('Profile created/updated for user:', userId);

    // Assign user role
    const { error: roleInsertError } = await supabaseAdmin
      .from('user_roles')
      .upsert({
        user_id: userId,
        role: 'user'
      }, { onConflict: 'user_id,role' });

    if (roleInsertError) {
      console.error('Error assigning user role:', roleInsertError);
    }

    // Map application account type to database enum
    const accountTypeMap: Record<string, string> = {
      'checking': 'checking',
      'premium-checking': 'premium-checking',
      'savings': 'savings',
      'premium-savings': 'premium-savings',
      'high-yield-savings': 'high-yield-savings',
      'escrow': 'escrow',
      'call': 'call',
      'investment': 'investment',
      'trust': 'trust'
    };
    
    const dbAccountType = accountTypeMap[application.account_type] || 'checking';
    
    // Generate account number with type prefix
    const accountNumber = generateAccountNumber(dbAccountType);

    const { data: accountData, error: accountError } = await supabaseAdmin
      .from('accounts')
      .insert({
        user_id: userId,
        account_number: accountNumber,
        account_type: dbAccountType,
        balance: 0,
        status: 'awaiting_deposit',
        currency: 'USD'
      })
      .select()
      .single();

    if (accountError) {
      console.error('Error creating account:', accountError);
      // Clean up: delete the auth user if account creation fails
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw new Error(`Failed to create bank account: ${accountError.message}`);
    }
    
    console.log('Bank account created:', accountNumber);

    // Create next of kin entry
    if (application.next_of_kin_name) {
      const { error: nokError } = await supabaseAdmin
        .from('next_of_kin')
        .insert({
          user_id: userId,
          full_name: application.next_of_kin_name,
          relationship: application.next_of_kin_relationship,
          phone_number: application.next_of_kin_phone,
          email: application.next_of_kin_email
        });

      if (nokError) {
        console.error('Error creating next of kin:', nokError);
      }
    }

    // Create user security entry
    const { error: securityError } = await supabaseAdmin
      .from('user_security')
      .insert({
        user_id: userId
      });

    if (securityError) {
      console.error('Error creating user security:', securityError);
    }

    // Update application status
    const { error: updateError } = await supabaseAdmin
      .from('account_applications')
      .update({
        status: 'approved',
        reviewed_by: callingUser.id,
        reviewed_at: new Date().toISOString(),
        admin_notes: admin_notes || null
      })
      .eq('id', application_id);

    if (updateError) {
      console.error('Error updating application:', updateError);
    }

    // Log admin activity
    await supabaseAdmin
      .from('admin_activities')
      .insert({
        admin_id: callingUser.id,
        action: 'application_approved',
        details: JSON.stringify({
          application_id,
          reference_number: application.reference_number,
          applicant_email: application.email,
          account_number: accountNumber
        })
      });

    console.log('Application approved successfully:', {
      application_id,
      user_id: userId,
      account_number: accountNumber
    });

    return new Response(JSON.stringify({ 
      success: true,
      user_id: userId,
      account_number: accountNumber,
      login_email: application.email,
      uses_application_password: isUsingApplicationPassword,
      message: 'Application approved and user account created successfully'
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error approving application:", error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message 
    }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });
  }
};

serve(handler);
