
# Implementation Plan: Fix Email Verification, Receipt Display, and User Greeting Issues

## Overview

This plan addresses three critical bugs:
1. Email verification code submission fails with "Edge Function returned a non-2xx status code"
2. International wire transfer receipt shows "N/A (N/A)" instead of the sender's account details
3. User dashboard greeting shows only the title (e.g., "Mr.") without the name

---

## Issue 1: Email Verification Edge Function Error

### Root Cause
In `supabase/functions/verify-application-code/index.ts` at lines 53-56:

```typescript
await supabaseAdmin
  .from('email_verification_codes')
  .update({ attempts: supabaseAdmin.rpc('increment_attempts') })
  .eq('email', email.toLowerCase());
```

This code attempts to call `supabaseAdmin.rpc()` inside an `.update()` call, which is invalid. The `rpc()` method returns a Promise, not a value, and cannot be used inline like this. This causes the edge function to crash.

### Solution

Replace the invalid RPC call with a proper SQL increment operation using Supabase's built-in operators or a raw increment approach:

```typescript
// First, get the current attempts count
const { data: existingRecord } = await supabaseAdmin
  .from('email_verification_codes')
  .select('attempts')
  .eq('email', email.toLowerCase())
  .maybeSingle();

if (existingRecord) {
  // Increment attempts by 1
  await supabaseAdmin
    .from('email_verification_codes')
    .update({ attempts: (existingRecord.attempts || 0) + 1 })
    .eq('email', email.toLowerCase());
}
```

### File to Modify
- `supabase/functions/verify-application-code/index.ts`

---

## Issue 2: International Wire Transfer Receipt Shows "N/A (N/A)" for From Account

### Root Cause
In `src/components/transfers/InternationalTransfer.tsx`, the `fromAccount` lookup at line 330:

```typescript
const fromAccount = accounts.find(acc => acc.id === currentFormData.fromAccount);
```

This lookup can fail if:
1. The `accounts` state is stale or has been cleared
2. The account ID format doesn't match exactly
3. There's a race condition between state updates

When `fromAccount` is undefined, the fallback values are set:
- `senderAccountNumber: fromAccount?.account_number || 'N/A'`
- `senderAccountType: fromAccount ? capitalizeAccountType(fromAccount.account_type) : 'N/A'`

Then in `transferReceiptGenerator.ts` (lines 314-316), the PDF displays:
```typescript
const fromAccountDisplay = data.senderAccountType && data.senderAccountNumber
  ? `${data.senderAccountType} (${data.senderAccountNumber})`
  : data.fromAccount;
```

When both are 'N/A', it shows "N/A (N/A)".

### Solution

1. **Validate account exists before processing**: Add an early validation check that throws an error if the account can't be found.

2. **Store account details in formDataRef**: When the user selects an account, immediately capture the account details so they're available even if the accounts state changes.

3. **Fix the fallback logic in receipt generator**: If sender details are 'N/A', fall back to the `fromAccount` display string instead.

### Files to Modify
- `src/components/transfers/InternationalTransfer.tsx`
- `src/lib/transferReceiptGenerator.ts`

---

## Issue 3: User Greeting Shows Only Title Without Name

### Root Cause
In `src/pages/Dashboard.tsx` at lines 814-820:

```typescript
if (profileWithTitle.title && profile.full_name) {
  const nameParts = profile.full_name.trim().split(' ');
  const lastName = nameParts[nameParts.length - 1];
  return `${profileWithTitle.title} ${lastName}`;
}
```

The issue occurs when:
1. `full_name` is an empty string "" but truthy (passes the `profile.full_name` check)
2. `full_name` is whitespace-only (e.g., "   ") - after `.trim()` becomes "", then `.split(' ')` returns `[""]`
3. `nameParts[nameParts.length - 1]` returns an empty string

Result: `"Mr. "` + `""` = `"Mr. "`

### Solution

Add validation to ensure the name parts are meaningful before using them:

```typescript
const getUserGreeting = () => {
  if (!profile) return 'User';
  
  const fullName = profile.full_name?.trim();
  
  // If no meaningful name, use 'User'
  if (!fullName) return 'User';
  
  const profileWithTitle = profile as typeof profile & { title?: string };
  
  // If title exists and we have a valid name
  if (profileWithTitle.title) {
    const nameParts = fullName.split(' ').filter(part => part.length > 0);
    const lastName = nameParts[nameParts.length - 1];
    
    // Only use "Title Lastname" if lastName is meaningful
    if (lastName && lastName.length > 0) {
      return `${profileWithTitle.title} ${lastName}`;
    }
  }
  
  // Fallback to first name only
  const firstName = fullName.split(' ')[0];
  return firstName || 'User';
};
```

