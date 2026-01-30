

# Plan: Fix Settings Being Automatically Changed

## Problem Identified

The `get_website_settings()` RPC call occasionally fails with "Access denied. Admin role required." (confirmed in database logs). When this happens:

1. The `useWebsiteSettings` hook falls back to default values (`emailAlertsEnabled: false`, `smtpEnabled: false`, `resendEnabled: false`)
2. The `WebsiteSettings` component updates its form state with these wrong defaults
3. When the admin toggles ANY setting, the autosave sends ALL form values (including the wrong defaults) to the database
4. This overwrites the correct values with the defaults

## Root Cause

In `useWebsiteSettings.tsx`, when fetching settings:
- Public settings are fetched first and work correctly
- Admin-only settings are fetched second
- If the admin call fails, sensitive settings are set to default values (all `false`)
- These defaults are then used by the form and can be saved on any toggle action

## Solution

Preserve the current values from the database during refetches when the admin call fails. Only use defaults on initial load when no data exists yet.

---

## File Changes

### 1. `src/hooks/useWebsiteSettings.tsx`

**Change the fetchSettings function to preserve existing values when admin call fails:**

Current approach (problematic):
```text
1. Fetch public settings
2. Set base settings with hardcoded defaults for admin fields
3. Try to fetch admin settings
4. If admin call fails, keep hardcoded defaults (false)
```

New approach:
```text
1. Fetch public settings
2. Set base settings, using EXISTING settings state as defaults for admin fields
3. Try to fetch admin settings
4. If admin call fails, preserve existing values instead of using hardcoded defaults
```

**Specific changes:**

Line 101: Change from `emailAlertsEnabled: false` to `emailAlertsEnabled: settings?.emailAlertsEnabled ?? false`

Lines 107-115: Change from hardcoded `false` defaults to:
```typescript
smtpEnabled: settings?.smtpEnabled ?? false,
smtpHost: settings?.smtpHost ?? null,
smtpPort: settings?.smtpPort ?? 587,
smtpUsername: settings?.smtpUsername ?? null,
smtpPassword: settings?.smtpPassword ?? null,
smtpFromEmail: settings?.smtpFromEmail ?? null,
smtpFromName: settings?.smtpFromName ?? null,
smtpUseSsl: settings?.smtpUseSsl ?? true,
resendEnabled: settings?.resendEnabled ?? false,
```

This ensures that if the admin call fails during a refetch, the existing correct values are preserved.

---

### 2. `src/components/admin/WebsiteSettings.tsx`

**Add a guard to prevent autosave when settings are still loading or incomplete:**

Add a check before autosave to ensure we have valid admin settings:

```typescript
const autoSaveToggle = async (updatedFormData: typeof formData) => {
  // Guard: Don't autosave if we don't have valid admin settings
  // (smtpEnabled and resendEnabled should not both be false unless intentionally set)
  if (!settings?.smtpEnabled && !settings?.resendEnabled && 
      (updatedFormData.smtpEnabled || updatedFormData.resendEnabled)) {
    // Settings context may have stale defaults, skip autosave
    console.warn('Skipping autosave: settings may not have admin data loaded');
    return;
  }
  // ... rest of function
};
```

**Also add a check in the useEffect to prevent updating formData with stale/default values:**

```typescript
useEffect(() => {
  if (settings) {
    // Only update form if we have valid admin settings loaded
    // Check if at least one email provider is enabled (admin settings were loaded)
    const hasAdminSettings = settings.smtpEnabled || settings.resendEnabled;
    
    if (!hasAdminSettings && formData.smtpEnabled) {
      // Don't overwrite valid form data with bad defaults
      console.warn('Skipping form update: admin settings not loaded');
      return;
    }
    
    setFormData({...});
  }
}, [settings, ...]);
```

---

## Summary

| File | Change | Purpose |
|------|--------|---------|
| `useWebsiteSettings.tsx` | Use existing state as fallback instead of hardcoded defaults | Preserve correct values when admin RPC fails |
| `WebsiteSettings.tsx` | Add guards to prevent saving incomplete data | Prevent autosave from overwriting with bad defaults |

## Alternative Approach (Simpler)

Instead of the above, we could simply ensure at least one email provider is always set in the defaults:

In `useWebsiteSettings.tsx`, change line 115 from `resendEnabled: false` to `resendEnabled: true` - making Resend the default fallback. This matches the behavior in `handleInputChange` where disabling one provider enables the other.

However, this doesn't fully solve the issue because `emailAlertsEnabled` would still reset to `false`.

The recommended approach is the first solution: preserve existing state values as fallbacks during refetches.

