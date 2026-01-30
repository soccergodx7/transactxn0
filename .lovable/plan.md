
# Fix Plan: Security Code and Password Change Prompts for Approved Account Applications

## Problem Summary
When administrators approve account applications, users logging in for the first time are bypassing both the security code prompt and mandatory password change dialog. This only affects users whose accounts were created through the application approval process - manually created users work correctly.

## Root Cause Analysis

### Issue 1: Security Code Hash Not Being Saved
The `approve-account-application` edge function attempts to hash the security code using raw PostgreSQL functions (`crypt` and `gen_salt`) as Supabase RPCs. However, these extension functions are not exposed as RPCs, causing the hash operation to silently fail.

**Current (broken) code:**
```text
const { data: hashData } = await supabaseAdmin.rpc('crypt', {
  password: application.security_code_hash,
  salt: await supabaseAdmin.rpc('gen_salt', { type: 'bf' }).then(r => r.data)
});
```

**Working approach (from admin-create-user):**
```text
const { data: hashData } = await supabaseAdmin.rpc('hash_security_code', {
  p_code: security_code
});
```

### Issue 2: Missing Security Configuration
The approval function does not set `security_code_for_transfers: true`, which is required for complete security enforcement.

### Issue 3: Potential user_security Record Issues
If the `user_security` insert fails silently or a database trigger overwrites the values, the `must_change_password` flag may not persist.

## Technical Solution

### Changes to `approve-account-application` Edge Function

1. **Replace the broken hashing logic** with the proper `hash_security_code` RPC call that is already defined and working in the database

2. **Add error handling** to ensure hashing failures are caught and logged appropriately

3. **Use upsert pattern** for the `user_security` record (like in `admin-create-user`) to handle potential trigger conflicts

4. **Include all required security flags**: `security_code_enabled`, `security_code_hash`, `security_code_for_transfers`, and `must_change_password`

### Specific Code Changes

**File: `supabase/functions/approve-account-application/index.ts`**

Replace lines 259-287 with corrected logic:

```text
// Create user security entry with security code if provided in application
const hasSecurityCode = !!application.security_code_hash;

// If security code was provided, hash it using the proper database function
let securityCodeHashForDb: string | null = null;
if (hasSecurityCode && application.security_code_hash) {
  console.log('Hashing security code for user:', userId);
  
  // Use the hash_security_code RPC function (same as admin-create-user)
  const { data: hashData, error: hashError } = await supabaseAdmin.rpc('hash_security_code', {
    p_code: application.security_code_hash
  });
  
  if (hashError) {
    console.error('Error hashing security code:', hashError);
    // Don't fail the approval, but log the error
  } else if (hashData) {
    securityCodeHashForDb = hashData;
    console.log('Security code hashed successfully');
  }
}

// Create or update user_security record with all required flags
// Use upsert to handle potential conflicts with triggers
const { error: securityError } = await supabaseAdmin
  .from('user_security')
  .upsert({
    user_id: userId,
    security_code_enabled: hasSecurityCode && !!securityCodeHashForDb,
    security_code_hash: securityCodeHashForDb,
    security_code_for_transfers: hasSecurityCode && !!securityCodeHashForDb,
    must_change_password: true  // Force password change on first login
  }, { onConflict: 'user_id' });

if (securityError) {
  console.error('Error creating/updating user security:', securityError);
}
```

## Verification Steps

After deployment:
1. Submit a new account application with a 10-digit security code
2. Admin approves the application
3. User logs in with the temporary password from the email
4. Verify security code prompt appears
5. Enter the correct security code
6. Verify mandatory password change dialog appears
7. Set new password and confirm dashboard access

## Files to Modify
- `supabase/functions/approve-account-application/index.ts` - Fix security code hashing and user_security upsert

## Deployment Notes
The edge function will be automatically deployed after the code change. No database migration is required since the `hash_security_code` function already exists.
