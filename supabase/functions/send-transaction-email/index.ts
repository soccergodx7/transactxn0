import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TransactionEmailRequest {
  user_id: string;
  transaction_type: string;
  amount: number;
  description: string;
  account_number: string;
  reference_number: string;
  new_balance: number;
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

    const { 
      user_id, 
      transaction_type, 
      amount, 
      description, 
      account_number, 
      reference_number, 
      new_balance 
    }: TransactionEmailRequest = await req.json();

    console.log('Processing email alert for transaction:', { user_id, transaction_type, amount });

    // Check if email alerts are enabled
    const { data: settingsData } = await supabase.rpc('get_website_settings');
    const emailAlertsEnabled = settingsData?.[0]?.email_alerts_enabled;

    if (!emailAlertsEnabled) {
      console.log('Email alerts are disabled globally');
      return new Response(JSON.stringify({ message: 'Email alerts disabled' }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Get user details
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', user_id)
      .single();

    if (userError || !userData) {
      console.error('Error fetching user data:', userError);
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Get bank settings for branding
    const bankName = settingsData?.[0]?.bank_name || 'StarBank';
    const contactEmail = settingsData?.[0]?.contact_email || 'info@starbank.com';

    // Format transaction type for display
    const transactionTypeDisplay = transaction_type === 'deposit' ? 'Credit' : 
                                 transaction_type === 'withdrawal' ? 'Debit' : 
                                 transaction_type === 'transfer' ? 'Transfer' : 
                                 transaction_type.charAt(0).toUpperCase() + transaction_type.slice(1);

    // Create email content
    const subject = `${bankName} - Transaction Alert: ${transactionTypeDisplay} of $${amount.toFixed(2)}`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h1 style="color: #333; margin: 0 0 10px 0;">${bankName}</h1>
          <h2 style="color: #666; margin: 0; font-size: 18px;">Transaction Alert</h2>
        </div>
        
        <div style="background-color: white; border: 1px solid #e9ecef; border-radius: 8px; padding: 20px;">
          <p style="color: #333; margin: 0 0 15px 0;">Dear ${userData.full_name},</p>
          
          <p style="color: #333; margin: 0 0 20px 0;">
            A transaction has been processed on your account ending in ***${account_number.slice(-4)}.
          </p>
          
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">Transaction Type:</td>
                <td style="padding: 8px 0; color: #666;">${transactionTypeDisplay}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">Amount:</td>
                <td style="padding: 8px 0; color: ${transaction_type === 'deposit' ? '#28a745' : '#dc3545'}; font-weight: bold;">
                  ${transaction_type === 'deposit' ? '+' : '-'}$${amount.toFixed(2)}
                </td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">Description:</td>
                <td style="padding: 8px 0; color: #666;">${description}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">Reference:</td>
                <td style="padding: 8px 0; color: #666;">${reference_number}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #333;">New Balance:</td>
                <td style="padding: 8px 0; color: #333; font-weight: bold;">$${new_balance.toFixed(2)}</td>
              </tr>
            </table>
          </div>
          
          <p style="color: #666; font-size: 14px; margin: 20px 0 0 0;">
            If you did not authorize this transaction, please contact us immediately at ${contactEmail}.
          </p>
          
          <div style="border-top: 1px solid #e9ecef; margin-top: 20px; padding-top: 15px;">
            <p style="color: #999; font-size: 12px; margin: 0;">
              This is an automated message from ${bankName}. Please do not reply to this email.
            </p>
          </div>
        </div>
      </div>
    `;

    // Send email
    const emailResponse = await resend.emails.send({
      from: `${bankName} <onboarding@resend.dev>`,
      to: [userData.email],
      subject: subject,
      html: emailHtml,
    });

    console.log("Transaction email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Transaction email sent successfully',
      email_id: emailResponse.data?.id 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error sending transaction email:", error);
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