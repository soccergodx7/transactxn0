## Root causes

**1. Admin password reset "does not work"**
The `admin-reset-password` edge function does successfully update the auth password, but two side effects make the new password appear to fail:

- If the user was created by an admin, `user_security.must_change_password = true`. After admin resets the password, the flag stays `true`, so on next login the Auth page (lines 334, 392) immediately bounces the user into the mandatory "change password" screen — the admin-set password feels rejected.
- If the user was previously locked (login_attempts ≥ 3 / `account_locked_until` in the future), the lockout remains. Their first attempt may hit the "account temporarily locked" branch in `Auth.tsx` (line 215) before authentication is even tried.

**2. Security lock persists after admin clears it**
`admin_clear_security_lock` clears `account_locked_until`, `failed_verification_attempts`, and `last_failed_attempt`, but does NOT reset `login_attempts`. The `track-failed-login` function reads the existing `login_attempts` and adds 1 — so if it was 3 before clearing, the very next mistyped password jumps to 4, which is `>= 3`, and the user is instantly re-locked. The same gap exists on `profiles.account_locked` (manual freeze toggle) — not cleared by this RPC.

**3. Failed attempts shows 0**
The Security tab reads `failed_verification_attempts` from `user_security`, but that column is for security-code verification failures. Login failures are tracked in the `login_attempts` column (written by `track-failed-login`). So the displayed value is always 0 for a locked-out user.

## Fixes

### A. Migration: harden `admin_clear_security_lock`
Update the SECURITY DEFINER RPC to:
- Allow both `admin` and `virtual_admin` (use `is_any_admin(auth.uid())` instead of `has_role(..., 'admin')`).
- Also reset `login_attempts = 0`.
- Also clear `account_locked = false` on `profiles` so a manual freeze is lifted in the same action (fixing the path where admin freezes then later wants full clear).

### B. Edge function: `supabase/functions/admin-reset-password/index.ts`
After successfully calling `auth.admin.updateUserById(..., { password })`, additionally update the user's `user_security` row using the service-role client to:
- `must_change_password = false`
- `login_attempts = 0`
- `account_locked_until = null`
- `failed_verification_attempts = 0`
- `last_failed_attempt = null`

Also set `profiles.account_locked = false` so the password reset gives the user a clean slate (which is the admin's clear intent when typing a new password). Add `console.log` lines around each step so future failures are debuggable in edge logs.

### C. Frontend: `src/components/admin/users/UserEditModal.tsx`
- In `fetchSecuritySettings`, also select `login_attempts` from `user_security`.
- Add `login_attempts` to the `securitySettings` state shape.
- In the Security tab, render `login_attempts` as the "Failed Attempts" value instead of `failed_verification_attempts` (keep `failed_verification_attempts` only if it is already shown separately for security-code attempts; otherwise replace).
- After `handleClearSecurityLock` succeeds, the refreshed `fetchSecuritySettings` will now correctly show 0.

## Technical details

- Migration uses `CREATE OR REPLACE FUNCTION public.admin_clear_security_lock(p_user_id uuid)` keeping `SECURITY DEFINER`, `SET search_path = public`, and switching the gate to `is_any_admin(auth.uid())`. Adds the `login_attempts = 0` assignment to the existing `UPDATE public.user_security` and an `UPDATE public.profiles SET account_locked = false WHERE id = p_user_id`.
- Edge function changes are additive; no schema or config.toml changes needed (function already deploys with default `verify_jwt`).
- No new tables, no RLS changes — admin client (service role) bypasses RLS for both updates.

## Out of scope
- No changes to login flow, lockout thresholds, or `track-failed-login` behavior.
- No UI redesign of the Security tab beyond swapping the source field for the counter.