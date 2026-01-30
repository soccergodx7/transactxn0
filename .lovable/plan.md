
# Implement Email Notifications for Same Bank Transfers

## Overview

This feature will send transaction alert emails when a Same Bank Transfer is processed:
- **Debit Alert** → sent to the **sender** (person initiating the transfer)
- **Credit Alert** → sent to the **recipient** (person receiving the funds)

## Current System Analysis

### Existing Infrastructure
- `send-transaction-email` edge function already exists and handles debit/credit alerts
- Email templates `credit_alert` and `debit_alert` already exist in the database
- The `process_intrabank_transfer` database function successfully:
  - Returns sender/recipient user IDs and account details
  - Returns the new balances after transfer
  - Returns reference number and other transaction details

### Data Available After Transfer
The RPC result from `process_intrabank_transfer` provides:
- `reference_number` - unique transfer reference
- `amount` / `converted_amount` - transfer amounts
- `from_currency` / `to_currency` - currencies involved

Additional data available in component state:
- `formData.fromAccount` - sender's account ID
- `recipientAccountId` - recipient's account ID  
- `recipientName` - recipient's name
- Source account details from `accounts` array

## Implementation Plan

### 1. Modify the database function to return user IDs and balances

**File:** `supabase/migrations/[new_migration].sql`

Update `process_intrabank_transfer` to include additional fields in its return JSON:
- `from_user_id` - sender's user ID (for debit alert)
- `to_user_id` - recipient's user ID (for credit alert)
- `from_balance_after` - sender's new balance
- `to_balance_after` - recipient's new balance
- `from_account_number` - sender's account number
- `to_account_number` - recipient's account number

```sql
RETURN jsonb_build_object(
  'success', true,
  'transfer_id', v_transfer_id,
  'reference_number', v_reference_number,
  'from_currency', v_from_currency,
  'to_currency', v_to_currency,
  'amount', p_amount,
  'converted_amount', p_converted_amount,
  -- New fields for email notifications:
  'from_user_id', v_from_user_id,
  'to_user_id', v_to_user_id,
  'from_balance_after', v_from_balance,
  'to_balance_after', v_to_balance,
  'from_account_number', v_sender_account,
  'to_account_number', v_recipient_account
);
```

### 2. Update IntraBankTransferForm to send email notifications

**File:** `src/components/transfers/IntraBankTransferForm.tsx`

After a successful transfer in the `processTransfer` function, invoke the `send-transaction-email` edge function twice:

```typescript
// After setTransferResult({...}) and before the success toast

// 1. Send DEBIT alert to sender
try {
  await supabase.functions.invoke('send-transaction-email', {
    body: {
      user_id: result.from_user_id,
      transaction_type: 'withdrawal',
      amount: amount,
      description: formData.description || `Transfer to ${recipientName}`,
      account_number: fromAccount?.account_number,
      reference_number: result.reference_number,
      new_balance: result.from_balance_after
    }
  });
  console.log('Debit alert sent to sender');
} catch (emailError) {
  console.error('Failed to send debit alert:', emailError);
  // Don't fail the transfer if email fails
}

// 2. Send CREDIT alert to recipient
try {
  await supabase.functions.invoke('send-transaction-email', {
    body: {
      user_id: result.to_user_id,
      transaction_type: 'deposit',
      amount: finalAmount, // Use converted amount for recipient
      description: `Transfer from ${senderName}`, // Need to fetch sender name
      account_number: result.to_account_number,
      reference_number: result.reference_number,
      new_balance: result.to_balance_after
    }
  });
  console.log('Credit alert sent to recipient');
} catch (emailError) {
  console.error('Failed to send credit alert:', emailError);
}
```

### 3. Get sender's name for recipient's email

To include the sender's name in the recipient's credit alert, we need to fetch it. Options:

**Option A (Preferred):** Include sender name in the RPC return value
- Add to the function: `'from_name', v_sender_name`

**Option B:** Use the current user's profile
- Fetch from `profiles` table using `auth.uid()`

We'll use Option A as it's already available in the function.

## Technical Details

### Updated RPC Result Type
```typescript
const result = data as { 
  success: boolean; 
  error?: string; 
  reference_number?: string;
  transfer_id?: string;
  from_currency?: string;
  to_currency?: string;
  amount?: number;
  converted_amount?: number;
  // New fields:
  from_user_id?: string;
  to_user_id?: string;
  from_balance_after?: number;
  to_balance_after?: number;
  from_account_number?: string;
  to_account_number?: string;
  from_name?: string;
  to_name?: string;
};
```

### Email Content Examples

**Debit Alert (Sender receives):**
- Subject: "Debit Alert - Capital Investment Bank"
- Amount: -$500.00
- Description: "Transfer to John Smith"
- New Balance: $4,500.00

**Credit Alert (Recipient receives):**
- Subject: "Credit Alert - Capital Investment Bank"
- Amount: +$500.00
- Description: "Transfer from Jane Doe"
- New Balance: $1,500.00

## Files to Modify

1. **`supabase/migrations/[timestamp]_intrabank_transfer_email_data.sql`**
   - Update `process_intrabank_transfer` function to return additional fields

2. **`src/components/transfers/IntraBankTransferForm.tsx`**
   - Add email notification calls after successful transfer
   - Update result type casting
   - Import any needed utilities

## Error Handling

- Email failures should NOT cause the transfer to fail
- Errors are logged to console for debugging
- The transfer confirmation page still shows even if emails fail

## Testing Checklist

After implementation:
1. Log in as User A
2. Perform Same Bank Transfer to User B
3. Verify:
   - Transfer completes successfully
   - User A receives debit alert email
   - User B receives credit alert email
   - Both emails show correct amounts, descriptions, and new balances
4. Test cross-currency transfer (if applicable):
   - Sender sees original amount in debit alert
   - Recipient sees converted amount in credit alert
5. Test with email alerts disabled:
   - Transfer still completes
   - No errors shown to user
