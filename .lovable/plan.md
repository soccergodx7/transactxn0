## 1. Add "United States" to International Transfer country list

`src/lib/countries.ts` is missing `"United States"` (it has UK but not US). Add it to the `ALLOWED_COUNTRIES` array — the list is sorted automatically so it will appear in the right place. This is the source for the Recipient Country dropdown in `InternationalTransfer.tsx`.

## 2. Enlarge profile picture in the user console

The profile photo on `src/pages/user/Profile.tsx` (Profile & Bio Details page) currently uses `w-24 h-24` (96px). Double it to `w-48 h-48` (192px) and bump the fallback text (`text-lg` → `text-3xl`) so initials remain proportional. The surrounding flex layout already accommodates a larger avatar without breaking the card.

The small header avatar on the Dashboard (`h-8 w-8 sm:h-10 sm:w-10`) is intentionally compact for the header bar and will be left unchanged.

## 3. Test "Same Bank Transfer"

Use the browser tool against the preview to execute one real same-bank transfer end-to-end as the currently logged-in user:

- Navigate to Transfers → Domestic Transfer → Same Bank Transfer.
- Look up a recipient account (use an existing test recipient if one is visible to the user; otherwise stop and ask the user for a recipient account number).
- Submit a tiny amount (e.g. $1.00), confirm the review modal, and watch the progress modal complete.
- Verify in the UI: confirmation screen renders, transaction appears in Transfer History, source account balance decreased, recipient credit shown in their transactions (queried via `read_query`).
- Verify backend: `read_query` on `transfers`, `transactions` (DEB/CRE pair), and check `edge_function_logs` for `send-transaction-email` to confirm debit/credit emails were dispatched.
- Verify receipt: open the generated PDF receipt from Transfer History.

If anything fails, file a follow-up fix rather than patching mid-test.

⚠️ Because this is a live destructive action on the user's own account, I will confirm the recipient and amount with the user before executing.

## 4. Test "International Transfer"

Same approach as #3, against Transfers → International Transfer:

- Fill a minimal valid international wire (e.g. $1.00 to a test beneficiary, country = newly added United States, currency USD).
- Submit, complete any required security-code prompt, and confirm the progress modal reaches success.
- Verify UI: confirmation page renders, entry appears in Transfer History as pending, source account debited immediately.
- Verify backend via `read_query`: row in `foreign_remittances` (status `pending`), matching `transactions` debit, account balance change.
- Verify `edge_function_logs` for `send-transfer-notification` to confirm the "international_transfer_submitted" email fired.
- Verify the PDF receipt opens and shows Destination country = United States and Transfer Currency = USD.

Admin-approval email path is already covered by existing memory; I will not log in as admin to approve unless the user asks.

⚠️ Same caveat as #3 — I will confirm beneficiary details and amount before submitting.

## Files

| File | Change |
|------|--------|
| `src/lib/countries.ts` | Add `"United States"` to `ALLOWED_COUNTRIES` |
| `src/pages/user/Profile.tsx` | Avatar `w-24 h-24` → `w-48 h-48`, fallback `text-lg` → `text-3xl` |
| (no code) | Browser + DB/log verification for items 3 and 4 |
