
# Plan: Fix Duplicate Emails and Replace Password with Security Code

## Overview

This plan addresses two issues:
1. Eliminating duplicate approval emails by removing the redundant email call from the frontend
2. Replacing password fields in the application form with a 10-digit security code that will be enabled upon account approval

## Issue 1: Fix Duplicate Approval Emails

### Root Cause
Two separate calls to `send-application-decision` are being made:
- The `approve-account-application` edge function sends the approval email with the temporary password (correct)
- The `ApplicationDetailsDialog.tsx` frontend component makes a second call after approval succeeds (duplicate)

### Solution
Remove the redundant email call from `ApplicationDetailsDialog.tsx`. The edge function already handles sending the single approval email with all necessary details including the temporary password.

### Files to Modify
| File | Change |
|------|--------|
| `src/components/admin/users/ApplicationDetailsDialog.tsx` | Remove the `send-application-decision` function call (lines 148-164) |

---

## Issue 2: Replace Password Fields with Security Code

### Current State
- The application form collects password + confirmPassword in the Security step
- Passwords are validated client-side but never stored (password_hash is set to null)
- A server-generated password is sent via email on approval

### New Behavior
1. User enters a 10-digit numeric security code during application instead of password
2. The security code is stored securely (hashed) in the application record
3. Upon approval:
   - A temporary password is still generated server-side and sent via email
   - The user's security code is enabled for login verification
   - A `must_change_password` flag is set to force password change on first login
4. User can disable security code login later in their Security settings

### Database Changes

#### Add security_code column to account_applications
```sql
ALTER TABLE account_applications ADD COLUMN security_code_hash text;
```

#### Add must_change_password flag to user_security
```sql
ALTER TABLE user_security ADD COLUMN must_change_password boolean DEFAULT false;
```

### Frontend Changes

#### 1. Update SecurityStep.tsx
- Remove password and confirmPassword fields
- Add a single 10-digit numeric security code input using InputOTP component
- Add a confirmation input for the security code
- Update section title from "Internet Banking Credentials" to "Security Code Setup"
- Add explanatory text about the security code purpose

#### 2. Update accountApplicationSchema.ts
- Remove password and confirmPassword validation
- Add securityCode validation (exactly 10 digits, numeric only)
- Add confirmSecurityCode with matching validation

#### 3. Update types/accountApplication.ts (Security interface)
- Remove password and confirmPassword fields
- Add securityCode and confirmSecurityCode fields

#### 4. Update AccountApplication.tsx
- Update default values for security form (remove password fields, add security code fields)
- Update reset function accordingly

#### 5. Remove PasswordStrengthMeter reference
- Remove import from SecurityStep.tsx (no longer needed)

### Backend Changes

#### 1. Update process-account-application edge function
- Accept and hash the security code from the application
- Store the hashed security code in account_applications.security_code_hash

#### 2. Update approve-account-application edge function
- When creating user_security record, enable security_code_enabled and set the security_code_hash from the application
- Set must_change_password = true on the user_security record

#### 3. Update Auth.tsx (Login Flow)
- After successful login, check if user has must_change_password = true
- If true, redirect to a password change flow before allowing access to dashboard
- After password change, set must_change_password = false

### Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| DB Migration | Create | Add security_code_hash to account_applications, must_change_password to user_security |
| `src/components/account-application/SecurityStep.tsx` | Modify | Replace password fields with 10-digit security code OTP inputs |
| `src/lib/accountApplicationSchema.ts` | Modify | Replace password validation with security code validation |
| `src/types/accountApplication.ts` | Modify | Update Security interface |
| `src/pages/AccountApplication.tsx` | Modify | Update form defaults |
| `supabase/functions/process-account-application/index.ts` | Modify | Hash and store security code |
| `supabase/functions/approve-account-application/index.ts` | Modify | Enable security code on approval, set must_change_password |
| `src/pages/Auth.tsx` | Modify | Add password change redirect after first login |
| `src/components/admin/users/ApplicationDetailsDialog.tsx` | Modify | Remove duplicate email call |

---

## User Flow After Implementation

### Account Application Flow
1. User fills out application form
2. In the Security step, user creates a 10-digit numeric security code
3. Application is submitted with hashed security code stored in database
4. Admin approves application
5. User receives single email with:
   - Account number
   - Login email/username
   - Temporary password
   - Notification that security code is enabled

### First Login Flow
1. User logs in with email/username + temporary password
2. If security code is enabled, user enters their security code
3. System detects `must_change_password = true`
4. User is redirected to mandatory password change screen
5. After changing password, `must_change_password` is set to false
6. User proceeds to dashboard

### Security Code Management
- Users can disable security code for login in Security settings
- Users can keep security code enabled for transfers only
- Security code remains as an additional authentication layer

---

## Technical Notes

### Security Code Format
- Exactly 10 digits (0-9)
- Stored as bcrypt hash using pgcrypto
- Uses existing `toggle_security_code` and `verify_security_code` database functions

### Password Security
- Temporary password is still generated server-side (14 characters, cryptographically secure)
- Never stored in application record
- Sent only via email

### Backward Compatibility
- Existing pending applications without security_code_hash will still work
- Admin can still approve them (security code will not be enabled)
