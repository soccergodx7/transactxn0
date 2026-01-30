
# Fix Email Template Variables and Currency Display

## Issues to Fix

### Issue 1: `{bank_email}` and `{bank_phone}` Not Rendering in Email Templates
The `send-transaction-email` edge function doesn't include `bank_email` or `bank_phone` in its template variables, so these placeholders appear as literal text in emails.

### Issue 2: Wrong Currency Symbol in Credit Alert for EUR Recipients
When a Same Bank Transfer involves currency conversion (e.g., USD to EUR), the credit alert email shows the amount with a `$` symbol instead of the correct `€` symbol because:
- The frontend doesn't pass the currency to the edge function
- The edge function defaults to hardcoded `$` symbol

---

## Implementation Plan

### Step 1: Update `send-transaction-email` Edge Function

**File:** `supabase/functions/send-transaction-email/index.ts`

**Changes:**

1. **Add `currency` to the request interface:**
```typescript
interface TransactionEmailRequest {
  user_id: string;
  transaction_type: string;
  amount: number;
  description: string;
  account_number: string;
  reference_number: string;
  new_balance: number;
  currency?: string;  // NEW - optional, defaults to USD
}
```

2. **Add `bank_email` and `bank_phone` to template variables:**
```typescript
const bankEmail = settingsData?.bank_email || settingsData?.support_email || 'support@capitalinvbank.com';
const bankPhone = settingsData?.bank_phone || '';

const templateVariables = {
  // ... existing variables
  bank_email: bankEmail,      // NEW
  bank_phone: bankPhone,      // NEW
  // ...
};
```

3. **Add currency symbol helper function:**
```typescript
function getCurrencySymbol(currency: string): string {
  const symbols: Record<string, string> = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£'
  };
  return symbols[currency?.toUpperCase()] || '$';
}
```

4. **Use currency in template variables:**
```typescript
const currencySymbol = getCurrencySymbol(currency || 'USD');

const templateVariables = {
  // ... existing
  currency: currency || 'USD',
  currency_symbol: currencySymbol,
  amount: `${currencySymbol}${amount.toFixed(2)}`,  // Include symbol in amount
  new_balance: `${currencySymbol}${new_balance.toFixed(2)}`,  // Include symbol in balance
};
```

5. **Update the default template to use currency-aware amounts:**
- Remove hardcoded `$` from the template
- Use `{amount}` which now includes the currency symbol

---

### Step 2: Update `IntraBankTransferForm.tsx` to Pass Currency

**File:** `src/components/transfers/IntraBankTransferForm.tsx`

**Changes to `sendTransferEmailNotifications`:**

1. **Debit alert (sender) - pass sender's currency:**
```typescript
await supabase.functions.invoke('send-transaction-email', {
  body: {
    user_id: result.from_user_id,
    transaction_type: 'withdrawal',
    amount: amount,
    description: description || `Transfer to ${recipientName}`,
    account_number: fromAccountNumber,
    reference_number: result.reference_number,
    new_balance: result.from_balance_after,
    currency: fromCurrency  // NEW - sender's account currency
  }
});
```

2. **Credit alert (recipient) - pass recipient's currency:**
```typescript
await supabase.functions.invoke('send-transaction-email', {
  body: {
    user_id: result.to_user_id,
    transaction_type: 'deposit',
    amount: fromCurrency !== toCurrency ? finalAmount : amount,
    description: `Transfer from ${result.from_name || 'sender'}`,
    account_number: result.to_account_number,
    reference_number: result.reference_number,
    new_balance: result.to_balance_after,
    currency: toCurrency  // NEW - recipient's account currency
  }
});
```

---

### Step 3: Check Other Edge Functions for Consistency

Verify these functions also include `bank_email` and `bank_phone` in their template variables:
- `send-transfer-notification/index.ts` - needs `bank_email` and `bank_phone` added
- `send-email-2fa/index.ts` - check if needed
- `send-password-reset/index.ts` - check if needed

---

## Files to Modify

1. **`supabase/functions/send-transaction-email/index.ts`**
   - Add `currency` to request interface
   - Add `bank_email`, `bank_phone`, `currency`, `currency_symbol` to template variables
   - Update default template to remove hardcoded `$`
   - Add `getCurrencySymbol` helper function

2. **`src/components/transfers/IntraBankTransferForm.tsx`**
   - Pass `currency: fromCurrency` in debit alert call
   - Pass `currency: toCurrency` in credit alert call

3. **`supabase/functions/send-transfer-notification/index.ts`** (if needed)
   - Add `bank_email` and `bank_phone` to template variables

---

## Expected Outcome

After these changes:

1. **Bank contact variables** - `{bank_email}` and `{bank_phone}` will render correctly in all transaction alert emails

2. **Currency symbols** - Credit alerts for EUR recipients will show `€` instead of `$`:
   - Sender (USD account): Debit Alert shows `$500.00`
   - Recipient (EUR account): Credit Alert shows `€467.29` (or whatever the converted amount is)

---

## Testing Checklist

1. Perform a Same Bank Transfer from USD to EUR account
2. Verify sender receives debit alert with `$` symbol
3. Verify recipient receives credit alert with `€` symbol
4. Check that `{bank_email}` and `{bank_phone}` are replaced with actual values
5. Test Same Bank Transfer between same currency accounts (USD to USD) still works correctly
