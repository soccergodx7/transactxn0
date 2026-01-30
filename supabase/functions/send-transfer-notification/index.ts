import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TransferNotificationRequest {
  user_id: string;
  transfer_type: 'domestic' | 'international';
  notification_type: 'submitted' | 'approved';
  amount: number;
  reference_number: string;
  from_account: string;
  recipient_name: string;
  recipient_account?: string;
  recipient_bank: string;
  swift_code?: string;
  routing_code?: string;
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

    const requestData: TransferNotificationRequest = await req.json();
    const { 
      user_id, 
      transfer_type,
      notification_type,
      amount, 
      reference_number,
      from_account,
      recipient_name,
      recipient_account,
      recipient_bank,
      swift_code,
      routing_code
    } = requestData;

    console.log('Processing transfer notification:', { 
      user_id, 
      transfer_type, 
      notification_type,
      amount,
      reference_number 
    });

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

    // Determine template name based on transfer type and notification type
    const templateName = `${transfer_type}_transfer_${notification_type}`;
    console.log('Using template:', templateName);

    // Get email template from database
    const { data: templateData, error: templateError } = await supabase
      .rpc('get_active_template', { p_template_name: templateName });

    if (templateError) {
      console.error('Error fetching template:', templateError);
      return new Response(JSON.stringify({ error: 'Template not found' }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    const template = templateData?.[0];
    if (!template) {
      console.error('No template found for:', templateName);
      return new Response(JSON.stringify({ error: `Template ${templateName} not found` }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Get bank settings for branding
    const bankName = settingsData?.[0]?.bank_name || 'Capital Investment Bank';
    const bankAddress = settingsData?.[0]?.bank_address || '123 Main Street, Cityville, ST 12345';
    const contactEmail = settingsData?.[0]?.support_email || settingsData?.[0]?.bank_email || 'support@capitalinvbank.com';

    // Process template variables
    const templateVariables: Record<string, string> = {
      user_name: userData.full_name,
      user_email: userData.email,
      bank_name: bankName,
      bank_address: bankAddress,
      contact_email: contactEmail,
      amount: amount.toFixed(2),
      reference_number: reference_number || 'N/A',
      from_account: from_account || 'N/A',
      recipient_name: recipient_name || 'N/A',
      recipient_account: recipient_account || 'N/A',
      recipient_bank: recipient_bank || 'N/A',
      swift_code: swift_code || 'N/A',
      routing_code: routing_code || 'N/A',
    };

    // Replace template variables
    let processedSubject = template.subject_template;
    let processedHtml = template.html_template;

    // Replace template variables (support both {var} and {{var}} formats)
    Object.entries(templateVariables).forEach(([key, value]) => {
      const singleBrace = new RegExp(`\\{${key}\\}`, 'g');
      const doubleBrace = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      processedSubject = processedSubject.replace(singleBrace, value).replace(doubleBrace, value);
      processedHtml = processedHtml.replace(singleBrace, value).replace(doubleBrace, value);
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

        // Minify HTML to prevent Quoted-Printable encoding issues
        const minifiedHtml = processedHtml.replace(/\n/g, '').replace(/\s{2,}/g, ' ').trim();

        await client.send({
          from: `${smtpFromName} <${smtpFromEmail}>`,
          to: [userData.email],
          subject: processedSubject,
          content: "Please view this email in an HTML-capable client.",
          html: minifiedHtml,
        });

        await client.close();
        emailResult = { success: true, method: 'smtp' };
        console.log("Transfer notification email sent successfully via SMTP");
      } catch (smtpError: any) {
        console.error('SMTP failed, falling back to Resend:', smtpError);
        emailResult = null;
      }
    }

    // Fallback to Resend
    if (!emailResult) {
      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        console.error('No email sending method available');
        return new Response(JSON.stringify({ 
          success: false, 
          error: 'No email sending method configured' 
        }), {
          status: 500,
          headers: { "Content-Type": "application/json", ...corsHeaders }
        });
      }
      
      const resend = new Resend(resendApiKey);
      const emailResponse = await resend.emails.send({
        from: `${bankName} <onboarding@resend.dev>`,
        to: [userData.email],
        subject: processedSubject,
        html: processedHtml,
      });
      
      emailResult = { success: true, method: 'resend', email_id: emailResponse.data?.id };
      console.log("Transfer notification email sent successfully via Resend:", emailResponse);
    }

    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Transfer notification email sent successfully',
      method: emailResult?.method,
      template: templateName
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error sending transfer notification email:", error);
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
