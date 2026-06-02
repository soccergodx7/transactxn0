# Remove logo placeholders during page load

## Problem

While `useWebsiteSettings` is fetching from the database, the user console header briefly renders a fallback ("StarBank" text + a generic Vault icon) before swapping to the real logo. The user wants no placeholder ever — only the real configured logo should appear, and nothing should be shown in the logo area while it loads or if no logo is set.

## Changes

### 1. `src/pages/Dashboard.tsx` (user console header, ~lines 749-772)
Replace the logo block so that:
- While `isLoading` or `settings` is undefined → render an invisible spacer with the same height as the logo (to prevent header layout shift) and no text/icon.
- Once loaded, if `settings.logoUrl` is set → render only the `<img>`.
- If `settings.logoUrl` is null → render only `settings.bankName` text (no Vault icon, no "StarBank" string).

Remove the literal `|| 'StarBank'` fallback entirely.

### 2. `src/components/Header.tsx` (public marketing header, ~lines 47-65 and 232)
Same treatment: gate the logo/name on `!isLoading`, render only the real `logoUrl` image when available, otherwise only `settings.bankName`. No Vault icon placeholder during load.

### 3. `src/components/admin/AdminHeader.tsx` (~lines 20-44)
Already gates on `!isLoading && settings`, but currently still shows a Vault icon when `logoUrl` is missing. Change to: while loading → invisible spacer; when loaded → real logo image if set, otherwise just bank name text. No Vault placeholder.

### 4. `src/components/Footer.tsx` (~lines 24-40, 119-140)
Same pattern for the two footer logo blocks: render the real logo only after load, no Vault fallback during loading.

### 5. Remove the `'StarBank'` string from `src/pages/Dashboard.tsx`
This is the only runtime reference in `src/`. Historical SQL migrations under `supabase/migrations/` that still contain the literal default `'StarBank'` will not be rewritten (migrations are immutable history) — they have no effect on what users see because the `website_settings` row is already populated with the real bank name from settings.

## Out of scope

- Other `|| 'Capital Investment Bank'` fallbacks (Auth page copy, About page, AdminFooter text, etc.) — the user only asked about logo placeholders and the "StarBank" placeholder. Those textual fallbacks are not in logo areas and are left untouched.
- PDF generators that hard-code "Capital Investment Bank" (Statements, Reports, receipt) — not the logo area; out of scope.

## Technical notes

The invisible spacer keeps the header height stable so the page doesn't jump when the logo finally renders. Implementation: a div with the same `h-8 sm:h-10 lg:h-12` classes and `aria-hidden`, no children.
