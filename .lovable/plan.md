# International Wire Receipts by Email

Three changes so account holders receive the PDF wire receipt by email, and admins can set a value/settlement date at approval time.

## 1. Receipt attached to the submission email

When a user submits an international transfer, the same PDF receipt shown on the confirmation page is generated in the browser and attached to the confirmation email already being sent to the account holder. Status on that copy stays "Pending Approval / Submitted", exactly as the on-screen receipt.

## 2. Receipt attached to the approval email

When an admin approves an international wire, a fresh receipt is generated with status "Approved", including the value/settlement date, and attached to the approval email sent to the account holder.

## 3. Value Date dialog on approval

Clicking "Approve Transfer" on an international remittance (both the quick-approve button in the list and the button inside the details dialog) opens a small confirmation dialog with:
- A date field: "Value Date / Settlement Date" (defaults to today)
- Optional admin notes carried over
- Confirm / Cancel

The chosen date is saved with the transfer and printed on the emailed receipt after the "Processing time" row as "Value Date / Settlement Date". Rejection flow is unchanged. This field appears only on the approved receipt (generated when the admin approves), not on the submission receipt.

## Technical notes

- **Receipt generator** (`src/lib/transferReceiptGenerator.ts`): add an output mode so the same document can either download (`doc.save`) or return a base64 string plus filename, avoiding any duplicate layout code. Add optional `valueDate` to `TransferReceiptData`, rendered in the transfer details section for international transfers only.
- **Email transport**: extend `supabase/functions/send-transfer-notification/index.ts` to accept an optional `attachments: [{ filename, content_base64 }]` payload and pass it through to both denomailer (`attachments` with `encoding: 'base64'`) and Resend (`attachments` with `content`). No new edge function.
- **User side** (`src/components/transfers/InternationalTransfer.tsx`): after the remittance row is created, build the PDF base64 with the existing website settings and include it in the existing `send-transfer-notification` invoke for `notification_type: 'submitted'`. Failures to attach must not block the transfer.
- **Admin side** (`src/components/admin/AdminForeignRemittances.tsx`): new value-date dialog gating approval; after `approve_foreign_remittance` succeeds, generate the approved receipt (using remittance + sender profile/account data already loaded, plus website settings via `useWebsiteSettings`) and attach it to the existing approval notification invoke.
- **Database**: add a nullable `value_date date` column to `foreign_remittances` and set it during approval so the date is persisted and reprintable.
