
# Fix Plan: Transfer Confirmation Page and Email Notifications

## Problem Summary
Three issues have been identified affecting both domestic (Other Banks) and international transfers:

1. **Confirmation page not displaying for domestic transfers** - The confirmation page is not shown after a successful transfer
2. **Pending transfer notification emails not being sent** - Users don't receive emails when they submit transfers
3. **Approved transfer notification emails not being sent** - Users don't receive emails when admin approves transfers (especially for quick approvals)

---

## Root Cause Analysis

### Issue 1: Confirmation Page Not Displaying (Domestic Transfers)
Looking at the code flow in `ExternalTransferForm.tsx`:
- The `handleProgressComplete()` function calls `processTransfer()` and waits for it
- `processTransfer()` sets `transferStep` to "confirmation" on success (line 254)
- However, there's a potential race condition: the function sets both `transferResult` and `transferStep` sequentially

The confirmation page rendering condition at line 316 is:
```javascript
if (transferStep === "confirmation" && transferResult)
```

This should work, but comparing with `InternationalTransfer.tsx`, the international version explicitly sets `setTransferStep('confirmation')` AFTER `processTransfer()` completes in `handleProgressComplete()` (line 415), providing a cleaner separation of concerns.

### Issue 2: Email Notifications Bypassed When "Email Alerts Disabled"
The edge function logs show:
```
Email alerts are disabled globally
```
This is expected behavior when email alerts are disabled in settings. However, the edge function is also using `get_website_settings` RPC which may have the same issue we fixed in `test-smtp` - it doesn't return SMTP credentials due to RLS restrictions.

### Issue 3: Quick Approve Button Missing Transfer Data for Emails
In `AdminForeignRemittances.tsx` (international transfers):
- Lines 276-280: The quick approve button calls `handleApproval(remittance.id, 'approved')` without setting `detailsDialogRemittance`
- Lines 142-163: The email notification logic relies on `detailsDialogRemittance` being set
- Since `detailsDialogRemittance` is null during quick approvals, the email is never sent

Similarly in `AdminPendingExternalTransfers.tsx` (domestic transfers):
- Lines 247-253: The quick approve button calls `handleApproval(transfer.id, true, transfer)` - this correctly passes the transfer data
- However, the function signature needs the transfer to be used consistently

---

## Technical Solution

### 1. Fix Confirmation Page Display for External Transfers
**File:** `src/components/transfers/ExternalTransferForm.tsx`

Update `handleProgressComplete()` to explicitly set the confirmation step after processing, matching the pattern used in international transfers:

```text
const handleProgressComplete = async () => {
  if (hasProcessed) return;
  setHasProcessed(true);

  await processTransfer();
  
  // Only transition to confirmation if processTransfer was successful
  // (transferResult will be set on success)
};
```

And ensure `processTransfer()` properly sets both states before transitioning.

### 2. Fix Edge Function Settings Retrieval
**File:** `supabase/functions/send-transfer-notification/index.ts`

Replace the RPC call with a direct query using service role (same fix as `test-smtp`):

```text
// Current (problematic)
const { data: settingsData } = await supabase.rpc('get_website_settings');

// Fixed
const { data: settingsData } = await supabase
  .from('website_settings')
  .select('*')
  .single();
```

Also fix the TLS configuration for SMTP (same issue as before):
```text
const port = settingsData.smtp_port || 587;
const useImplicitTLS = port === 465;

const client = new SMTPClient({
  connection: {
    hostname: settingsData.smtp_host,
    port: port,
    tls: useImplicitTLS,  // Only true for port 465
    ...
  }
});
```

### 3. Fix Quick Approve Email Notifications for International Transfers
**File:** `src/components/admin/AdminForeignRemittances.tsx`

Update `handleApproval()` to accept the remittance data as an optional parameter:

```text
const handleApproval = async (
  remittanceId: string, 
  action: 'approved' | 'rejected', 
  closeDialog = false,
  remittance?: ForeignRemittance  // Add optional parameter
) => {
  // ... validation logic ...
  
  if (result.success) {
    // Send approval notification email if transfer was approved
    const remittanceData = remittance || detailsDialogRemittance;
    if (action === 'approved' && remittanceData) {
      // Send email using remittanceData
    }
  }
}
```

Update the quick approve button to pass the remittance:
```text
<Button 
  size="sm" 
  onClick={() => {
    setAdminNotes("");
    handleApproval(remittance.id, 'approved', false, remittance);  // Pass remittance
  }}
  disabled={loading}
>
```

---

## Files to Modify

1. **`src/components/transfers/ExternalTransferForm.tsx`**
   - Align `handleProgressComplete()` pattern with international transfers for consistency

2. **`supabase/functions/send-transfer-notification/index.ts`**
   - Replace RPC call with direct table query using service role
   - Fix SMTP TLS configuration (port 465 vs 587 handling)

3. **`src/components/admin/AdminForeignRemittances.tsx`**
   - Update `handleApproval()` function signature to accept remittance data
   - Pass remittance data in quick approve button click handler

---

## Technical Details

### SMTP TLS Configuration Logic
```text
const port = settings.smtp_port || 587;
const useImplicitTLS = port === 465;

// Port 465 = Implicit TLS (connection starts encrypted)
// Port 587 = STARTTLS (connection upgrades to encrypted)
// Port 25 = No TLS (legacy, not recommended)

const client = new SMTPClient({
  connection: {
    hostname: settings.smtp_host,
    port: port,
    tls: useImplicitTLS,
    auth: { username, password }
  }
});
```

### Edge Function Deployment
The `send-transfer-notification` function will be automatically deployed after code changes.

---

## Verification Steps

After implementation:

1. **Test Confirmation Page:**
   - Submit a domestic transfer (Other Banks)
   - Verify the progress animation completes
   - Confirm the confirmation page displays with transfer details
   - Test the "Download PDF Receipt" button

2. **Test Submission Emails:**
   - Submit a domestic transfer
   - Check edge function logs for email sending
   - Verify user receives "Transfer Submitted" email

3. **Test Approval Emails (Quick Approve):**
   - As admin, click the quick approve checkmark button
   - Check edge function logs
   - Verify user receives "Transfer Approved" email

4. **Test International Transfers:**
   - Repeat all above tests for international transfers
   - Verify both submission and approval emails work

5. **Test Dialog Approve Path:**
   - Open transfer details dialog
   - Click "Approve Transfer" button
   - Verify email is sent
