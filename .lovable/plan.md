

# Fix: Add Missing `virtual_admin` Enum Value

## Root Cause

The migration `20260324192142` created the `is_any_admin()` function referencing `role = 'virtual_admin'`, but **never added `virtual_admin` to the `app_role` enum**. The comment "was already added in a previous migration" is incorrect — the database only has `user` and `admin`.

Since every RLS policy now uses `is_any_admin()`, and that function tries to compare against a non-existent enum value, **every single admin query fails** with `invalid input value for enum app_role: "virtual_admin"`.

## Fix

**Single database migration** to add the missing enum value:

```sql
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'virtual_admin';
```

Also add the `created_by_admin` column to `profiles` if it wasn't added:

```sql
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_by_admin uuid;
```

That's it. No frontend changes needed — the code is already correct, it just needs the enum value to exist in the database.

## Files

| File | Change |
|------|--------|
| New migration SQL | `ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'virtual_admin'` and `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS created_by_admin uuid` |

