

# Fix Plan: Same Bank Transfer Progress Modal and Transaction Recording

## Problem Summary

Two issues identified in the Same Bank Transfer flow:

1. **"undefined → undefined" Display**: The Transfer Progress Modal shows `fromAccountType → toAccountType` for internal transfers, but the Same Bank Transfer form doesn't pass these values. It only passes `recipientName`.

2. **Transaction Not Posted**: The `process_intrabank_transfer` database function only creates a record in the `transfers` table but NOT in the `transactions` table. This causes:
   - The dialog appears stuck because the confirmation page may wait for transaction data
   - Transaction history doesn't show the transfer

---

## Root Cause Analysis

### Issue 1: Undefined Display

**TransferProgressModal.tsx (lines 313-314):**
```typescript
{transferType === 'internal' ? (
  `${transferData.fromAccountType} → ${transferData.toAccountType}`
) : (
  `To ${transferData.recipientName || 'Recipient'}`
)}
```

**IntraBankTransferForm.tsx (lines 462-465):**
```typescript
transferData={{
  amount: parseDecimalAmount(formData.amount),
  recipientName: recipientName || undefined,
  // Missing: fromAccountType, toAccountType
}}
```

The modal logic assumes `internal` transfers always have account types (for "Between My Accounts" transfers), but Same Bank Transfers are also passed as `internal` type with a `recipientName` instead.

### Issue 2: Missing Transaction Records

**process_intrabank_transfer function (lines 127-135):**
```sql
-- Create transfer record
INSERT INTO transfers (from_account_id, to_account_id, amount, description, status, reference_number)
VALUES (...)
```

The function only inserts into `transfers` table but NOT into `transactions` table. The transactions table is what feeds the transaction history page.

---

## Technical Solution

### Fix 1: Update TransferProgressModal Display Logic

Modify the display logic in `TransferProgressModal.tsx` to handle Same Bank Transfers (when `recipientName` is provided for internal transfers):

```typescript
<div className="text-sm text-muted-foreground">
  {transferType === 'internal' ? (
    // Check if this is a Same Bank Transfer (has recipientName) or Between My Accounts (has account types)
    transferData.recipientName 
      ? `To ${transferData.recipientName}` 
      : `${transferData.fromAccountType} → ${transferData.toAccountType}`
  ) : (
    `To ${transferData.recipientName || 'Recipient'}`
  )}
</div>
```

### Fix 2: Update Database Function to Create Transaction Records

Modify the `process_intrabank_transfer` function to create transaction records for both the sender (debit) and receiver (credit), similar to the `process_internal_transfer_with_conversion` function.

Add two transaction inserts:

```sql
-- Generate unique reference numbers for each transaction
v_debit_reference := v_reference_number || '-DEB';
v_credit_reference := v_reference_number || '-CRE';

-- Create DEBIT transaction for source account
INSERT INTO transactions (
  account_id,
  transaction_type,
  amount,
  balance_after,
  description,
  status,
  completed_at,
  reference_number
) VALUES (
  p_from_account_id,
  'withdrawal',
  -p_amount,
  (SELECT balance FROM accounts WHERE id = p_from_account_id),
  p_description,
  'completed',
  now(),
  v_debit_reference
);

-- Create CREDIT transaction for destination account
INSERT INTO transactions (
  account_id,
  transaction_type,
  amount,
  balance_after,
  description,
  status,
  completed_at,
  reference_number
) VALUES (
  p_to_account_id,
  'deposit',
  p_converted_amount,
  (SELECT balance FROM accounts WHERE id = p_to_account_id),
  p_description,
  'completed',
  now(),
  v_credit_reference
);
```

---

## Files to Modify

1. **`src/components/transfers/TransferProgressModal.tsx`**
   - Update the display logic (line 313-317) to check for `recipientName` before falling back to account types

2. **Database Migration** 
   - Create or replace `process_intrabank_transfer` function to insert transaction records for both sender and receiver

---

## Verification Steps

After implementation:

1. Log in as `grabm0n3yz@gmail.com`
2. Navigate to Transfers → Same Bank Transfer
3. Enter recipient account `CHK-000588232404`
4. Confirm the Account Holder Name shows "Jimmy Jones"
5. Enter amount (e.g., $100)
6. Submit and go through the review modal
7. **Verify**: Progress modal shows "To Jimmy Jones" (not "undefined → undefined")
8. **Verify**: Animation completes and redirects to confirmation page
9. **Verify**: Transaction appears in Transactions page for the sender
10. Log in as recipient and verify transaction appears in their history

