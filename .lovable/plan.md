

# Fix: Account Approval Edge Function - Invalid Enum Value

## Problem Identified

The `approve-account-application` edge function is failing with the error:
```
invalid input value for enum account_status: "awaiting initial deposit"
```

### Root Cause

On **line 199** of the edge function, the code inserts:
```typescript
status: 'awaiting initial deposit',
```

However, the database `account_status` enum only contains these valid values:
- `active`
- `frozen`
- `closed`
- `inactive`
- `dormant`
- `awaiting_deposit` (underscore, no "initial")

The value `'awaiting initial deposit'` does not exist in the enum, causing the insert to fail.

---

## Solution

Update the `approve-account-application` edge function to use the correct enum value.

### Change Required

**File:** `supabase/functions/approve-account-application/index.ts`

**Line 199:** Change from:
```typescript
status: 'awaiting initial deposit',
```

**To:**
```typescript
status: 'awaiting_deposit',
```

---

## Additional Improvement

Also handle the duplicate `user_roles` error more gracefully by using upsert pattern (similar to profiles), since a trigger may auto-create the role:

**Lines 163-168:** Change from:
```typescript
const { error: roleInsertError } = await supabaseAdmin
  .from('user_roles')
  .insert({
    user_id: userId,
    role: 'user'
  });
```

**To:**
```typescript
const { error: roleInsertError } = await supabaseAdmin
  .from('user_roles')
  .upsert({
    user_id: userId,
    role: 'user'
  }, { onConflict: 'user_id,role' });
```

---

## Files to Modify

| File | Change |
|------|--------|
| `supabase/functions/approve-account-application/index.ts` | Fix status enum value from `'awaiting initial deposit'` to `'awaiting_deposit'` |

---

## Technical Summary

```text
Before: status: 'awaiting initial deposit'  ❌ Invalid enum
After:  status: 'awaiting_deposit'          ✓ Valid enum
```

This single-line fix will resolve the "Edge Function returned a non-2xx status code" error and allow application approvals to complete successfully.

