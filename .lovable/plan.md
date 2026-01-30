
# Plan: Fix Persistent Email Settings Issue

## Problem Summary

When an admin logs out and logs back in (or accesses from a different browser), the Transactional Emails setting reverts to disabled and the Email Provider Configuration shows no selected provider. The database has the correct values, but the UI initializes with wrong defaults.

## Root Cause

1. **Wrong Default Values**: Both `useWebsiteSettings.tsx` and `WebsiteSettings.tsx` have hardcoded defaults with `smtpEnabled: false`, `resendEnabled: false`, and `emailAlertsEnabled: false`

2. **Race Condition on Login**: When an admin logs in, the `get_website_settings()` RPC call may fail temporarily (auth token not yet fully validated). When this happens, the system falls back to the wrong defaults.

3. **Form Syncs with Bad Defaults**: The form state syncs with these incorrect default values, and if the admin toggles any setting, all values (including the wrong defaults) get saved to the database.

---

## Solution

### File 1: `src/hooks/useWebsiteSettings.tsx`

**Change the DEFAULT_SETTINGS** to match the user's requirements:

| Setting | Current Default | New Default |
|---------|----------------|-------------|
| `emailAlertsEnabled` | `false` | `true` |
| `smtpEnabled` | `false` | `true` |
| `resendEnabled` | `false` | `false` |

This ensures that if defaults are used, they match the expected configuration.

**Lines to change:**
- Line 57: `emailAlertsEnabled: false,` → `emailAlertsEnabled: true,`
- Line 62: `smtpEnabled: false,` → `smtpEnabled: true,`
- Line 70 remains: `resendEnabled: false,` (unchanged)

Also update the fallback values in `fetchSettings()`:
- Line 107: `emailAlertsEnabled: settingsRef.current?.emailAlertsEnabled ?? false,` → `... ?? true`
- Line 113: `smtpEnabled: settingsRef.current?.smtpEnabled ?? false,` → `... ?? true`
- Line 121 remains: `resendEnabled: settingsRef.current?.resendEnabled ?? false,` (unchanged - false is correct)

---

### File 2: `src/components/admin/WebsiteSettings.tsx`

**Change the initial formData state** to match the new defaults:

| Setting | Current Default | New Default |
|---------|----------------|-------------|
| `emailAlertsEnabled` | `false` | `true` |
| `smtpEnabled` | `false` | `true` |
| `resendEnabled` | `false` | `false` |

**Lines to change:**
- Line 30: `emailAlertsEnabled: false,` → `emailAlertsEnabled: true,`
- Line 36: `resendEnabled: false,` → remains `false`
- Line 37: `smtpEnabled: false,` → `smtpEnabled: true,`

**Improve the guard in useEffect (lines 71-83):**

Current guard logic checks if settings have a provider enabled. This is insufficient because on RPC failure, settings will have all false values. 

Update the guard to be more robust:
- Skip form updates if `isLoading` is true
- Skip form updates if settings appear to be stale (smtpEnabled, resendEnabled, and emailAlertsEnabled are all false, which is unlikely for a real configuration)

```text
// Enhanced guard logic
if (settings) {
  // If all admin-controlled email settings are false, this likely means
  // the admin RPC failed and we have stale defaults - skip update
  const looksLikeStaleDefaults = !settings.smtpEnabled && !settings.resendEnabled && !settings.emailAlertsEnabled;
  const formHasValidConfig = formData.smtpEnabled || formData.resendEnabled;
  
  if (looksLikeStaleDefaults && formHasValidConfig) {
    console.warn('Skipping form update: settings appear to be stale defaults');
    return;
  }
  
  // Proceed with form update...
}
```

---

## Summary of Changes

| File | Change | Purpose |
|------|--------|---------|
| `useWebsiteSettings.tsx` | Update DEFAULT_SETTINGS to have `emailAlertsEnabled: true`, `smtpEnabled: true` | Correct fallback defaults |
| `useWebsiteSettings.tsx` | Update fallback values in `fetchSettings()` | Preserve correct values on RPC failure |
| `WebsiteSettings.tsx` | Update initial formData state | Match expected defaults |
| `WebsiteSettings.tsx` | Improve useEffect guard | Prevent syncing stale defaults to form |

## Expected Behavior After Fix

1. **New installations**: Will default to Custom SMTP enabled and Transactional Emails enabled
2. **Existing installations**: Database values will be preserved; if admin RPC fails, the system defaults to SMTP+Transactional enabled rather than all disabled
3. **Session persistence**: Settings will remain consistent across browser sessions and devices because the defaults now match the expected configuration

## Testing

After implementation, verify by:
1. Setting Transactional Emails to Enabled and Custom SMTP as provider
2. Logging out of admin console
3. Logging back in from same browser - settings should persist
4. Logging in from different browser/incognito - settings should still be correct
