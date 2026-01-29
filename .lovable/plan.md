
# Fix: Admin Email Change & Email 2FA Support

## Issues Identified

### Issue 1: Default Admin Email Change Breaks Login

**Root Cause**: When an admin changes their email in the Admin Settings page, the `handleSaveProfile` function (line 177-210) only updates the `profiles` table:

```typescript
// Current broken code (line 182-188)
const { error } = await supabase
  .from('profiles')
  .update({
    full_name: editForm.full_name,
    email: editForm.email  // Only updates profiles table!
  })
  .eq('id', editingAdmin.id);
```

This causes two problems:
1. **Login fails with new email** - The `auth.users` table still has the old email, so authentication only works with the old email
2. **Loses "default admin" status** - The `isDefaultAdmin` check compares against `SUPER_ADMIN_EMAIL`, but since profiles.email changed, the admin is no longer recognized as the default

**Solution**: Use the existing `admin-update-user-email` edge function which correctly updates both `auth.users` and `profiles` tables. Also add protection to prevent changing the default admin's email (which would break the hardcoded `SUPER_ADMIN_EMAIL` check).

---

### Issue 2: Admin Portal Lacks Email 2FA Support

**Root Cause**: The `AdminAuth.tsx` page does not implement email 2FA verification. Comparing with `Auth.tsx`:

| Feature | Auth.tsx (User) | AdminAuth.tsx (Admin) |
|---------|-----------------|----------------------|
| Check email 2FA status | Yes (line 213-216) | No |
| Send verification code | Yes (line 234-237) | No |
| Verify email 2FA code | Yes (line 406-454) | No |
| 2FA UI components | Yes | No |

When the default admin enables email 2FA for another admin user (via the Admin Settings toggle), that admin cannot log in because the admin login page doesn't support the 2FA flow.

**Solution**: Add complete email 2FA support to `AdminAuth.tsx`, mirroring the implementation in `Auth.tsx`.

---

## Technical Changes

### 1. Fix Admin Email Update (AdminSettingsPage.tsx)

**Update handleSaveProfile function to use the edge function for email changes:**

```typescript
const handleSaveProfile = async () => {
  if (!editingAdmin) return;
  
  // Prevent changing default admin email (would break the SUPER_ADMIN_EMAIL check)
  if (isDefaultAdmin(editingAdmin.email) && editForm.email !== editingAdmin.email) {
    toast({
      title: "Cannot Change Default Admin Email",
      description: "The default administrator email cannot be modified.",
      variant: "destructive",
    });
    return;
  }
  
  setLoading(true);
  try {
    // Update name in profiles
    const { error: nameError } = await supabase
      .from('profiles')
      .update({ full_name: editForm.full_name })
      .eq('id', editingAdmin.id);
    
    if (nameError) throw nameError;
    
    // If email changed, use edge function to update both auth.users and profiles
    if (editForm.email !== editingAdmin.email) {
      const { data, error } = await supabase.functions.invoke('admin-update-user-email', {
        body: { 
          user_id: editingAdmin.id, 
          new_email: editForm.email 
        }
      });
      
      if (error || !data?.success) {
        throw new Error(data?.error || 'Failed to update email');
      }
    }
    
    toast({ title: "Profile Updated", ... });
    ...
  }
};
```

---

### 2. Add Email 2FA Support to AdminAuth.tsx

**Add state variables for email 2FA:**
```typescript
// Email 2FA states
const [requiresEmail2FA, setRequiresEmail2FA] = useState(false);
const [email2FACode, setEmail2FACode] = useState("");
const [email2FAAttempts, setEmail2FAAttempts] = useState(0);
const [email2FASending, setEmail2FASending] = useState(false);
const [tempUserId, setTempUserId] = useState<string | null>(null);
const [validatedCredentials, setValidatedCredentials] = useState<{email: string; password: string} | null>(null);
```

**Update handleSubmit to check for email 2FA:**
```typescript
// After successful password authentication
const { data: email2faData } = await supabase.functions.invoke(
  'check-email-2fa',
  { body: { email: formData.email } }
);

if (email2faData?.requires_email_2fa) {
  await supabase.auth.signOut();
  setValidatedCredentials({ email: formData.email, password: formData.password });
  setTempUserId(email2faData.user_id);
  
  // Send verification email
  const { data: sendResult } = await supabase.functions.invoke(
    'send-email-2fa',
    { body: { email: formData.email } }
  );
  
  if (sendResult?.success) {
    setRequiresEmail2FA(true);
  }
  return;
}
```

**Add email 2FA verification handler:**
```typescript
const handleEmail2FASubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!tempUserId || email2FACode.length !== 6 || !validatedCredentials) return;
  
  setIsLoading(true);
  try {
    const { data } = await supabase.functions.invoke('verify-email-2fa', {
      body: { user_id: tempUserId, code: email2FACode }
    });
    
    if (data?.success) {
      // Re-authenticate and proceed to dashboard
      await signIn(validatedCredentials.email, validatedCredentials.password);
      // Track login...
    } else {
      setEmail2FAAttempts(prev => prev + 1);
      setEmail2FACode("");
      // Handle max attempts...
    }
  } finally {
    setIsLoading(false);
  }
};
```

**Add email 2FA UI (conditional rendering):**
```typescript
{requiresEmail2FA ? (
  <Card>
    <CardHeader>
      <CardTitle>Email Verification Required</CardTitle>
      <CardDescription>
        Enter the 6-digit code sent to your email
      </CardDescription>
    </CardHeader>
    <CardContent>
      <form onSubmit={handleEmail2FASubmit}>
        <InputOTP value={email2FACode} onChange={setEmail2FACode} maxLength={6}>
          <InputOTPGroup>
            {[0,1,2,3,4,5].map(i => <InputOTPSlot key={i} index={i} />)}
          </InputOTPGroup>
        </InputOTP>
        <Button type="submit" disabled={isLoading || email2FACode.length !== 6}>
          Verify Code
        </Button>
      </form>
    </CardContent>
  </Card>
) : (
  // Existing login form...
)}
```

---

## Summary of Files to Edit

| File | Changes |
|------|---------|
| `src/components/admin/AdminSettingsPage.tsx` | Fix `handleSaveProfile` to use edge function for email updates, prevent default admin email changes |
| `src/pages/AdminAuth.tsx` | Add complete email 2FA flow (states, handlers, UI) |

---

## Expected Outcome

After these changes:
1. **Email Updates**: When a non-default admin changes their email, both `auth.users` and `profiles` are updated correctly, and login works with the new email
2. **Default Admin Protection**: The default admin's email cannot be changed, preserving the `SUPER_ADMIN_EMAIL` check
3. **Admin Email 2FA**: When an admin has email 2FA enabled, they will receive a verification code during login and must enter it to access the admin dashboard
4. **2FA Management**: The default admin can enable/disable email 2FA for other admins, and those settings will be enforced during login
