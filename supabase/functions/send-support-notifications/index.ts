import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.3';
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SupportNotificationRequest {
  ticket_id: string;
  type: 'new_ticket' | 'new_message' | 'status_change';
  user_name?: string;
  subject?: string;
  message?: string;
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

    const { ticket_id, type, user_name, subject, message }: SupportNotificationRequest = await req.json();

    console.log('Processing support notification:', { ticket_id, type });

    // Get bank settings for branding
    const { data: settingsData } = await supabase.rpc('get_website_settings');
    const bankName = settingsData?.[0]?.bank_name || 'Capital Investment Bank';
    const contactEmail = settingsData?.[0]?.contact_email || 'info@capitalinvbank.com';

    // Get all admin users
    const { data: adminUsers, error: adminError } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('role', 'admin');

    if (adminError || !adminUsers || adminUsers.length === 0) {
      console.log('No admin users found to notify');
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No admin users to notify' 
      }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders }
      });
    }

    // Send notification emails to all admin users
    for (const admin of adminUsers) {
      let emailSubject = '';
      let emailContent = '';

      switch (type) {
        case 'new_ticket':
          emailSubject = `New Support Ticket - ${bankName}`;
          emailContent = `
            <h2>New Support Ticket Created</h2>
            <p><strong>From:</strong> ${user_name}</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <p><strong>Message:</strong></p>
            <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #1e40af; margin: 10px 0;">
              ${message}
            </div>
            <p>Please log in to the admin dashboard to respond to this ticket.</p>
          `;
          break;
        
        case 'new_message':
          emailSubject = `New Message on Support Ticket - ${bankName}`;
          emailContent = `
            <h2>New Message on Support Ticket</h2>
            <p><strong>From:</strong> ${user_name}</p>
            <p><strong>Ticket:</strong> ${subject}</p>
            <p><strong>Message:</strong></p>
            <div style="background-color: #f8fafc; padding: 15px; border-left: 4px solid #1e40af; margin: 10px 0;">
              ${message}
            </div>
            <p>Please log in to the admin dashboard to respond.</p>
          `;
          break;
        
        case 'status_change':
          emailSubject = `Support Ticket Status Updated - ${bankName}`;
          emailContent = `
            <h2>Support Ticket Status Updated</h2>
            <p>A support ticket status has been updated.</p>
            <p><strong>Ticket ID:</strong> ${ticket_id}</p>
            <p>Please check the admin dashboard for details.</p>
          `;
          break;
      }

      await resend.emails.send({
        from: `${bankName} Support <onboarding@resend.dev>`,
        to: [admin.email],
        subject: emailSubject,
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Support Notification</title>
          </head>
          <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
              <div style="background-color: #1e40af; padding: 30px; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 28px;">Support Notification</h1>
              </div>
              <div style="padding: 30px;">
                <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Dear ${admin.full_name},</p>
                ${emailContent}
                <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">
                  This is an automated notification from the ${bankName} support system.
                </p>
                <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; text-align: center;">
                  <p style="font-size: 16px; font-weight: bold; color: #374151; margin-bottom: 5px;">${bankName}</p>
                  <p style="font-size: 14px; color: #6b7280; margin: 0;">Admin Support Team</p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `,
      });
    }

    console.log('Support notifications sent successfully');

    return new Response(JSON.stringify({ 
      success: true, 
      message: `Support notification sent to ${adminUsers.length} admin(s)` 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders }
    });

  } catch (error: any) {
    console.error("Error sending support notification:", error);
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