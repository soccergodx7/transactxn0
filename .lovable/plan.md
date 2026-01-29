
# Fix: Dynamic Currency Symbol in Debit Toast Notifications

## Problem Identified

When a user performs a domestic (Other Banks) or international transfer from a non-USD account (EUR or GBP), the debit toast notification always shows the `$` symbol regardless of the source account's actual currency.

### Current Behavior (Broken)
- EUR account transfer shows: `$100.00 has been debited...`
- GBP account transfer shows: `$100.00 has been debited...`

### Expected Behavior
- EUR account transfer should show: `€100.00 has been debited...`
- GBP account transfer should show: `£100.00 has been debited...`

---

## Technical Analysis

### Affected Files & Lines

| File | Line | Current Code | Issue |
|------|------|--------------|-------|
| `ExternalTransferForm.tsx` | 250 | ``$${formatAmount(amount)}`` | Hardcoded `$` symbol |
| `InternationalTransfer.tsx` | 360 | ``$${parseFloat(formData.amount).toFixed(2)}`` | Hardcoded `$` symbol |

### Available Utility Functions

The `src/lib/utils.ts` file already provides the necessary functions:

```typescript
getCurrencySymbol(currency: string): string
// Returns: '$' for USD, '€' for EUR, '£' for GBP

formatCurrencyAmount(amount: number, currency: string = 'USD'): string
// Returns: '$100.00', '€100.00', '£100.00' etc.
```

---

## Solution

Use `formatCurrencyAmount()` function to dynamically format the amount with the correct currency symbol based on the source account's currency.

---

## Technical Changes

### 1. ExternalTransferForm.tsx

**Line 12 - Add import:**
```typescript
// Before
import { parseDecimalAmount, formatAmount, capitalizeAccountType, formatCurrencyAmount } from "@/lib/utils";

// After (add getCurrencySymbol or use formatCurrencyAmount)
// No change needed - formatCurrencyAmount is already imported
```

**Line 250 - Update toast description:**
```typescript
// Before
description: `$${formatAmount(amount)} has been debited from your account pending admin approval.`,

// After
description: `${formatCurrencyAmount(amount, fromAccount?.currency || 'USD')} has been debited from your account pending admin approval.`,
```

### 2. InternationalTransfer.tsx

**Line 14 - Add getCurrencySymbol import:**
```typescript
// Before
import { capitalizeAccountType, formatCurrencyAmount } from "@/lib/utils";

// After
import { capitalizeAccountType, formatCurrencyAmount, getCurrencySymbol } from "@/lib/utils";
```

**Line 360 - Update toast description:**
```typescript
// Before
description: `$${parseFloat(formData.amount).toFixed(2)} has been debited from your account and is pending approval.`,

// After
const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
description: `${formatCurrencyAmount(parseFloat(formData.amount), fromAccount?.currency || 'USD')} has been debited from your account and is pending approval.`,
```

Note: The `fromAccount` variable is already defined earlier in the `processTransfer` function (line 316), so it can be reused.

---

## Summary of Changes

| File | Change |
|------|--------|
| `src/components/transfers/ExternalTransferForm.tsx` | Update toast to use `formatCurrencyAmount()` with source account currency |
| `src/components/transfers/InternationalTransfer.tsx` | Update toast to use `formatCurrencyAmount()` with source account currency |

---

## Expected Outcome

After these changes:
1. Domestic (Other Banks) transfers from EUR accounts will show `€` symbol in toast
2. Domestic (Other Banks) transfers from GBP accounts will show `£` symbol in toast
3. International transfers from EUR accounts will show `€` symbol in toast
4. International transfers from GBP accounts will show `£` symbol in toast
5. USD account transfers will continue to show `$` symbol (no change)
