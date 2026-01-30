
# Plan: Add Security Code to Admin "Add New User" Form

## Overview

Add a required 10-digit numeric security code field to the Admin "Add New User" dialog. This security code will be hashed and stored in the `user_security` table upon user creation, enabling security code verification for the new user's first login (along with the `must_change_password` flag).

---

## Current State

| Component | Current Behavior |
|-----------|-----------------|
| `AdminUsersTab.tsx` | Collects email, password, full_name, username, phone, date_of_birth, address, role, and next-of-kin info |
| `admin-create-user` edge function | Creates auth user, profile, role, and username. Does NOT create `user_security` record with security code |
| New user login | User can log in with just password (no security code required) |

## Expected Behavior

| Component | New Behavior |
|-----------|-------------|
| `AdminUsersTab.tsx` | Additional required 10-digit security code field (with confirmation) using InputOTP component |
| `admin-create-user` edge function | Hash the security code and create `user_security` record with `security_code_enabled=true`, `security_code_hash`, and `must_change_password=true` |
| New user login | User must verify security code after password, then change password on first login |

---

## Files to Modify

### 1. `src/components/admin/users/AdminUsersTab.tsx`

**Add to form state (line 59-72):**
```typescript
const [newUserForm, setNewUserForm] = useState({
  // ... existing fields
  security_code: "",           // NEW
  confirm_security_code: "",   // NEW
});
```

**Add import for InputOTP:**
```typescript
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Shield } from "lucide-react";
```

**Update validation in `handleAddUser` (line 199):**
- Add validation for security code (required, exactly 10 digits, must match confirmation)

**Update API call (lines 221-229):**
- Pass `security_code` to the edge function

**Add UI fields after Password field (around line 652):**
- Add a "Security Code Setup" section with:
  - 10-digit InputOTP for security code (required)
  - 10-digit InputOTP for confirmation (required)
  - Explanatory text about the security code purpose

**Reset form state (line 280-293):**
- Include `security_code: ""` and `confirm_security_code: ""`

---

### 2. `supabase/functions/admin-create-user/index.ts`

**Update request parsing (line 70):**
```typescript
const { email, password, full_name, role = 'user', username, security_code } = await req.json()
```

**Add validation:**
- Validate `security_code` is exactly 10 digits if provided
- Make it required (return 400 error if missing)

**After user creation (around line 151), add security record creation:**
```typescript
// Hash security code and create user_security record
const { data: hashData } = await supabaseAdmin.rpc('hash_security_code', {
  p_code: security_code
});

const { error: securityError } = await supabaseAdmin
  .from('user_security')
  .upsert({
    user_id: user.user.id,
    security_code_enabled: true,
    security_code_hash: hashData,
    security_code_for_transfers: true,
    must_change_password: true,
  }, { onConflict: 'user_id' });
```

---

## Database Functions Required

Check if `hash_security_code` RPC function exists. If not, we need to create it:

```sql
CREATE OR REPLACE FUNCTION hash_security_code(p_code text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN crypt(p_code, gen_salt('bf'));
END;
$$;
```

---

## UI Layout for Security Code Section

The security code section will be placed after the Password field and before the Full Name field:

```text
+------------------------------------------+
| Security Code Setup                       |
| 🛡️                                       |
|                                          |
| 10-Digit Security Code *                 |
| [0][1][2][3][4] [5][6][7][8][9]          |
| "This code will be required during        |
|  login verification"                      |
|                                          |
| Confirm Security Code *                   |
| [0][1][2][3][4] [5][6][7][8][9]          |
| "Re-enter your security code to confirm"  |
+------------------------------------------+
```

---

## Validation Rules

| Field | Validation |
|-------|-----------|
| `security_code` | Required, exactly 10 digits, numeric only |
| `confirm_security_code` | Required, must match `security_code` |

---

## User Flow After Implementation

1. Admin opens "Add New User" dialog
2. Admin fills required fields: email, password, full name
3. Admin enters and confirms 10-digit security code (required)
4. Admin fills optional fields (phone, DOB, address, NOK)
5. Admin clicks "Create User"
6. Edge function creates:
   - Auth user
   - Profile
   - Role
   - User security record with hashed security code and `must_change_password=true`
7. New user logs in with password
8. New user is prompted for security code
9. New user must change password
10. New user accesses dashboard

---

## Summary of Changes

| File | Action | Description |
|------|--------|-------------|
| `src/components/admin/users/AdminUsersTab.tsx` | Modify | Add security code input fields with InputOTP, validation, and form state |
| `supabase/functions/admin-create-user/index.ts` | Modify | Accept security_code, hash it, create user_security record |
| Database migration (if needed) | Create | Add `hash_security_code` function if not exists |
