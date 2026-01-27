

# Bug Fixes: Email Encoding, Document Access, and Account Approval

## Summary of Issues Identified

After thorough investigation, I have identified the root causes for all 3 issues and have developed a comprehensive fix plan.

---

## Issue 1: "=20" Encoding Artifacts in Emails

### Root Cause
The `send-email-smtp` edge function already has HTML minification (line 87), but **other edge functions that send emails directly via SMTP (not through `send-email-smtp`)** are missing this fix. Additionally, functions that call `send-email-smtp` may still have issues if the template stored in the database contains excessive whitespace and newlines.

**Affected Functions:**
1. `send-email-2fa/index.ts` - Lines 223-229: Sends email directly via SMTP without minifying HTML
2. `send-application-verification/index.ts` - Lines 124-130: Sends email directly via SMTP without minifying HTML
3. `send-transaction-email/index.ts` - Lines 151-157: Sends email directly via SMTP without minifying HTML

### Solution
Update all edge functions that send emails directly via SMTP to minify HTML before sending. This involves adding the following line before each SMTP send operation:

```typescript
// Minify HTML to prevent Quoted-Printable encoding issues (=20 artifacts)
const minifiedHtml = processedHtml.replace(/\n/g, '').replace(/\s{2,}/g, ' ').trim();
```

**Files to modify:**
- `supabase/functions/send-email-2fa/index.ts` - Add HTML minification before line 223
- `supabase/functions/send-application-verification/index.ts` - Add HTML minification before line 124
- `supabase/functions/send-transaction-email/index.ts` - Add HTML minification before line 151

---

## Issue 2: Document Preview & Download Not Working

### Root Cause
Multiple issues identified:

1. **Missing Storage RLS Policies**: The `kyc-applications` bucket (where account application documents are stored) has **NO RLS policies** for admin access. The query shows policies exist for `kyc-documents`, `deposits`, and `website-assets` buckets, but NOT for `kyc-applications`.

2. **Incorrect Document URL Format**: The `id_document_url` and `proof_of_address_url` fields in `account_applications` store only the **file path** (e.g., `1769431798565_id_jjones.jpg`), NOT the full public/signed URL. The current code at lines 299-303 tries to use these paths directly as image sources:
   ```javascript
   src={application.id_document_url}  // This is just a filename, not a URL!
   ```

3. **Download Logic Issues**: The current download code (lines 330-338) creates a link with `target='_blank'` which opens a new tab, potentially triggering auth flows. It also doesn't properly fetch the file blob for download.

### Solution

**Part A: Add Storage RLS Policies for Admin Access**
Create a database migration to add RLS policies allowing admins to access the `kyc-applications` bucket:

```sql
CREATE POLICY "Admins can view all KYC applications"
ON storage.objects FOR SELECT
USING (bucket_id = 'kyc-applications' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can download KYC applications"
ON storage.objects FOR SELECT
USING (bucket_id = 'kyc-applications' AND has_role(auth.uid(), 'admin'::app_role));
```

**Part B: Fix ApplicationDetailsDialog to Generate Proper URLs**
Update the component to:
1. Remove the non-working image preview (as requested by user)
2. Generate signed URLs from the Supabase storage bucket for proper access
3. Fix the download functionality to properly fetch and download the file

**Changes to `src/components/admin/users/ApplicationDetailsDialog.tsx`:**
- Remove the `<img>` preview elements that don't work
- Update "View Full Size" to use `supabase.storage.from('kyc-applications').createSignedUrl()`
- Update "Download" to properly fetch the file blob and trigger a real download

---

## Issue 3: "Approve Application" Edge Function Error

### Root Cause
From the edge function logs, the error is clear:

```
Error creating profile: duplicate key value violates unique constraint "profiles_pkey"
Key (id)=(0dc22118-f6f1-4dbb-97d4-850255941978) already exists.
```

**The issue is a race condition / retry problem:**
1. Admin clicks "Approve Application"
2. Edge function creates auth user successfully (logged: "Created auth user: 0dc22118...")
3. Edge function attempts to create profile with the same ID
4. Profile creation fails because Supabase has an **automatic trigger** that creates a profile when an auth.user is created
5. The cleanup code deletes the auth user
6. Admin retries, same issue repeats

**The automatic profile creation trigger** is inserting a row into `profiles` before the edge function can do it explicitly, causing the duplicate key violation.

### Solution
Modify the `approve-account-application` edge function to:

1. **Check if profile already exists** before inserting (use upsert or check-then-update pattern)
2. **Update the existing profile** instead of inserting if it already exists
3. **Handle the race condition gracefully** by catching the duplicate key error and updating instead

**Changes to `supabase/functions/approve-account-application/index.ts`:**

```typescript
// Instead of INSERT, use UPSERT pattern
const { error: profileError } = await supabaseAdmin
  .from('profiles')
  .upsert({
    id: userId,
    email: application.email,
    full_name: fullName,
    phone: application.phone_number,
    address: [...].filter(Boolean).join(', '),
    date_of_birth: application.date_of_birth
  }, { onConflict: 'id' });
```

Alternatively, check if profile exists first and update if needed:

```typescript
// Check if profile exists (may have been created by trigger)
const { data: existingProfile } = await supabaseAdmin
  .from('profiles')
  .select('id')
  .eq('id', userId)
  .single();

if (existingProfile) {
  // Update existing profile
  await supabaseAdmin.from('profiles').update({...}).eq('id', userId);
} else {
  // Insert new profile
  await supabaseAdmin.from('profiles').insert({...});
}
```

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `supabase/functions/send-email-2fa/index.ts` | Modify | Add HTML minification before SMTP send |
| `supabase/functions/send-application-verification/index.ts` | Modify | Add HTML minification before SMTP send |
| `supabase/functions/send-transaction-email/index.ts` | Modify | Add HTML minification before SMTP send |
| `supabase/migrations/xxx.sql` | Create | Add RLS policies for `kyc-applications` bucket |
| `src/components/admin/users/ApplicationDetailsDialog.tsx` | Modify | Remove broken preview, fix document URLs and download |
| `supabase/functions/approve-account-application/index.ts` | Modify | Use upsert instead of insert for profile creation |

---

## Technical Details

### Email Minification Pattern
Each function that sends emails directly via SMTP needs:
```typescript
// Before sending
const minifiedHtml = processedHtml.replace(/\n/g, '').replace(/\s{2,}/g, ' ').trim();

// In send call
html: minifiedHtml,
```

### Document URL Generation Pattern
```typescript
const getDocumentUrl = async (path: string) => {
  const { data, error } = await supabase.storage
    .from('kyc-applications')
    .createSignedUrl(path, 3600); // 1 hour expiry
  return data?.signedUrl || null;
};
```

### Profile Upsert Pattern
```typescript
await supabaseAdmin.from('profiles').upsert({
  id: userId,
  email: application.email,
  // ... other fields
}, { 
  onConflict: 'id',
  ignoreDuplicates: false 
});
```

---

## Testing Checklist

1. [ ] Submit account application → Verify confirmation email has no "=20" artifacts
2. [ ] Trigger 2FA login → Verify 2FA email has no "=20" artifacts
3. [ ] Admin views application details → Documents display URL correctly
4. [ ] Admin clicks "Download" → File downloads correctly with proper name
5. [ ] Admin approves application → Success, no duplicate key error
6. [ ] User receives approval email with account details
7. [ ] User can login with their email and temporary password

