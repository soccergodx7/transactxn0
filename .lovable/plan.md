# Change security code from 10 digits to 6 digits

## Where the code is used today (all will switch to 6 digits)
- Sign-in security code step (login page and the security verification screen)
- Transfer authorization pop-up (Other Banks and International transfers)
- User Security page: set up / change security code
- Account opening application: Security step (create + confirm code)
- Admin: Create New User dialog (security code field)
- Server-side checks: admin user creation, account application processing/approval

## Changes
1. All code entry boxes show 6 slots instead of 10; buttons enable at 6 digits.
2. All text updated from "10-digit" to "6-digit".
3. Validation everywhere requires exactly 6 numbers (screen forms and server checks).
4. Backup codes generated as 6-digit numbers.

## Important: existing users
Codes are stored scrambled, so existing 10-digit codes cannot be shortened. After this change, users with a 10-digit code will no longer be able to enter it. Options handled in the build:
- Users set a new 6-digit code from their Security page, or an admin turns off / resets their code (already available in User Profile Settings).

## Not changed
- Admin-defined transfer codes 1-3 (10 alphanumeric characters) — separate feature; can be changed too if wanted.
- Email sign-in codes (already 6 digits), account and reference numbers.

## Technical details
- Frontend: `Auth.tsx`, `SecurityVerificationScreen.tsx`, `TransferSecurityCodeModal.tsx`, `Security.tsx`, `SecurityStep.tsx`, `accountApplicationSchema.ts`, `AdminUsersTab.tsx`, `useSecurityCode.tsx` (check for length logic).
- Edge functions: `admin-create-user` regex `^\d{6}$`; review `process-account-application`, `approve-account-application` for length checks; redeploy.
- Migration: update `generate_backup_codes` to 6-digit; review `verify_security_code` / `update_security_code` for any length constraint.
