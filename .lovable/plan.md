

# Fix: Deposits Page Status Check - Enum Value Mismatch

## Problem Identified

The user "Bill Gates" (grabm0n3yz@gmail.com) has an account with status `awaiting_deposit` in the database. However, the Deposits page is showing "Deposits Disabled" because the code is checking for the wrong status value.

### Root Cause

**Database stores:** `awaiting_deposit` (underscore, no "initial")

**Frontend checks for:** `'awaiting initial deposit'` (spaces, includes "initial")

This mismatch means the filter `eligibleAccounts` returns an empty array, triggering the "Deposits Disabled" notice even though the account should be eligible.

### Evidence from Database Query

```
status: awaiting_deposit  <-- This is what's actually stored
```

### Evidence from Code

```typescript
// Line 179 - INCORRECT comparison
account.status === 'awaiting initial deposit'

// Should be
account.status === 'awaiting_deposit'
```

---

## Solution

Update `src/pages/user/Deposits.tsx` to use the correct database enum value `'awaiting_deposit'` in all status comparisons.

---

## Changes Required

**File:** `src/pages/user/Deposits.tsx`

### Change 1: Line 179 - Filter for Eligible Accounts
```typescript
// Before
const eligibleAccounts = accounts.filter(account => 
  account.status === 'active' || account.status === 'awaiting initial deposit'
);

// After
const eligibleAccounts = accounts.filter(account => 
  account.status === 'active' || account.status === 'awaiting_deposit'
);
```

### Change 2: Line 258 - Check Deposit Validation
```typescript
// Before
if (selectedAccount && selectedAccount.status !== "active" && selectedAccount.status !== "awaiting initial deposit")

// After
if (selectedAccount && selectedAccount.status !== "active" && selectedAccount.status !== "awaiting_deposit")
```

### Change 3: Line 314 - Crypto Deposit Validation
```typescript
// Before
if (selectedAccount && selectedAccount.status !== "active" && selectedAccount.status !== "awaiting initial deposit")

// After
if (selectedAccount && selectedAccount.status !== "active" && selectedAccount.status !== "awaiting_deposit")
```

---

## Display Messages (Keep User-Friendly)

The user-facing messages and notices should continue to display "awaiting initial deposit" in a user-friendly format, but the **code comparison** must use the actual database enum value `awaiting_deposit`.

Lines 262, 318, 427, and 543 contain user-facing messages - these can keep the human-readable text.

---

## Summary of Changes

| Location | Line | Change |
|----------|------|--------|
| `eligibleAccounts` filter | 179 | `'awaiting initial deposit'` to `'awaiting_deposit'` |
| Check deposit validation | 258 | `"awaiting initial deposit"` to `"awaiting_deposit"` |
| Crypto deposit validation | 314 | `"awaiting initial deposit"` to `"awaiting_deposit"` |

---

## Expected Outcome

After this fix:
1. User "Bill Gates" with account status `awaiting_deposit` will see their account in the dropdown
2. The "Deposits Disabled" notice will not appear
3. Both check and crypto deposits will be allowed for this account
4. The fix aligns with how `Dashboard.tsx` already handles this status correctly

