
# Fix: Admin Email 2FA Dashboard Flash and Logout Issue

## Problem Summary

When admin email 2FA is enabled, after successful verification, the admin dashboard briefly flashes and then the user is logged out. This is caused by a race condition between authentication state changes and role verification.

## Root Cause

The issue stems from the `useAuth.tsx` hook's `onAuthStateChange` listener containing portal isolation logic that:

1. Fires immediately when `signIn()` is called after 2FA verification
2. Asynchronously fetches the user's role from `user_roles` table
3. During this async operation, navigation to `/admin-dashboard` occurs
4. The dashboard briefly renders while waiting for role verification
5. If timing issues occur or the role check determines action is needed, the user gets signed out

The critical race condition is in `useAuth.tsx` lines 94-104:
```typescript
// Check portal access rights immediately
const isAdminPortal = window.location.pathname.includes('admin');

if (isAdminPortal && userRole !== 'admin') {
  // User accessing admin portal - sign out immediately
  await supabase.auth.signOut();
  return;
}
```

This check runs during the async role fetch, which can cause the dashboard to flash before sign-out completes.

## Solution

Implement a coordinated approach that ensures role verification completes before allowing dashboard rendering, similar to the pattern used for the user portal's security code flow.

### Step 1: Update AdminAuth.tsx - Add 2FA Flow Protection Flag

Add a flag similar to `validatingSecurityCodeFlow` used in `Auth.tsx` to prevent the `useAuth` hook from interfering during the 2FA re-authentication process:

- Add state: `const [completingEmail2FA, setCompletingEmail2FA] = useState(false);`
- Set this flag before calling `signIn()` after 2FA verification
- After successful sign-in, wait for session to be fully established before navigating
- Clear the flag and navigate only after confirming the session is ready

### Step 2: Update useAuth.tsx - Separate Initial Load from Ongoing Changes

Following the proven pattern from the provided solution:

1. **Separate initial authentication load** from ongoing auth state changes
2. During initial load, await all async operations (including role fetch) before setting `loading` to false
3. For ongoing `onAuthStateChange` events, update state but don't await role checks in a blocking manner
4. Remove the portal isolation logic from the auth state change listener - let individual pages handle their own access control (which AdminDashboard already does)

### Step 3: Ensure AdminDashboard.tsx Guards Remain Effective

The dashboard already has proper guards:
- Shows loading spinner while `loading` is true (line 172-181)
- Returns `null` until `user && profile && roleVerified` are all true (line 184-186)
- Has `verifyAdminRole()` effect that properly validates admin access (lines 67-106)

---

## Technical Details

### Changes to `src/pages/AdminAuth.tsx`

1. Add flag to track 2FA completion process:
```typescript
const [completingEmail2FA, setCompletingEmail2FA] = useState(false);
```

2. Update `handleEmail2FASubmit` function to:
   - Set the flag before re-authentication
   - Wait for session to be established
   - Navigate directly after confirming auth is complete
   - Clear the flag in finally block

### Changes to `src/hooks/useAuth.tsx`

1. Remove portal isolation logic from `onAuthStateChange` listener - this was causing premature sign-outs
2. Let each portal page handle its own access control (which they already do)
3. Ensure the async role fetching doesn't block auth state updates but also doesn't cause race conditions

The key principle: **The auth hook should only manage authentication state. Portal-specific access control should be handled by the portal pages themselves.**

---

## Files to Modify

| File | Change |
|------|--------|
| `src/pages/AdminAuth.tsx` | Add 2FA completion flag, await session establishment before navigation |
| `src/hooks/useAuth.tsx` | Remove portal isolation logic from onAuthStateChange listener |

## Expected Outcome

After these changes:
1. Admin email 2FA verification will complete successfully
2. The navigation to `/admin-dashboard` will only occur after authentication is fully established
3. The dashboard will show its loading state until role is verified
4. No more flash-and-logout behavior
