

# Fix: Internal Transfer Reference Number Unique Constraint Violation

## Problem Identified

When a user performs an internal transfer between accounts with different currencies, the transfer fails with error: **"Transfer failed. Unable to process transfer. Please try again"**

### Root Cause

The database error from postgres logs reveals:
```
duplicate key value violates unique constraint "transactions_reference_number_key"
```

The `process_internal_transfer_with_conversion` function creates **two transaction records** (one debit for source, one credit for destination) but uses the **same reference number** for both. The `transactions` table has a unique constraint on `reference_number`, so the second insert fails.

### Current Behavior (Broken)
```
DEBIT transaction:  reference_number = 'INT-1234567890'
CREDIT transaction: reference_number = 'INT-1234567890'  ← FAILS (duplicate)
```

---

## Solution

Modify the database function to generate **unique reference numbers** for each transaction record by appending a suffix:

- Debit transaction: `INT-{timestamp}-DEB`
- Credit transaction: `INT-{timestamp}-CRE`

This ensures both records are unique while still being linked via a common base reference.

---

## Technical Changes

**Database Migration:** Update the `process_internal_transfer_with_conversion` function

### Before (Lines causing the issue):
```sql
v_reference_number := 'INT-' || EXTRACT(EPOCH FROM now())::BIGINT;

-- Both transactions use v_reference_number directly
INSERT INTO transactions (..., reference_number) VALUES (..., v_reference_number);  -- DEBIT
INSERT INTO transactions (..., reference_number) VALUES (..., v_reference_number);  -- CREDIT (FAILS!)
```

### After (Fixed):
```sql
v_reference_number := 'INT-' || EXTRACT(EPOCH FROM now())::BIGINT;
v_debit_reference := v_reference_number || '-DEB';
v_credit_reference := v_reference_number || '-CRE';

-- Each transaction gets a unique reference
INSERT INTO transactions (..., reference_number) VALUES (..., v_debit_reference);   -- DEBIT
INSERT INTO transactions (..., reference_number) VALUES (..., v_credit_reference);  -- CREDIT
```

---

## Summary of Changes

| Component | Change |
|-----------|--------|
| Database Function | Add two new reference variables with `-DEB` and `-CRE` suffixes |
| Debit Transaction | Use `v_reference_number || '-DEB'` |
| Credit Transaction | Use `v_reference_number || '-CRE'` |
| Transfers Table | Keep using base `v_reference_number` (no change) |

---

## Expected Outcome

After this fix:
1. Internal transfers between accounts with different currencies will complete successfully
2. Both debit and credit transactions will appear in transaction history
3. Each transaction will have a unique reference number while maintaining linkage
4. The exchange rate modal flow will work correctly end-to-end