### File to Modify
- `src/pages/Dashboard.tsx`

---

## Technical Details

### Changes to `verify-application-code/index.ts`

Replace the invalid increment logic:

```typescript
// BEFORE (invalid):
await supabaseAdmin
  .from('email_verification_codes')
  .update({ attempts: supabaseAdmin.rpc('increment_attempts') })
  .eq('email', email.toLowerCase());

// AFTER (correct):
const { data: existingRecord } = await supabaseAdmin
  .from('email_verification_codes')
  .select('attempts')
  .eq('email', email.toLowerCase())
  .maybeSingle();

if (existingRecord) {
  await supabaseAdmin
    .from('email_verification_codes')
    .update({ attempts: (existingRecord.attempts || 0) + 1 })
    .eq('email', email.toLowerCase());
}
```

### Changes to `InternationalTransfer.tsx`

1. Add early validation in `processTransfer()`:
```typescript
const fromAccount = accounts.find(acc => acc.id === currentFormData.fromAccount);
if (!fromAccount) {
  throw new Error('Source account not found. Please try again.');
}
```

2. Store account reference when selected (in `handleInputChange`):
```typescript
// When selecting account, capture its details immediately
if (field === 'fromAccount') {
  const selectedAccount = accounts.find(acc => acc.id === value);
  setSelectedFromAccount(selectedAccount || null);
}
```

### Changes to `transferReceiptGenerator.ts`

Fix the fallback logic at lines 314-316:

```typescript
// BEFORE:
const fromAccountDisplay = data.senderAccountType && data.senderAccountNumber
  ? `${data.senderAccountType} (${data.senderAccountNumber})`
  : data.fromAccount;

// AFTER:
const hasValidSenderDetails = data.senderAccountType && 
  data.senderAccountNumber && 
  data.senderAccountType !== 'N/A' && 
  data.senderAccountNumber !== 'N/A';

const fromAccountDisplay = hasValidSenderDetails
  ? `${data.senderAccountType} (${data.senderAccountNumber})`
  : (data.fromAccount && data.fromAccount !== 'N/A' ? data.fromAccount : 'Not Available');
```

### Changes to `Dashboard.tsx`

Replace inline greeting logic with robust validation:

```typescript
{(() => {
  if (!profile) return 'User';
  
  const fullName = profile.full_name?.trim();
  if (!fullName) return 'User';
  
  const profileWithTitle = profile as typeof profile & { title?: string };
  
  if (profileWithTitle.title) {
    const nameParts = fullName.split(' ').filter(part => part.length > 0);
    if (nameParts.length > 0) {
      const lastName = nameParts[nameParts.length - 1];
      if (lastName) return `${profileWithTitle.title} ${lastName}`;
    }
  }
  
  return fullName.split(' ')[0] || 'User';
})()}
```

---

## Files to Modify

| File | Change |
|------|--------|
| `supabase/functions/verify-application-code/index.ts` | Fix invalid RPC call for incrementing attempts |
| `src/components/transfers/InternationalTransfer.tsx` | Add account validation and store account reference |
| `src/lib/transferReceiptGenerator.ts` | Fix fallback logic for sender account display |
| `src/pages/Dashboard.tsx` | Add robust validation for greeting display |

---

## Testing Checklist

After implementation:

1. **Email Verification:**
   - Start a new account application
   - Enter email and proceed to verification step
   - Click "Send Verification Code"
   - Enter the code received via email
   - Verify the code is accepted and user proceeds to next step
   - Test with an invalid code to ensure proper error handling

2. **International Transfer Receipt:**
   - Log in as a user with an account
   - Navigate to Transfers > International Transfer
   - Complete all required fields and submit
   - On the confirmation page, verify "From Account" shows correctly (e.g., "Savings Account - 1234567890")
   - Download the PDF receipt and verify the "From account" field displays the correct account info

3. **User Greeting:**
   - Test with a user that has title and full name (e.g., "Mr." + "John Smith") → Should show "Mr. Smith"
   - Test with a user that has title but no full name → Should show "User"
   - Test with a user that has no title but has full name → Should show "John"
   - Test with a user that has neither → Should show "User"
