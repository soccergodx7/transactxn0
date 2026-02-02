import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.50.3";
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
  currency?: string;
}

function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    JPY: "¥",
    CHF: "CHF ",
    CAD: "C$",
    AUD: "A$",
  };
  return symbols[currency?.toUpperCase()] || "$";
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

    const {
      user_id,
      transaction_type,
      amount,
      description,
      account_number,
      reference_number,
      new_balance,
      currency = "USD",
    }: TransactionEmailRequest = await req.json();

    console.log("Processing email alert for transaction:", { user_id, transaction_type, amount });

    // Query website_settings directly using service role (bypasses RLS)
    const { data: settingsData, error: settingsError } = await supabase
      .from("website_settings")
      .select("*")
      .limit(1)
      .single();

    if (settingsError) {
      console.error("Error fetching website settings:", settingsError);
    }

    const emailAlertsEnabled = settingsData?.email_alerts_enabled ?? true;

    if (!emailAlertsEnabled) {
      console.log("Email alerts are disabled globally");
      return new Response(JSON.stringify({ message: "Email alerts disabled" }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Get user details
    const { data: userData, error: userError } = await supabase
      .from("profiles")
      .select("email, full_name")
      .eq("id", user_id)
      .single();

    if (userError || !userData) {
      console.error("Error fetching user data:", userError);
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Determine template type based on transaction
    const isCredit = ["deposit"].includes(transaction_type);
    const templateType = isCredit ? "credit_alert" : "debit_alert";

    // Get email template from database
    const { data: templateData, error: templateError } = await supabase.rpc("get_active_template", {
      p_template_name: templateType,
    });

    if (templateError) {
      console.error("Error fetching template:", templateError);
    }

    let template = templateData?.[0];
    if (!template) {
      console.log("No custom template found, using fallback");
      // Fallback to default template logic if no custom template exists
      template = {
        subject_template: `${isCredit ? "Credit" : "Debit"} Alert - {bank_name}`,
        html_template: getDefaultTemplate(isCredit),
      };
    }

    // Get bank settings for branding
    const bankName = settingsData?.bank_name || "Capital Investment Bank";
    const bankAddress = settingsData?.bank_address || "Oscar van Goidtsnovenlaan 6, Brussels 1180, Belgium";
    const contactEmail = settingsData?.support_email || "info@capitalinvbank.com";
    const bankEmail = settingsData?.bank_email || settingsData?.support_email || "support@capitalinvbank.com";
    const bankPhone = settingsData?.bank_phone || "";

    // Get currency symbol for proper formatting
    const currencySymbol = getCurrencySymbol(currency);
    const formattedAmount = `${currencySymbol}${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const formattedBalance = `${currencySymbol}${new_balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    // Process template variables
    const templateVariables: Record<string, string> = {
      user_name: userData.full_name,
      user_email: userData.email,
      bank_name: bankName,
      bank_address: bankAddress,
      contact_email: contactEmail,
      bank_email: bankEmail,
      bank_phone: bankPhone,
      transaction_type: transaction_type,
      amount: formattedAmount,
      description: description,
      reference_number: reference_number,
      new_balance: formattedBalance,
      account_number: account_number,
      transaction_date: new Date().toLocaleString(),
      currency: currency,
      currency_symbol: currencySymbol,
    };

    // Replace template variables
    let processedSubject = template.subject_template;
    let processedHtml = template.html_template;

    // Replace template variables (support both {var} and {{var}} formats)
    Object.entries(templateVariables).forEach(([key, value]) => {
      const singleBrace = new RegExp(`\\{${key}\\}`, "g");
      const doubleBrace = new RegExp(`\\{\\{${key}\\}\\}`, "g");
      processedSubject = processedSubject.replace(singleBrace, value).replace(doubleBrace, value);
      processedHtml = processedHtml.replace(singleBrace, value).replace(doubleBrace, value);
    });

    // Check if SMTP is enabled
    const smtpEnabled = settingsData?.smtp_enabled;
    const smtpHost = settingsData?.smtp_host;
    const smtpUsername = settingsData?.smtp_username;
    const smtpPassword = settingsData?.smtp_password;
    const smtpPort = settingsData?.smtp_port || 587;
    const smtpUseSsl = settingsData?.smtp_use_ssl ?? true;
    const smtpFromEmail = settingsData?.smtp_from_email || smtpUsername;
    const smtpFromName = settingsData?.smtp_from_name || bankName;

    let emailResult;

    if (smtpEnabled && smtpHost && smtpUsername && smtpPassword) {
      console.log("Sending email via SMTP:", smtpHost, "port:", smtpPort);
      try {
        // Port 465 uses implicit TLS, ports 587/25 use STARTTLS
        const useImplicitTls = smtpPort === 465;

        const client = new SMTPClient({
          connection: {
            hostname: smtpHost,
            port: smtpPort,
            tls: useImplicitTls,
            auth: {
              username: smtpUsername,
              password: smtpPassword,
            },
          },
        });

        // Minify HTML to prevent Quoted-Printable encoding issues (=20 artifacts)
        const minifiedHtml = processedHtml
          .replace(/\n/g, "")
          .replace(/\s{2,}/g, " ")
          .trim();

        await client.send({
          from: `${smtpFromName} <${smtpFromEmail}>`,
          to: [userData.email],
          subject: processedSubject,
          content: "Please view this email in an HTML-capable client.",
          html: minifiedHtml,
        });

        await client.close();
        emailResult = { success: true, method: "smtp" };
        console.log("Transaction email sent successfully via SMTP");
      } catch (smtpError: any) {
        console.error("SMTP failed, falling back to Resend:", smtpError);
        // Fall through to Resend
        emailResult = null;
      }
    }

    // Fallback to Resend
    if (!emailResult) {
      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (!resendApiKey) {
        throw new Error("No email sending method available");
      }

      const resend = new Resend(resendApiKey);
      const emailResponse = await resend.emails.send({
        from: `${bankName} <onboarding@resend.dev>`,
        to: [userData.email],
        subject: processedSubject,
        html: processedHtml,
      });

      emailResult = { success: true, method: "resend", email_id: emailResponse.data?.id };
      console.log("Transaction email sent successfully via Resend:", emailResponse);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Transaction email sent successfully",
        method: emailResult?.method,
        email_id: emailResult?.email_id,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (error: any) {
    console.error("Error sending transaction email:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  }
};

// Default template fallback function - styled to match crypto deposit alerts
function getDefaultTemplate(isCredit: boolean): string {
  const alertType = isCredit ? "Credit" : "Debit";
  const alertIcon = isCredit ? "✓" : "↓";
  const headerGradient = isCredit
    ? "linear-gradient(135deg, #10b981 0%, #059669 100%)"
    : "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)";
  const accentColor = isCredit ? "#10b981" : "#f59e0b";
  const bgColor = isCredit ? "#f0fdf4" : "#fffbeb";
  const borderColor = isCredit ? "#10b981" : "#f59e0b";
  const textColor = isCredit ? "#065f46" : "#92400e";
  const transactionSign = isCredit ? "+" : "-";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${alertType} Alert</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
    <!-- Header with gradient -->
    <div style="background: ${headerGradient}; padding: 40px 30px; text-align: center;">
      <div style="width: 60px; height: 60px; background: rgba(255,255,255,0.2); border-radius: 50%; margin: 0 auto 15px; display: flex; align-items: center; justify-content: center;">
        <span style="font-size: 28px; color: white;">${alertIcon}</span>
      </div>
      <h1 style="color: white; margin: 0; font-size: 26px; font-weight: 600;">${alertType} Alert</h1>
      <p style="color: rgba(255,255,255,0.9); margin: 8px 0 0; font-size: 14px;">Transaction Notification</p>
    </div>
    
    <!-- Content -->
    <div style="padding: 35px;">
      <p style="font-size: 16px; color: #374151; margin-bottom: 25px;">Dear <strong>{user_name}</strong>,</p>
      <p style="font-size: 15px; color: #4b5563; margin-bottom: 30px; line-height: 1.6;">
        Your account has been ${isCredit ? "credited" : "debited"} with the following transaction:
      </p>
      
      <!-- Amount Card -->
      <div style="background: ${bgColor}; border: 2px solid ${borderColor}; border-radius: 12px; padding: 25px; margin-bottom: 25px; text-align: center;">
        <p style="font-size: 14px; color: ${textColor}; margin: 0 0 10px; text-transform: uppercase; letter-spacing: 1px;">Amount</p>
        <p style="font-size: 42px; font-weight: 700; color: ${accentColor}; margin: 0;">
          ${transactionSign}{amount}
        </p>
      </div>
      
      <!-- Transaction Details -->
      <div style="background-color: #f9fafb; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
        <h3 style="color: #1f2937; margin: 0 0 15px; font-size: 15px; font-weight: 600;">Transaction Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Type</td>
            <td style="padding: 12px 0; font-size: 14px; color: #1f2937; font-weight: 500; text-align: right; border-bottom: 1px solid #e5e7eb;">{transaction_type}</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Description</td>
            <td style="padding: 12px 0; font-size: 14px; color: #1f2937; font-weight: 500; text-align: right; border-bottom: 1px solid #e5e7eb;">{description}</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Account</td>
            <td style="padding: 12px 0; font-size: 14px; color: #1f2937; font-weight: 500; text-align: right; font-family: monospace; border-bottom: 1px solid #e5e7eb;">{account_number}</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Reference</td>
            <td style="padding: 12px 0; font-size: 14px; color: #1f2937; font-weight: 500; text-align: right; font-family: monospace; border-bottom: 1px solid #e5e7eb;">{reference_number}</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Date & Time</td>
            <td style="padding: 12px 0; font-size: 14px; color: #1f2937; font-weight: 500; text-align: right; border-bottom: 1px solid #e5e7eb;">{transaction_date}</td>
          </tr>
          <tr>
            <td style="padding: 12px 0; font-size: 14px; color: #6b7280;">New Balance</td>
            <td style="padding: 12px 0; font-size: 16px; color: #059669; font-weight: 700; text-align: right;">{new_balance}</td>
          </tr>
        </table>
      </div>
      
      ${
        !isCredit
          ? `
      <!-- Security Notice for Debits -->
      <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; border-radius: 0 8px 8px 0; padding: 15px 20px; margin-bottom: 25px;">
        <p style="font-size: 14px; color: #991b1b; margin: 0; line-height: 1.5;">
          <strong>🔒 Security Notice:</strong> If you did not authorize this transaction, please contact us immediately at {contact_email} or call our 24/7 helpline.
        </p>
      </div>
      `
          : ""
      }
      
      <!-- Contact Info -->
      <p style="font-size: 14px; color: #6b7280; margin-bottom: 25px; line-height: 1.6;">
        If you have any questions about this transaction, please contact us at <a href="mailto:{contact_email}" style="color: ${accentColor}; text-decoration: none;">{contact_email}</a>.
      </p>
      
      <!-- Footer -->
      <div style="border-top: 1px solid #e5e7eb; padding-top: 25px; text-align: center;">
        <p style="font-size: 18px; font-weight: 600; color: #1f2937; margin: 0 0 5px;">{bank_name}</p>
        <p style="font-size: 13px; color: #9ca3af; margin: 0;">{bank_address}</p>
      </div>
    </div>
    
    <!-- Confidentiality Notice -->
    <div style="background-color: #f3f4f6; padding: 20px; text-align: center;">
      <p style="font-size: 11px; color: #6b7280; margin: 0; line-height: 1.5;">
        This email contains confidential information. If you received this email in error, please delete it immediately.
      </p>
    </div>
  </div>
</body>
</html>`;
}

serve(handler);
