import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailVerificationRequest {
  email: string;
  verification_code: string;
  user_name?: string;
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

    const { email, verification_code, user_name }: EmailVerificationRequest = await req.json();

    console.log('Processing email verification for:', email);

    // Get bank settings for branding and email provider
    const { data: settingsData } = await supabase.rpc('get_website_settings');
    const settings = settingsData?.[0];
    const bankName = settings?.bank_name || 'Capital Investment Bank';
    const contactEmail = settings?.contact_email || 'info@capitalinvbank.com';

    // CRITICAL: Registration/verification emails should ALWAYS be sent
    // regardless of email_alerts_enabled setting. Only check if a provider is available.
    const smtpEnabled = settings?.smtp_enabled;
    const resendEnabled = settings?.resend_enabled ?? true;

    const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
            <div style="background-color: #1e40af; padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Email Verification</h1>
            </div>
            <div style="padding: 30px;">
              <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Dear ${user_name || 'User'},</p>
              <p style="font-size: 16px; color: #333; margin-bottom: 25px;">Thank you for signing up with ${bankName}. Please verify your email address by entering the following verification code:</p>
              
              <div style="background-color: #f8fafc; border: 2px solid #1e40af; border-radius: 8px; padding: 20px; margin-bottom: 25px; text-align: center;">
                <div style="font-size: 32px; font-weight: bold; color: #1e40af; letter-spacing: 4px;">
                  ${verification_code}
                </div>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-bottom: 20px;">
                This verification code will expire in 10 minutes. If you didn't sign up for a ${bankName} account, please ignore this email.
              </p>
              
              <p style="font-size: 14px; color: #6b7280; margin-bottom: 20px;">
                If you have any questions, please contact us at ${contactEmail}.
              </p>
              
              <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center;">
                <p style="font-size: 16px; font-weight: bold; color: #374151; margin-bottom: 5px;">${bankName}</p>
                <p style="font-size: 14px; color: #6b7280; margin: 0;">Secure Banking Solutions</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `;

    let emailResult;

    // Try SMTP first if enabled
    if (smtpEnabled && settings?.smtp_host && settings?.smtp_username && settings?.smtp_password) {
      const { SMTPClient } = await import("https://deno.land/x/denomailer@1.6.0/mod.ts");
      
      try {
        const client = new SMTPClient({
          connection: {
            hostname: settings.smtp_host,
            port: settings.smtp_port || 587,
            tls: settings.smtp_use_ssl ?? true,
            auth: {
              username: settings.smtp_username,
              password: settings.smtp_password,
            },
          },
        });

        await client.send({
          from: `${settings.smtp_from_name || bankName} <${settings.smtp_from_email || settings.smtp_username}>`,
          to: [email],
          subject: `Verify Your Email - ${bankName}`,
          content: "Please view this email in an HTML-capable client.",
          html: emailHtml,
        });

        await client.close();
        emailResult = { success: true, method: 'smtp' };
        console.log("Email verification sent successfully via SMTP");
      } catch (smtpError: any) {
        console.error('SMTP failed, will try Resend:', smtpError);
        emailResult = null;
      }
    }

    // Fallback to Resend if enabled and SMTP failed/not configured
    if (!emailResult && resendEnabled) {
      const emailResponse = await resend.emails.send({
        from: `${bankName} <onboarding@resend.dev>`,
        to: [email],
        subject: `Verify Your Email - ${bankName}`,
        html: emailHtml,
      });

      emailResult = { success: true, method: 'resend', email_id: emailResponse.data?.id };
      console.log("Email verification sent successfully via Resend:", emailResponse);
    }

    if (!emailResult) {
      throw new Error('No email provider available');
    }

    console.log("Email verification sent successfully:", emailResult);
    return new Response(JSON.stringify({
      success: true, 
      message: 'Email verification sent successfully'
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error sending email verification:", error);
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