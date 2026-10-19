# Fix: Disable Security Code and Delete User in the admin console

## Findings
- **Password change:** the password reset service already accepts Virtual Admins, but it also has no logs, so the same problem (requests rejected before the service runs) applies. It gets the same fix as Delete user.
- **donslydee@proton.me is a Virtual Admin.** The "disable security code" action on the server only lets full admins through, so it fails for Virtual Admins.
- **Delete user:** the delete service has no logs at all, so requests are being rejected before they run. The likely cause is that the service is missing from the backend settings that skip the built-in sign-in check (it checks sign-in itself, like the other admin services already set up this way). It also only accepts full admins, not Virtual Admins.

## Changes
1. **Disable security code**: allow both Admins and Virtual Admins. Virtual Admins can only do this for users they are allowed to see (users they created).
2. **Delete user**:
   - Add the delete service to the backend settings so it skips the built-in check and does its own admin check, then redeploy it.
   - Allow Virtual Admins to delete only users they created. Full admins can still delete any non-admin user.
   - Show the real error message in the toast instead of a generic failure.
3. **Password change**: apply the same backend setting fix to the password reset service and redeploy it.
4. **Check it works**: run a test delete on a throwaway user, a password change, and disable a security code as the Virtual Admin, then confirm the server logs show success.

## Technical details
- Migration: replace the `public.has_role(auth.uid(),'admin')` check in `admin_disable_security_code` with: `has_role admin` OR (`has_role virtual_admin` AND the target's `profiles.created_by_admin = auth.uid()`).
- `supabase/config.toml`: add `verify_jwt = false` blocks for `delete-user-completely` and `admin-reset-password`, then redeploy both.
- `delete-user-completely/index.ts`: accept `virtual_admin` when the target's `created_by_admin` matches the caller; parse errors via `error.context.json()` in `AdminUsersTab.tsx` and `AdminSettingsPage.tsx`.
