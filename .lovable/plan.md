
# Plan: Standardize Email Template Variable Processing

## Problem Summary

The email notification system has inconsistent variable placeholder handling, causing some template variables to display incorrectly (e.g., `{{bank_name}}` showing literally instead of being replaced with the actual bank name).

**Root Causes:**
1. Templates in the database use mixed formats (`{variable}` vs `{{variable}}`)
2. Edge functions have inconsistent variable replacement logic
3. The admin template editor only inserts single-brace format

---

## Solution: Dual-Format Support Everywhere

Rather than updating all templates in the database (which would require a complex migration and risk breaking existing customizations), the fix will ensure **all edge functions and frontend components support both `{variable}` and `{{variable}}` formats** consistently.

---

## Files to Modify

### 1. `supabase/functions/send-application-verification/index.ts`
**Problem:** Only replaces `{{variable}}` format, missing single-brace support
**Fix:** Add both replacement patterns for all variables

```text
Current (lines 91-98):
  emailSubject = templateData.subject_template
    .replace(/\{\{bank_name\}\}/g, effectiveBankName);
  emailHtml = templateData.html_template
    .replace(/\{\{bank_name\}\}/g, effectiveBankName)
    .replace(/\{\{verification_code\}\}/g, verificationCode)
    ...

New approach:
  Create a unified replacement function that handles both formats
  for all variables: bank_name, verification_code, expiry_time, applicant_email
```

### 2. `supabase/functions/send-transaction-email/index.ts`
**Problem:** Only replaces `{variable}` format (lines 118-122)
**Fix:** Add dual-format replacement using regex for both patterns

```text
Current (lines 118-122):
  Object.entries(templateVariables).forEach(([key, value]) => {
    const regex = new RegExp(`{${key}}`, 'g');
    processedSubject = processedSubject.replace(regex, value);
    processedHtml = processedHtml.replace(regex, value);
  });

New approach:
  Add a second regex for {{variable}} format
```

### 3. `supabase/functions/send-transfer-notification/index.ts`
**Problem:** Only replaces `{variable}` format (lines 137-141)
**Fix:** Same dual-format replacement approach

### 4. `src/components/admin/email-templates/TemplatePreview.tsx`
**Problem:** Only replaces `{variable}` format (lines 49-55)
**Fix:** Add dual-format replacement for template preview rendering

```text
Current (lines 49-55):
  const processTemplate = (template: string) => {
    let processed = template;
    Object.entries(sampleData).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, 'g');
      processed = processed.replace(regex, value);
    });
    return processed;
  };

New approach:
  Add regex for {{variable}} format as well
```

---

## Implementation Details

### Unified Variable Replacement Pattern

All edge functions will use this consistent approach:

```typescript
// Replace template variables (handle both {var} and {{var}} formats)
Object.entries(templateVariables).forEach(([key, value]) => {
  const singleBrace = new RegExp(`\\{${key}\\}`, 'g');
  const doubleBrace = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
  processedSubject = processedSubject.replace(singleBrace, value).replace(doubleBrace, value);
  processedHtml = processedHtml.replace(singleBrace, value).replace(doubleBrace, value);
});
```

### Edge Functions Already Correctly Handling Both Formats
These functions already implement dual-format replacement and require no changes:
- `send-application-decision/index.ts` (lines 77-128)
- `process-account-application/index.ts` (lines 148-166)
- `send-crypto-deposit-email/index.ts` (lines 112-117)
- `send-email-2fa/index.ts` (lines 195-199)

---

## Summary of Changes

| File | Current Issue | Fix |
|------|---------------|-----|
| `send-application-verification/index.ts` | Only `{{var}}` | Add `{var}` support |
| `send-transaction-email/index.ts` | Only `{var}` | Add `{{var}}` support |
| `send-transfer-notification/index.ts` | Only `{var}` | Add `{{var}}` support |
| `TemplatePreview.tsx` | Only `{var}` | Add `{{var}}` support for preview |

---

## Testing Recommendations

After implementation:
1. Test sending account application verification email
2. Test application approval email
3. Test transaction credit/debit alerts
4. Test transfer notification emails (domestic and international)
5. Verify template preview in admin console shows variables correctly for both formats
