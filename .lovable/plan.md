
# Fix International Transfer Issues

## Overview

This plan addresses three reported issues with international transfers:

1. **PDF Receipt Missing Fields** - Important transfer details from the form are not included in the PDF receipt
2. **Email Template Issues** - The submission email shows "undefined" for the source account and is missing the destination account number  
3. **Confirmation Page Not Appearing** - After submitting a transfer, users are redirected back to the form instead of seeing the confirmation page

---

## Issue 1: PDF Receipt Missing Important Fields

### Current State

Looking at the uploaded PDF receipt, it includes:
- Transfer Type, Amount, Status, Processing Time, Date/Time, Reference Number
- From Account, Recipient Name, Recipient Account, Bank Name, Description

**Missing Fields** (compared to the form):
- Correspondent Bank (intermediary bank)
- Bank Address
- IBAN
- Priority (for international transfers)

### Solution

**File:** `src/lib/transferReceiptGenerator.ts`

1. Add `correspondentBank` and `bankAddress` to the `TransferReceiptData` interface
2. Include these fields in the Account Information section for international transfers

**File:** `src/components/transfers/TransferConfirmation.tsx` and `src/components/transfers/InternationalTransfer.tsx`

1. Pass `bankAddress` and `correspondentBank` in the `transferResult` object

---

## Issue 2: Email Template Issues

### Problem A: Source Account Shows "undefined"

Looking at the screenshot, the "From Account" shows `- undefined` in the submission email.

**Root Cause:** When the transfer is submitted from `InternationalTransfer.tsx`, it constructs the `from_account` string like this:
```javascript
from_account: `${capitalizeAccountType(fromAccount?.account_type || '')} - ${fromAccount?.account_number}`
```

However, `fromAccount` is found by looking up `currentFormData.fromAccount` (which is an account ID) in the `accounts` array. If the `accounts` array hasn't loaded yet or the lookup fails, `fromAccount` is `undefined`, resulting in ` - undefined`.

**Solution:** Add a null check and fallback for when the account lookup fails.

### Problem B: Missing Destination Account Number

The email template shows Recipient name, SWIFT/BIC, and Destination Bank - but NOT the recipient's account number.

**Current email invocation:**
```javascript
await supabase.functions.invoke('send-transfer-notification', {
  body: {
    user_id: user?.id,
    transfer_type: 'international',
    notification_type: 'submitted',
    amount: parseFloat(currentFormData.amount),
    reference_number: responseData.reference_number,
    from_account: `${capitalizeAccountType(fromAccount?.account_type || '')} - ${fromAccount?.account_number}`,
    recipient_name: currentFormData.recipientName,
    recipient_bank: currentFormData.bankName,
    swift_code: currentFormData.swiftCode || undefined
    // MISSING: recipient_account
  }
});
```

**Solution:**

1. **Frontend (`InternationalTransfer.tsx`):** Add `recipient_account: currentFormData.recipientAccountNumber` to the email invocation
2. **Edge Function (`send-transfer-notification/index.ts`):** Already supports `recipient_account` in the interface and template variables
3. **Email Template:** Update `international_transfer_submitted` and `international_transfer_approved` templates to include a row for "Destination Account" using `{recipient_account}`

---

## Issue 3: Confirmation Page Not Appearing

### Root Cause

Looking at the code flow:

```javascript
const handleProgressComplete = useCallback(async () => {
  if (hasProcessed) return;
  setHasProcessed(true);
  
  await processTransfer();  // This can throw or set transferStep to 'form' on error
  
  setTransferStep('confirmation');  // Always runs, even if processTransfer failed
}, [hasProcessed]);
```

The problem: `setTransferStep('confirmation')` runs unconditionally after `processTransfer()` completes, but:

1. If `processTransfer()` succeeds, it sets `transferResult` and the confirmation page should appear
2. If `processTransfer()` fails with a catch block, it sets `transferStep('form')` - but then `handleProgressComplete` immediately overwrites this with `setTransferStep('confirmation')`
3. This means `transferStep === 'confirmation'` but `transferResult` is still `null`, so the condition `transferStep === 'confirmation' && transferResult` is `false`, showing the form

**The Real Bug:** The confirmation page IS being set, but `transferResult` might be `null` if there's a subtle timing issue OR if `processTransfer` encounters an error and sets `transferStep('form')` which then gets immediately overwritten.

Looking more carefully, there's also this issue: If the transfer succeeds but the email notification fails (which is caught separately), the flow continues. But if any error occurs in the main try block BEFORE `setTransferResult(...)` is called, then `transferResult` remains null.

**Solution:** Make `processTransfer()` return a boolean indicating success/failure, and only set `transferStep('confirmation')` if successful.

```javascript
const processTransfer = async (): Promise<boolean> => {
  setLoading(true);
  try {
    // ... existing code ...
    setTransferResult({...});
    // ... email notification (already in separate try/catch) ...
    return true;  // Success
  } catch (error) {
    // ... error handling ...
    setTransferStep('form');
    return false;  // Failed
  } finally {
    setLoading(false);
  }
};

const handleProgressComplete = useCallback(async () => {
  if (hasProcessed) return;
  setHasProcessed(true);
  
  const success = await processTransfer();
  
  if (success) {
    setTransferStep('confirmation');
  }
  // If failed, processTransfer already set transferStep to 'form'
}, [hasProcessed]);
```

---

## Implementation Summary

### Files to Modify

1. **`src/lib/transferReceiptGenerator.ts`**
   - Add `correspondentBank` and `bankAddress` to `TransferReceiptData` interface
   - Include these fields in the PDF for international transfers

2. **`src/components/transfers/InternationalTransfer.tsx`**
   - Fix `processTransfer()` to return `boolean` for success/failure
   - Update `handleProgressComplete` to check return value before setting confirmation step
   - Add `recipient_account` to email notification call
   - Include `bankAddress` and `correspondentBank` in `setTransferResult`
   - Add null-check fallback for `fromAccount` when constructing account display string

3. **`src/components/transfers/TransferConfirmation.tsx`**
   - Accept and display `bankAddress` and `correspondentBank` for international transfers

4. **Database** (if needed)
   - Update `international_transfer_submitted` email template to include destination account row
   - Update `international_transfer_approved` email template to include destination account row

---

## Technical Details

### PDF Receipt - New Fields Added

For international transfers, the Account Information section will include:
- From Account
- Recipient Name
- Recipient Account
- Bank Name
- Bank Address (NEW)
- Correspondent Bank (NEW if provided)
- SWIFT/BIC Code
- IBAN
- Recipient Country
- Recipient Address
- Description

### Email Template Variable Additions

The `{recipient_account}` variable is already defined in the edge function but not being passed from the frontend for international transfers. After the fix:
- `{recipient_account}` will display the destination account number

### Confirmation Page Fix

The race condition is resolved by:
1. Making `processTransfer` return a success boolean
2. Only transitioning to confirmation step if `processTransfer` returns `true`
3. If it returns `false`, the step is already set to `'form'` by the error handler

---

## Testing Checklist

After implementation:

1. **PDF Receipt Test:**
   - Perform an international transfer with all fields filled (including correspondent bank, IBAN)
   - Download PDF and verify all fields are present

2. **Email Test:**
   - Check that submission email shows correct "From Account" (not "undefined")
   - Verify destination account number appears in the email

3. **Confirmation Page Test:**
   - Submit an international transfer
   - Verify the confirmation page appears with download receipt option
   - Test with security code enabled as well
