
# Bug Fix Plan: Crypto Deposit Emails & Transaction Alerts

## Summary of Issues Identified

After thorough investigation, I've identified the following root causes for all 4 issues:

---

## Issue 1 & 2: Crypto Deposit Emails Not Sending

### Root Causes Found

**1. Duplicate Foreign Key Constraints (Critical)**
The `crypto_deposits` table has duplicate foreign key constraints:
- `crypto_deposits_account_id_fkey` → accounts
- `fk_crypto_deposits_account` → accounts (duplicate!)
- `crypto_deposits_user_id_fkey` → auth.users
- `fk_crypto_deposits_user` → auth.users (duplicate!)

This causes the PostgREST error we see in the logs:
```
"Could not embed because more than one relationship was found for 'crypto_deposits' and 'account_id'"
```

The edge function query on line 29-36 uses:
```javascript
.select(`*, accounts:account_id (account_number, account_type, balance, user_id)`)
```

This fails because PostgREST doesn't know which relationship to use.

**2. Template Variable Mismatch**
The crypto templates use `{bank_name}` (single brace) while the edge function replaces both `{variable}` and `{{variable}}`. This is working, but needs verification.

### Solution

1. **Fix the duplicate foreign key constraints** by dropping the duplicate FKs:
```sql
ALTER TABLE crypto_deposits DROP CONSTRAINT IF EXISTS fk_crypto_deposits_account;
ALTER TABLE crypto_deposits DROP CONSTRAINT IF EXISTS fk_crypto_deposits_user;
```

2. **Update the edge function query** to explicitly specify the relationship:
```javascript
.select(`
  *,
  accounts!crypto_deposits_account_id_fkey (account_number, account_type, balance, user_id)
`)
```

---

## Issue 3 & 4: Admin Credit/Debit Alerts Not Sending

### Root Causes Found

**1. `send-transaction-email` Function Not Registered**
The edge function exists at `supabase/functions/send-transaction-email/index.ts` but is NOT registered in `supabase/config.toml`. This means the function may not be deployed or accessible.

**2. Missing `pg_net` Extension**
The database trigger uses `net.http_post()` which requires the `pg_net` extension. Query shows the extension is NOT installed:
```sql
SELECT extname FROM pg_extension WHERE extname = 'pg_net';
-- Returns: [] (empty)
```

**3. Missing Vault Service Role Key**
The trigger function tries to get the service role key from vault:
```sql
SELECT decrypted_secret INTO service_key FROM vault.decrypted_secrets WHERE name = 'service_role_key';
```
This returns empty, so the Authorization header is empty.

**4. Missing `get_active_template` Function**
The `send-transaction-email` edge function calls:
```javascript
await supabase.rpc('get_active_template', { p_template_name: templateType });
```
But this function doesn't exist in the database.

### Solution

**Option A: Fix Database Trigger Approach** (Complex)
- Install `pg_net` extension
- Store service role key in vault
- Create `get_active_template` function

**Option B: Direct Frontend Call Approach** (Recommended)
Since the database trigger approach has multiple dependencies, modify the admin transaction creation code to directly call the `send-transaction-email` edge function after successful transaction creation.

---

## Implementation Plan

### Phase 1: Database Migration

**File: `supabase/migrations/xxx_fix_crypto_and_transaction_alerts.sql`**

```sql
-- 1. Drop duplicate foreign key constraints on crypto_deposits
ALTER TABLE crypto_deposits DROP CONSTRAINT IF EXISTS fk_crypto_deposits_account;
ALTER TABLE crypto_deposits DROP CONSTRAINT IF EXISTS fk_crypto_deposits_user;

-- 2. Create get_active_template function for transaction emails
CREATE OR REPLACE FUNCTION get_active_template(p_template_name TEXT)
RETURNS TABLE (
  id UUID,
  template_name TEXT,
  subject_template TEXT,
  html_template TEXT,
  template_variables JSONB,
  is_active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    et.id,
    et.template_name,
    et.subject_template,
    et.html_template,
    et.template_variables,
    et.is_active
  FROM email_templates et
  WHERE et.template_name = p_template_name
    AND et.is_active = true
  LIMIT 1;
END;
$$;
```

### Phase 2: Update supabase/config.toml

Add the missing `send-transaction-email` function registration:

```toml
[functions.send-transaction-email]
verify_jwt = false
```

### Phase 3: Update send-crypto-deposit-email Edge Function

**File: `supabase/functions/send-crypto-deposit-email/index.ts`**

Fix the query to use explicit relationship reference:
```javascript
// Line 29-36: Change from:
.select(`*, accounts:account_id (...)`)

// To:
.select(`
  *,
  accounts!crypto_deposits_account_id_fkey (account_number, account_type, balance, user_id)
`)
```

### Phase 4: Add Direct Email Calls for Admin Transactions

Since the database trigger approach is unreliable without `pg_net`, add explicit edge function calls in the admin UI when transactions are created.

**File: `src/components/admin/AdminTransactions.tsx`** (or equivalent admin transaction component)

After successful transaction creation via RPC, call:
```typescript
// After admin creates a manual transaction
await supabase.functions.invoke('send-transaction-email', {
  body: {
    user_id: userId,
    transaction_type: transactionType,
    amount: amount,
    description: description,
    account_number: accountNumber,
    reference_number: referenceNumber,
    new_balance: newBalance
  }
});
```

Need to locate where admin manual transactions are created - likely in `AdminCreatedTransactions.tsx` or similar.

### Phase 5: Verify Email Template Variables

Ensure templates use consistent variable format:
- `{variable}` - single braces (current format in crypto templates)
- Both are handled by the edge function's replacement logic

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `supabase/migrations/xxx.sql` | Create | Drop duplicate FKs, add `get_active_template` function |
| `supabase/config.toml` | Modify | Add `send-transaction-email` function registration |
| `supabase/functions/send-crypto-deposit-email/index.ts` | Modify | Fix relationship query syntax |
| `src/components/admin/AdminCreatedTransactions.tsx` | Modify | Add direct call to send-transaction-email after creating transactions |

---

## Technical Details

### Crypto Deposit Email Flow (After Fix)
```text
User submits crypto deposit
     ↓
Deposits.tsx calls send-crypto-deposit-email
     ↓
Edge function queries crypto_deposits with explicit FK
     ↓
Template processed and email sent via send-email-smtp
```

### Admin Transaction Alert Flow (After Fix)
```text
Admin creates manual transaction
     ↓
Admin UI calls admin_create_transaction RPC
     ↓
Admin UI calls send-transaction-email directly
     ↓
Edge function fetches template, processes, sends email
```

---

## Testing Checklist

1. [ ] Deploy migration to fix duplicate FKs
2. [ ] Deploy updated `send-crypto-deposit-email` function
3. [ ] Register `send-transaction-email` in config.toml
4. [ ] Submit test crypto deposit → verify pending email received
5. [ ] Approve test crypto deposit → verify approval email received
6. [ ] Create admin credit transaction → verify credit alert email
7. [ ] Create admin debit transaction → verify debit alert email
