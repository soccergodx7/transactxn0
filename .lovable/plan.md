
# Restructure International Transfer PDF Receipt

## Overview

This plan restructures the international transfer PDF receipt to have three distinct, well-organized sections matching professional banking standards. The current receipt mixes sender and recipient information together - we will separate them into clear sections.

---

## Current Issues Identified

1. **Bank Name Missing** - The recipient's bank name (`bankName`) is present in the data interface but may not be rendering correctly
2. **Description vs Reference** - Currently labeled "Description" but should be "Reference" showing the transfer reference/purpose
3. **Single "Account Information" Section** - All sender/recipient info is mixed together
4. **Missing Sender Name** - Only shows "From Account" but not the sender's full name

---

## New Receipt Structure

### Section 1: Sender Details
| Field | Source |
|-------|--------|
| Account Holder | User's full name from profiles table |
| Account Number | From account number |
| Account Type | From account type (e.g., "Premium Checking") |

### Section 2: Receiver Details  
| Field | Source |
|-------|--------|
| Recipient Name | `recipientName` |
| Account Number | `recipientAccount` |
| Bank Name | `bankName` |
| Bank Address | `bankAddress` |
| Correspondent Bank | `correspondentBank` (if provided) |
| SWIFT/BIC Code | `swiftCode` |
| IBAN | `iban` (if provided) |
| Recipient Address | `recipientAddress` (if provided) |
| Country | `recipientCountry` |

### Section 3: Transfer Information
| Field | Source |
|-------|--------|
| Transfer Type | "International Wire Transfer" |
| Amount | Formatted amount with currency |
| Status | Current status |
| Processing Time | Based on priority |
| Priority | Transfer priority level |
| Date & Time | Transaction timestamp |
| Transaction Reference | System reference number |
| Reference | `description` field (renamed from "Description") |

---

## Implementation Details

### File 1: `src/lib/transferReceiptGenerator.ts`

**Changes to `TransferReceiptData` interface:**
- Add `senderName?: string` for the account holder's name
- Add `senderAccountNumber?: string` for separate account number field
- Add `senderAccountType?: string` for account type display

**Changes to `generateTransferReceipt` function:**

For international transfers, replace the single "Account Information" section with three separate sections:

```text
1. Render "Sender Details" section header
   - Account Holder: senderName
   - Account Number: senderAccountNumber  
   - Account Type: senderAccountType

2. Render "Receiver Details" section header
   - Recipient Name
   - Account Number (recipientAccount)
   - Bank Name (bankName)
   - Bank Address (if provided)
   - Correspondent Bank (if provided)
   - SWIFT/BIC Code
   - IBAN (if provided)
   - Recipient Address (if provided)
   - Country

3. Modify "Transfer Details" section
   - Keep: Transfer Type, Amount, Status, Processing Time, Date & Time, Transaction Reference
   - Add: Priority
   - Change "Description" to "Reference"
```

### File 2: `src/components/transfers/InternationalTransfer.tsx`

**Changes to `setTransferResult` call:**
- Add `senderName` (fetch from user profile or use full name)
- Add `senderAccountNumber` (from account lookup)
- Add `senderAccountType` (from account lookup)

We need to fetch the user's profile to get their full name. The component already has access to the account data, so we can extract the account number and type separately.

### File 3: `src/components/transfers/TransferConfirmation.tsx`

**Changes to `TransferConfirmationProps` interface:**
- Add `senderName?: string`
- Add `senderAccountNumber?: string`  
- Add `senderAccountType?: string`

**Changes to `handleDownloadReceipt`:**
- Pass the new sender fields to `generateTransferReceipt`

---

## Technical Implementation

### Step 1: Update Interface (`transferReceiptGenerator.ts`)

```typescript
interface TransferReceiptData {
  // Existing fields...
  
  // New sender details
  senderName?: string;
  senderAccountNumber?: string;
  senderAccountType?: string;
}
```

### Step 2: Restructure PDF Generation (International Only)

For international transfers specifically, the receipt will render:

1. **Sender Details Section** - New section with sender's name and account info
2. **Receiver Details Section** - Renamed from "Account Information" with all recipient data
3. **Transfer Information Section** - Renamed "Transfer Details" with transaction specifics

The existing logic for internal and external transfers will remain unchanged to avoid breaking those flows.

### Step 3: Update Frontend Components

**InternationalTransfer.tsx:**
- Fetch user profile to get `full_name`
- Pass separate sender fields in `setTransferResult`:
  - `senderName`: user's full name
  - `senderAccountNumber`: from account's account_number
  - `senderAccountType`: from account's account_type

**TransferConfirmation.tsx:**
- Update interface to accept new sender fields
- Pass fields to receipt generator

---

## Visual Layout (Approximate)

```text
┌──────────────────────────────────────┐
│  [LOGO]  BANK NAME                   │
│          International Wire Receipt  │
├──────────────────────────────────────┤
│  ✓ Transfer Submitted Successfully   │
│    Reference: TXN-ABC123             │
├──────────────────────────────────────┤
│  SENDER DETAILS                      │
│  ─────────────────                   │
│  Account Holder    John Smith        │
│  Account Number    ****1234          │
│  Account Type      Premium Checking  │
├──────────────────────────────────────┤
│  RECEIVER DETAILS                    │
│  ─────────────────                   │
│  Recipient Name    Jane Doe          │
│  Account Number    DE89370400440...  │
│  Bank Name         Deutsche Bank     │
│  Bank Address      Frankfurt, DE     │
│  SWIFT/BIC Code    DEUTDEFF         │
│  IBAN              DE89370400440...  │
│  Country           Germany           │
├──────────────────────────────────────┤
│  TRANSFER INFORMATION                │
│  ─────────────────                   │
│  Transfer Type     Intl Wire Transfer│
│  Amount            $5,000.00         │
│  Status            Submitted         │
│  Priority          Normal            │
│  Processing Time   2-5 business days │
│  Date & Time       Jan 30, 2026      │
│  Transaction Ref   TXN-ABC123        │
│  Reference         Invoice Payment   │
├──────────────────────────────────────┤
│  ⚠ Important Notice...              │
└──────────────────────────────────────┘
```

---

## Files to Modify

1. **`src/lib/transferReceiptGenerator.ts`**
   - Extend `TransferReceiptData` interface with sender fields
   - Restructure international transfer receipt into 3 sections
   - Rename "Description" to "Reference"
   - Ensure Bank Name is displayed in Receiver Details

2. **`src/components/transfers/InternationalTransfer.tsx`**
   - Fetch user profile for sender name
   - Pass sender details to `setTransferResult`

3. **`src/components/transfers/TransferConfirmation.tsx`**
   - Update interface to accept sender details
   - Pass sender fields to receipt generator

---

## Backward Compatibility

- Internal and External transfer receipts will continue to use the existing layout
- The new 3-section layout only applies to international transfers
- All fields are optional to prevent breaking existing functionality
