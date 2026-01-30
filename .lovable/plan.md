
# Plan: Fix Email Verification Step Being Skipped

## Problem Summary

When users click "Send Verification Code" on the account application form, they are immediately redirected to the next step (Account Details) without seeing the verification code input prompt. A toast shows "Email Verification Skipped" even though email verification is enabled in the database.

## Root Cause Analysis

**Database State:**
- `auth_emails_enabled: true` (verification should be required)
- `smtp_enabled: true`
- `smtp_host: ""` (empty - SMTP not fully configured)
- `resend_enabled: false`

**The Bug Chain:**

1. **Edge function (`send-application-verification/index.ts`)** has a logic gap:
   - Line 35-42: Checks if `auth_emails_enabled` is false → returns `emailSent: false` (correct)
   - Line 45-51: Checks if BOTH providers are disabled → returns `emailSent: false` (correct)
   - Line 116: SMTP only sends if `smtp_enabled && smtp_host` → skipped because `smtp_host` is empty
   - Line 146: Resend only sends if `resend_enabled` → skipped because it's `false`
   - Line 177-179: Returns `{ success: true, emailSent: false }` because no provider could send

2. **Frontend (`EmailVerificationStep.tsx`)** incorrectly interprets the response:
   - Line 51-58: When `emailSent === false`, it calls `onSkip()` and proceeds to the next step
   - This treats "email failed to send" the same as "email verification is disabled"

**The Result:** User sees "Email Verification Skipped" and moves to Account Details, but:
- Verification was actually required
- Email was never sent
- Verification code was generated in the database but never delivered

---

## Solution

### Approach 1: Fix the Edge Function (Recommended)

Make the edge function properly distinguish between:
- Verification disabled → `{ success: true, emailSent: false, skipped: true }`
- Provider misconfigured → `{ success: false, error: "SMTP not configured" }`
- Email sent → `{ success: true, emailSent: true }`

### Approach 2: Fix the Frontend

Only skip when explicitly told to skip, not when email fails to send.

**We should implement BOTH fixes for robustness.**

---

## File Changes

### 1. `supabase/functions/send-application-verification/index.ts`

**Add explicit skip indicator and error handling for misconfigured providers:**

```text
Current line 45-51:
    // Check if any email provider is configured
    if (!settings.smtp_enabled && !settings.resend_enabled) {
      console.log('No email provider configured');
      return new Response(
        JSON.stringify({ success: true, emailSent: false, message: 'No email provider configured' }),
```

**Change to:**
```typescript
// Check if any email provider is properly configured
const smtpConfigured = settings.smtp_enabled && settings.smtp_host;
const resendConfigured = settings.resend_enabled;

if (!smtpConfigured && !resendConfigured) {
  console.log('No email provider properly configured');
  return new Response(
    JSON.stringify({ 
      success: false, 
      emailSent: false, 
      error: 'Email provider not configured. Please configure SMTP or Resend in admin settings.',
      skipped: false 
    }),
    { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
```

**Also update the "auth disabled" response (line 35-42) to include `skipped: true`:**
```typescript
if (!settings?.auth_emails_enabled) {
  console.log('Auth emails are disabled - skipping verification email');
  return new Response(
    JSON.stringify({ success: true, emailSent: false, skipped: true, message: 'Email verification is disabled' }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
```

---

### 2. `src/components/account-application/EmailVerificationStep.tsx`

**Update the response handling to check for explicit skip flag:**

**Current lines 51-58:**
```typescript
if (data.emailSent === false) {
  // Email verification is disabled, auto-skip
  toast({
    title: 'Email Verification Skipped',
    description: data.message || 'Email verification is not required.',
  });
  onSkip();
  return;
}
```

**Change to:**
```typescript
// Only skip if explicitly told to skip (verification disabled)
if (data.skipped === true) {
  toast({
    title: 'Email Verification Skipped',
    description: data.message || 'Email verification is not required.',
  });
  onSkip();
  return;
}

// If email wasn't sent and we weren't told to skip, something went wrong
if (data.emailSent === false) {
  throw new Error(data.error || 'Failed to send verification email. Please contact support.');
}
```

---

## Summary of Changes

| File | Change | Purpose |
|------|--------|---------|
| `send-application-verification/index.ts` | Add `skipped: true` flag when auth emails disabled | Explicitly indicate when to skip |
| `send-application-verification/index.ts` | Check `smtp_host` when validating provider config | Fail early if SMTP not fully configured |
| `send-application-verification/index.ts` | Return error (not success) when no provider configured | Don't silently fail |
| `EmailVerificationStep.tsx` | Only skip when `skipped === true` | Don't skip on send failures |
| `EmailVerificationStep.tsx` | Throw error when `emailSent === false` without skip | Show user actionable error |

---

## Expected Behavior After Fix

1. **Auth emails disabled:** User skips verification step (current behavior, but explicit)
2. **SMTP enabled but not configured:** User sees error "Email provider not configured"
3. **SMTP properly configured:** Email sends, user enters code to verify
4. **Resend configured:** Email sends via Resend, user enters code to verify

---

## Testing Steps

1. Ensure SMTP is enabled but `smtp_host` is empty in database
2. Try to send verification code → should see error message, not skip
3. Configure SMTP host in admin settings
4. Try again → should receive email and see code input UI
5. Enter correct code → should proceed to Account Details
