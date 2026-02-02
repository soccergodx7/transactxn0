import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.50.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CryptoDepositEmailRequest {
  deposit_id: string;
  email_type: "pending" | "approved";
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { deposit_id, email_type }: CryptoDepositEmailRequest = await req.json();
    console.log("Processing crypto deposit email:", { deposit_id, email_type });

    // Fetch deposit details with user and account info
    // Use explicit relationship reference to avoid PostgREST ambiguity with duplicate FKs
    const { data: deposit, error: depositError } = await supabaseAdmin
      .from("crypto_deposits")
      .select(
        `
        *,
        accounts!crypto_deposits_account_id_fkey (account_number, account_type, balance, user_id)
      `,
      )
      .eq("id", deposit_id)
      .single();

    if (depositError || !deposit) {
      console.error("Error fetching deposit:", depositError);
      throw new Error("Deposit not found");
    }

    // Get user profile separately using the account's user_id
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("full_name, email")
      .eq("id", deposit.accounts?.user_id || deposit.user_id)
      .single();

    if (profileError) {
      console.error("Error fetching profile:", profileError);
    }

    const userEmail = profile?.email;
    const userName = profile?.full_name || "Valued Customer";

    if (!userEmail) {
      console.error("User email not found for deposit:", deposit_id);
      throw new Error("User email not found");
    }

    // Get website/bank settings
    const { data: settingsData, error: settingsError } = await supabaseAdmin.rpc("get_website_settings");
    if (settingsError) {
      console.error("Error fetching settings:", settingsError);
    }

    const settings = settingsData?.[0] || {};
    const bankName = settings.bank_name || "Bank";
    const bankEmail = settings.contact_email || settings.smtp_from_email || "support@capitalinvbank.com";
    const bankPhone = settings.phone_number || "";

    // Determine which template to use
    const templateName = email_type === "approved" ? "crypto_deposit_approved" : "crypto_deposit_pending";

    // Fetch email template
    const { data: templateData, error: templateError } = await supabaseAdmin
      .from("email_templates")
      .select("*")
      .eq("template_name", templateName)
      .eq("is_active", true)
      .single();

    if (templateError || !templateData) {
      console.error("Template not found, using defaults:", templateError);
      throw new Error(`Email template '${templateName}' not found or inactive`);
    }

    // Prepare variables for template replacement
    const variables: Record<string, string> = {
      bank_name: bankName,
      user_name: userName,
      amount: deposit.amount?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00",
      crypto_type: deposit.crypto_type || "Cryptocurrency",
      transaction_hash: deposit.transaction_hash || "N/A",
      account_number: deposit.accounts?.account_number || "N/A",
      account_type: deposit.accounts?.account_type || "Account",
      new_balance:
        deposit.accounts?.balance?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ||
        "0.00",
      status: email_type === "approved" ? "Approved" : "Pending Review",
      submission_date: new Date(deposit.created_at).toLocaleString(),
      approval_date: new Date().toLocaleString(),
      bank_email: bankEmail,
      bank_phone: bankPhone,
    };

    // Process template - replace all variable placeholders
    let processedHtml = templateData.html_template;
    let processedSubject = templateData.subject_template;

    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`\\{${key}\\}`, "g");
      const doubleRegex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
      processedHtml = processedHtml.replace(regex, value).replace(doubleRegex, value);
      processedSubject = processedSubject.replace(regex, value).replace(doubleRegex, value);
    });

    console.log("Sending email to:", userEmail);

    // Send email via send-email-smtp function
    const { error: emailError } = await supabaseAdmin.functions.invoke("send-email-smtp", {
      body: {
        to: userEmail,
        subject: processedSubject,
        html: processedHtml,
        from_name: bankName,
      },
    });

    if (emailError) {
      console.error("Error sending email:", emailError);
      throw new Error("Failed to send email");
    }

    console.log("Crypto deposit email sent successfully");

    return new Response(
      JSON.stringify({
        success: true,
        message: `${email_type} email sent successfully`,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      },
    );
  } catch (error: any) {
    console.error("Error in send-crypto-deposit-email:", error);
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

serve(handler);
