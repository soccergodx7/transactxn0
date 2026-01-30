

# Plan: Enforce Security Code and Mandatory Password Change on First Login

## Problem Summary

After account approval, users should be:
1. Required to enter their security code (set during application) on first login
2. Presented with a mandatory password change dialog after security code verification

Currently, the security code verification flow and email 2FA flow skip the password change check, navigating directly to the dashboard.

---

## Current Flow Analysis

| Step | Current Behavior | Expected Behavior |
|------|-----------------|-------------------|
| 1. User logs in with temp password | Works correctly | No change needed |
| 2. Security code prompt appears | Works correctly | No change needed |
| 3. After security code verified | Navigates to dashboard | Should check `must_change_password` |
| 4. Password change prompt | Only shown for direct login | Should also show after security code/2FA |

---

## Solution

Modify the `handleSecurityCodeSubmit` and `handleEmail2FASubmit` functions in `Auth.tsx` to check for `must_change_password` after successful verification, instead of navigating directly to the dashboard.

---

## File Changes

### `src/pages/Auth.tsx`

**Change 1: Update `handleSecurityCodeSubmit` (around lines 376-398)**

After successful security code verification and re-authentication, add a check for `must_change_password`:

```text
Current flow (lines 376-398):
  1. Verify security code
  2. Sign in user
  3. Track login IP
  4. Clear all security states
  5. Let navigation happen automatically via useAuth

New flow:
  1. Verify security code
  2. Sign in user
  3. Track login IP
  4. Check if must_change_password is true
  5. If yes: set mustChangePassword state to true (show password change form)
  6. If no: clear states and navigate to dashboard
```

**Change 2: Update `handleEmail2FASubmit` (around lines 534-556)**

After successful email 2FA verification:

```text
Current flow (lines 534-556):
  1. Verify email code
  2. Sign in user
  3. Track login IP
  4. Clear email 2FA states
  5. Navigate directly to dashboard

New flow:
  1. Verify email code
  2. Sign in user
  3. Track login IP
  4. Check if must_change_password is true
  5. If yes: set mustChangePassword state to true (show password change form)
  6. If no: clear states and navigate to dashboard
```

---

## Technical Details

### Code Changes for `handleSecurityCodeSubmit`

After the login tracking (around line 388), add:

```typescript
// Check if user must change password (first login after approval)
const { data: securityData } = await supabase
  .from('user_security')
  .select('must_change_password')
  .eq('user_id', sessionData.session.user.id)
  .single();

if (securityData?.must_change_password) {
  // Keep user signed in but show password change form
  setRequiresSecurityCode(false);
  setSecurityCode("");
  setTempUserId(null);
  setSecurityCodeAttempts(0);
  setValidatedCredentials(null);
  setMustChangePassword(true);
  return;
}
```

### Code Changes for `handleEmail2FASubmit`

After the login tracking (around line 545), add the same check before clearing states and navigating.

---

## Flow Diagram After Fix

```text
User Login → Enter Temp Password → Security Code Prompt
                                         ↓
                              Verify Security Code
                                         ↓
                              Check must_change_password
                                    ↙        ↘
                                 Yes           No
                                  ↓             ↓
                          Show Password    Navigate to
                          Change Dialog     Dashboard
                                  ↓
                          User Sets New Password
                                  ↓
                          Clear must_change_password
                                  ↓
                          Navigate to Dashboard
```

---

## User Experience After Fix

1. **First Login**: User enters temporary password from email
2. **Security Code**: User enters 10-digit security code set during application
3. **Password Change Dialog**: Modal appears requiring new password
4. **Dashboard**: User can now access their account
5. **Security Settings**: User can disable security code for future logins if desired

---

## Summary

| File | Change |
|------|--------|
| `src/pages/Auth.tsx` | Add `must_change_password` check after security code verification |
| `src/pages/Auth.tsx` | Add `must_change_password` check after email 2FA verification |

No backend changes needed - the `must_change_password` flag is already being set correctly by the `approve-account-application` edge function.

