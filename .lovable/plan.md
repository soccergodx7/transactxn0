
# Plan: Login with Username Support

## Overview

This plan adds the ability for users to log in using their username (from the account application form) in addition to email. It also adds a username field when admins manually create users.

## Database Changes

### Add `username` Column to Profiles Table

- Add a new `username` column to the `profiles` table (nullable, unique, case-insensitive)
- Create a unique index for case-insensitive lookups
- This will store the username from account applications or admin-created users

```sql
ALTER TABLE profiles ADD COLUMN username text UNIQUE;
CREATE UNIQUE INDEX profiles_username_lower_idx ON profiles(LOWER(username));
```

## Backend Changes

### 1. New Edge Function: `resolve-login-identifier`

Create a new edge function that:
- Accepts either an email or username
- Returns the email address associated with that identifier
- This allows the login flow to work with Supabase Auth (which requires email)

Logic:
- If input contains `@`, treat it as email and return as-is
- Otherwise, look up the username in the `profiles` table and return the associated email

### 2. Update `approve-account-application` Edge Function

When an application is approved:
- Copy the `desired_username` from the application to the new `username` column in profiles

### 3. Update `admin-create-user` Edge Function

- Accept an optional `username` parameter in the request body
- Store the username in the profiles table when creating the user

## Frontend Changes

### 1. Update User Login Form (`Auth.tsx`)

- Change the email input label to "Email or Username"
- Update placeholder text to "Enter your email or username"
- Update validation to accept either email format or username format
- Before calling `signIn()`, resolve the identifier to an email using the new edge function

### 2. Update Admin Add User Dialog (`AdminUsersTab.tsx`)

- Add a new "Username" input field to the Add User form
- Make it optional but recommended
- Pass the username to the `admin-create-user` edge function

### 3. Fix UsernameAvailabilityChecker

- Update to check the new `username` column in profiles instead of incorrectly checking email
- Also check pending applications' `desired_username` to prevent duplicates

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/[timestamp].sql` | Create | Add `username` column to profiles table |
| `supabase/functions/resolve-login-identifier/index.ts` | Create | New edge function to resolve username to email |
| `supabase/functions/approve-account-application/index.ts` | Modify | Store username when creating profile |
| `supabase/functions/admin-create-user/index.ts` | Modify | Accept and store username |
| `src/pages/Auth.tsx` | Modify | Update login to accept email or username |
| `src/components/admin/users/AdminUsersTab.tsx` | Modify | Add username field to Add User form |
| `src/components/account-application/UsernameAvailabilityChecker.tsx` | Modify | Check correct username field |

## User Flow After Implementation

### For Account Applicants:
1. User fills out account opening form with their desired username
2. Admin approves application
3. Username is saved to their profile
4. User can now log in with either their email or username

### For Admin-Created Users:
1. Admin opens "Add User" dialog
2. Admin enters email, password, full name, and optionally a username
3. User account is created with the username stored
4. User can log in with email or username

### Login Flow:
1. User enters email OR username in the login field
2. System checks if input contains "@"
   - If yes: proceed with email login
   - If no: look up username in profiles, get associated email
3. Authenticate with resolved email + password
4. Continue with existing 2FA/security code flows if enabled

## Technical Notes

- Usernames are case-insensitive for login purposes
- Usernames must be unique across all users
- The edge function uses service role to look up usernames (no auth required for the lookup itself)
- Security: Rate limiting should be considered to prevent username enumeration
