import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';
import { Resend } from "npm:resend@2.0.0";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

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

    // Determine template type based on transaction
    const isCredit = ['deposit'].includes(transaction_type);
    const templateType = isCredit ? 'credit_alert' : 'debit_alert';

    // Get email template from database
    const { data: templateData, error: templateError } = await supabase
      .rpc('get_active_template', { p_template_name: templateType });

    if (templateError) {
      console.error('Error fetching template:', templateError);
    }

    let template = templateData?.[0];
    if (!template) {
      console.log('No custom template found, using fallback');
      // Fallback to default template logic if no custom template exists
      template = {
        subject_template: `${isCredit ? 'Credit' : 'Debit'} Alert - {bank_name}`,
        html_template: getDefaultTemplate(isCredit)
      };
    }

    // Get bank settings for branding
    const bankName = settingsData?.[0]?.bank_name || 'Capital Investment Bank';
    const bankAddress = settingsData?.[0]?.bank_address || '123 Main Street, Cityville, ST 12345';
    const contactEmail = settingsData?.[0]?.contact_email || 'info@capitalinvbank.com';

    // Process template variables
    const templateVariables = {
      user_name: userData.full_name,
      user_email: userData.email,
      bank_name: bankName,
      bank_address: bankAddress,
      contact_email: contactEmail,
      transaction_type: transaction_type,
      amount: amount.toFixed(2),
      description: description,
      reference_number: reference_number,
      new_balance: new_balance.toFixed(2),
      account_number: account_number,
      transaction_date: new Date().toLocaleString()
    };

    // Replace template variables
    let processedSubject = template.subject_template;
    let processedHtml = template.html_template;

    Object.entries(templateVariables).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, 'g');
      processedSubject = processedSubject.replace(regex, value);
      processedHtml = processedHtml.replace(regex, value);
    });

    // Check if SMTP is enabled
    const smtpEnabled = settingsData?.[0]?.smtp_enabled;
    const smtpHost = settingsData?.[0]?.smtp_host;
    const smtpUsername = settingsData?.[0]?.smtp_username;
    const smtpPassword = settingsData?.[0]?.smtp_password;
    const smtpPort = settingsData?.[0]?.smtp_port || 587;
    const smtpUseSsl = settingsData?.[0]?.smtp_use_ssl ?? true;
    const smtpFromEmail = settingsData?.[0]?.smtp_from_email || smtpUsername;
    const smtpFromName = settingsData?.[0]?.smtp_from_name || bankName;

    let emailResult;

    if (smtpEnabled && smtpHost && smtpUsername && smtpPassword) {
      console.log('Sending email via SMTP:', smtpHost);
      try {
        const client = new SMTPClient({
          connection: {
            hostname: smtpHost,
            port: smtpPort,
            tls: smtpUseSsl,
            auth: {
              username: smtpUsername,
              password: smtpPassword,
            },
          },
        });

        await client.send({
          from: `${smtpFromName} <${smtpFromEmail}>`,
          to: [userData.email],
          subject: processedSubject,
          content: "Please view this email in an HTML-capable client.",
          html: processedHtml,
        });

        await client.close();
        emailResult = { success: true, method: 'smtp' };
        console.log("Transaction email sent successfully via SMTP");
      } catch (smtpError: any) {
        console.error('SMTP failed, falling back to Resend:', smtpError);
        // Fall through to Resend
        emailResult = null;
      }
    }

    // Fallback to Resend
    if (!emailResult) {
      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        throw new Error('No email sending method available');
      }
      
      const resend = new Resend(resendApiKey);
      const emailResponse = await resend.emails.send({
        from: `${bankName} <onboarding@resend.dev>`,
        to: [userData.email],
        subject: processedSubject,
        html: processedHtml,
      });
      
      emailResult = { success: true, method: 'resend', email_id: emailResponse.data?.id };
      console.log("Transaction email sent successfully via Resend:", emailResponse);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Transaction email sent successfully',
      method: emailResult?.method,
      email_id: emailResult?.email_id 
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

// Default template fallback function
function getDefaultTemplate(isCredit: boolean): string {
  const alertType = isCredit ? 'Credit' : 'Debit';
  const alertIcon = isCredit ? '✓' : '⚠';
  const transactionColor = isCredit ? '#10b981' : '#ef4444';
  const transactionSign = isCredit ? '+' : '-';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${alertType} Alert</title>
      <style>
        @media only screen and (max-width: 600px) {
          .container { width: 100% !important; padding: 10px !important; }
          .content { padding: 15px !important; }
          .amount { font-size: 24px !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <div class="container" style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
        <div style="background-color: ${transactionColor}; padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">${alertIcon} ${alertType} Alert</h1>
        </div>
        <div class="content" style="padding: 30px;">
          <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Dear {user_name},</p>
          <p style="font-size: 16px; color: #333; margin-bottom: 25px;">Your account has been ${isCredit ? 'credited' : 'debited'} with the following transaction:</p>
          
          <div style="background-color: ${isCredit ? '#f0fdf4' : '#fef2f2'}; border: 2px solid ${transactionColor}; border-radius: 8px; padding: 20px; margin-bottom: 25px;">
            <div class="amount" style="font-size: 32px; font-weight: bold; color: ${transactionColor}; text-align: center; margin-bottom: 15px;">
              ${transactionSign}${'{amount}'}
            </div>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Transaction Type:</td>
                <td style="padding: 8px 0; color: #6b7280; text-align: right;">{transaction_type}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Description:</td>
                <td style="padding: 8px 0; color: #6b7280; text-align: right;">{description}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Account Number:</td>
                <td style="padding: 8px 0; color: #6b7280; text-align: right;">{account_number}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Reference:</td>
                <td style="padding: 8px 0; color: #6b7280; text-align: right;">{reference_number}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">New Balance:</td>
                <td style="padding: 8px 0; color: #059669; font-weight: bold; text-align: right;">${'{new_balance}'}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold; color: #374151;">Date & Time:</td>
                <td style="padding: 8px 0; color: #6b7280; text-align: right;">{transaction_date}</td>
              </tr>
            </table>
          </div>
          
          ${!isCredit ? `
            <div style="background-color: #fefbf3; border: 1px solid #f59e0b; border-radius: 6px; padding: 15px; margin-bottom: 20px;">
              <p style="font-size: 14px; color: #92400e; margin: 0;">
                <strong>Security Notice:</strong> If you did not authorize this transaction, please contact us immediately at {contact_email} or call our 24/7 helpline.
              </p>
            </div>
          ` : ''}
          
          <p style="font-size: 14px; color: #6b7280; margin-bottom: 20px;">
            If you have any questions about this transaction, please contact us at {contact_email} or visit your nearest branch.
          </p>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center;">
            <p style="font-size: 16px; font-weight: bold; color: #374151; margin-bottom: 5px;">{bank_name}</p>
            <p style="font-size: 14px; color: #6b7280; margin: 0;">{bank_address}</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;
}

serve(handler);