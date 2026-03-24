

# Implementation Plan: Virtual Admin Role System

## Overview

Introduce a new `virtual_admin` role that provides limited admin access. The default (super) admin can create virtual admin accounts that have restricted visibility and permissions within the admin console.

---

## Database Changes

### 1. Add `virtual_admin` to `app_role` enum
```sql
ALTER TYPE public.app_role ADD VALUE 'virtual_admin';
```

### 2. Add `created_by_admin` column to `profiles` table
Track which admin created a user, so virtual admins only see users they created.
```sql
ALTER TABLE public.profiles ADD COLUMN created_by_admin uuid;
```

### 3. Add `created_by_admin` column to `account_applications` table
Track which applications were submitted after a virtual admin's creation timestamp (for "newly submitted" logic).

### 4. Update `has_role` function
Update to also return true for `virtual_admin` when checking for `admin` role (so existing RLS policies continue to work), OR create a separate `is_any_admin` function.

**Chosen approach**: Create an `is_any_admin(_user_id uuid)` security definer function that checks for either `admin` or `virtual_admin` roles. Update all existing RLS policies that use `has_role(auth.uid(), 'admin')` to use `is_any_admin(auth.uid())` instead. This preserves the distinction between the two roles while granting virtual admins base-level admin data access.

### 5. Update RLS policies
All admin-related RLS policies currently check `has_role(auth.uid(), 'admin')`. These need to also allow `virtual_admin`. Using the `is_any_admin()` function simplifies this.

---

## Frontend Changes

### 1. AdminDashboard.tsx — Role verification and context
- Update `verifyAdminRole` to accept both `admin` and `virtual_admin` roles
- Store the admin's role type in state (`adminRole: 'admin' | 'virtual_admin'`)
- Pass `adminRole` and `user.id` as props to child components

### 2. AdminNavigation.tsx — Hide Website Settings for virtual admins
- Accept `adminRole` prop
- Filter out `website` navigation item when `adminRole === 'virtual_admin'`

### 3. AdminDashboard.tsx — Block section access
- If virtual admin tries to access `website` section, redirect to overview
- Pass `adminRole` to all section components

### 4. AdminUsersTab.tsx — Filter users by creator
- Accept `adminRole` and `currentAdminId` props
- When `adminRole === 'virtual_admin'`: filter users to only show those where `created_by_admin === currentAdminId`
- Virtual admins can still create new users (the `admin-create-user` edge function will set `created_by_admin`)

### 5. AdminTransactions.tsx — Filter transactions for virtual admins
- Accept `adminRole` and `currentAdminId` props
- When `adminRole === 'virtual_admin'`:
  - "All Transactions" tab: only show transactions for users created by this virtual admin
  - "Admin Transactions" tab: only show transactions where `created_by === currentAdminId`

### 6. AdminCreatedTransactions.tsx — Filter by current admin
- Accept `adminRole` and `currentAdminId` props
- When `virtual_admin`: add `.eq('created_by', currentAdminId)` filter

### 7. AdminSettingsPage.tsx — Hide admin accounts from virtual admins
- When `adminRole === 'virtual_admin'`: hide the admin user list entirely
- Virtual admins cannot add or manage other admin accounts

### 8. AdminAOSTab.tsx — Filter account applications
- Accept `adminRole` and `currentAdminId` props
- When `virtual_admin`:
  - Can only see applications submitted after the virtual admin account was created
  - Can approve new applications but cannot approve/reject applications that were pending before their account creation
  - Already-pending applications (before virtual admin creation) remain visible to other admins only

### 9. AdminSettingsPage.tsx — Add Virtual Admin creation
- In the "Add Administrator" dialog (available only to super admin), add a role selector: "Full Admin" vs "Virtual Admin"
- Virtual admin creation sets the `virtual_admin` role instead of `admin`

### 10. admin-create-user edge function
- Update to store `created_by_admin` in the profile when creating users
- Accept and pass through the requesting admin's ID

---

## Edge Function Changes

### `admin-create-user/index.ts`
- After creating the user profile, update `profiles.created_by_admin` with the requesting admin's ID
- Validate that `virtual_admin` role users can only create `user` role accounts (not admin/virtual_admin)

### `approve-account-application/index.ts`
- Update role check to accept both `admin` and `virtual_admin`
- When a virtual admin approves, set `created_by_admin` on the new profile

---

## Summary of Restrictions for Virtual Admin

| Feature | Access |
|---------|--------|
| Create users | Yes (sets `created_by_admin`) |
| View users | Only users they created |
| View all transactions | Only for users they created |
| View admin transactions | Only their own |
| Approve new applications | Yes (submitted after their creation) |
| Approve old pending applications | No |
| View admin accounts | No |
| Website Settings | No access |
| Email Templates | Yes |
| Deposits | Yes |
| Reports | Yes |
| Other admin functions | Yes |

---

## Files to Modify

| File | Change |
|------|--------|
| Migration SQL | Add `virtual_admin` to enum, add `created_by_admin` column, create `is_any_admin()` function, update RLS policies |
| `src/pages/AdminDashboard.tsx` | Store admin role, pass as prop, block website section |
| `src/components/admin/AdminNavigation.tsx` | Accept `adminRole`, hide website settings |
| `src/components/admin/users/AdminUsersTab.tsx` | Filter users by `created_by_admin` |
| `src/components/admin/users/RefactoredAdminUserManagement.tsx` | Pass through `adminRole` and `currentAdminId` |
| `src/components/admin/AdminTransactions.tsx` | Filter transactions for virtual admins |
| `src/components/admin/AdminCreatedTransactions.tsx` | Filter by `created_by` for virtual admins |
| `src/components/admin/AdminSettingsPage.tsx` | Hide admin list, add virtual admin creation option |
| `src/components/admin/users/AdminAOSTab.tsx` | Filter applications for virtual admins |
| `supabase/functions/admin-create-user/index.ts` | Set `created_by_admin` on profile |
| `supabase/functions/approve-account-application/index.ts` | Accept virtual_admin role |

