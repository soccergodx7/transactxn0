

# Implementation Plan: International Transfer Enhancements and User Greeting Fix

## Overview

This plan addresses four requirements:
1. Add Recipient Country and Transfer Currency dropdowns to the international wire transfer form
2. Fix the "From Account" showing as "N/A" on the PDF receipt
3. Fix the user greeting to show Title + Last Name (or First Name if no title)
4. Add Transfer Charges feature with automatic debiting on approval

---

## Issue 1: Add Recipient Country and Transfer Currency to International Transfer Form

### Current State
- The form has a hardcoded `recipientCountry: 'International'` in the `processTransfer` function
- Currency is hardcoded as `'USD'` when creating the transfer
- The `foreign_remittances` table already has `recipient_country` and `currency` columns

### Solution

**File: `src/components/transfers/InternationalTransfer.tsx`**

1. Add new form fields to `formData` state:
   - `recipientCountry: ""` 
   - `transferCurrency: ""` (defaults to selected account's currency)

2. Create a countries list constant (excluding US-sanctioned countries):
   ```typescript
   const ALLOWED_COUNTRIES = [
     "Afghanistan", "Albania", "Algeria", // ... full list
     // EXCLUDING: North Korea, Iran, Syria, Cuba, Russia, Belarus, Venezuela, Myanmar
   ].sort();
   ```

3. Add two new form controls:
   - **Recipient Country**: A searchable dropdown with all allowed countries
   - **Transfer Currency**: A dropdown defaulting to the source account's currency (USD, EUR, GBP)

4. Update `validateForm()` to require `recipientCountry` and `transferCurrency`

5. Update `processTransfer()` to pass the selected values instead of hardcoded ones:
   ```typescript
   p_recipient_country: currentFormData.recipientCountry,
   p_currency: currentFormData.transferCurrency,
   ```

6. Update `setTransferResult()` to include:
   ```typescript
   recipientCountry: currentFormData.recipientCountry,
   currency: currentFormData.transferCurrency,
   ```

**File: `src/lib/transferReceiptGenerator.ts`**

The receipt already renders `data.recipientCountry` in the "Destination country" section - no changes needed once the correct value is passed.

---

## Issue 2: Fix "From Account" Showing N/A on PDF Receipt

### Root Cause
Looking at the code flow in `transferReceiptGenerator.ts`:

```typescript
// Lines 314-317
const fromAccountDisplay = data.senderAccountType && data.senderAccountNumber
  ? `${data.senderAccountType} (${data.senderAccountNumber})`
  : data.fromAccount;
```

The issue is that `data.fromAccount` is being set to `'N/A'` when the account lookup fails in `InternationalTransfer.tsx`:

```typescript
// Line 330-332
const fromAccountDisplay = fromAccount 
  ? `${capitalizeAccountType(fromAccount.account_type)} - ${fromAccount.account_number}`
  : 'N/A';
```

But for the receipt, we're using `senderAccountNumber` and `senderAccountType` which are set separately:
```typescript
senderAccountNumber: fromAccount?.account_number || '',
senderAccountType: fromAccount ? capitalizeAccountType(fromAccount.account_type) : '',
```

So if `fromAccount` is undefined, both sender fields will be empty strings, and the receipt falls back to `data.fromAccount` which is `'N/A'`.

### Solution

**File: `src/components/transfers/InternationalTransfer.tsx`**

The issue is a timing problem - `fromAccount` lookup happens AFTER accounts have been loaded. We need to ensure the account is found. Looking at the code:

```typescript
const fromAccount = accounts.find(acc => acc.id === currentFormData.fromAccount);
```

This should work if `currentFormData.fromAccount` contains a valid account ID and `accounts` is populated. The issue might be that `accounts` state hasn't loaded or `currentFormData.fromAccount` is not matching.

**Fix:**
1. Add validation at the start of `processTransfer()` to ensure the account is found:
   ```typescript
   const fromAccount = accounts.find(acc => acc.id === currentFormData.fromAccount);
   if (!fromAccount) {
     throw new Error('Source account not found');
   }
   ```

2. Since we're already fetching accounts in `useEffect` on mount, and the user must select an account from a dropdown, the account should always be found. However, to be safe, we should pass the account data directly instead of relying on lookup:
   ```typescript
   senderAccountNumber: fromAccount.account_number,
   senderAccountType: capitalizeAccountType(fromAccount.account_type),
   fromAccount: `${capitalizeAccountType(fromAccount.account_type)} - ${fromAccount.account_number}`,
   ```

---

## Issue 3: Fix User Greeting Display

### Current State
```typescript
// Dashboard.tsx line 810
Welcome back, {profile?.full_name?.split(' ')[0] || 'User'}!
```

This shows just the first name. The requirement is:
- Show **Title + Last Name** if title is available
- Show **First Name only** if no title

### Problem
The `profiles` table does NOT have a `title` column. However, `account_applications` has `title`, `first_name`, and `last_name` columns.

### Solution Options

**Option A: Add title column to profiles table** (Recommended)
- Add `title` column to `profiles` table
- Update the account approval process to copy `title` from application to profile
- Update the greeting logic

**Option B: Parse full_name intelligently**
- Check if `full_name` starts with a known title (Mr., Mrs., Ms., Dr., etc.)
- If yes, extract and use "Title + Last Name"
- If no, use first name only

### Implementation (Option A - Recommended)

**Database Migration:**
```sql
-- Add title column to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS title TEXT;
```

**Update `approve-account-application` edge function:**
When creating the profile, include the title:
```typescript
// When creating profile, include title
await supabaseAdmin.from('profiles').insert({
  id: user_id,
  email: application.email,
  full_name: `${application.first_name} ${application.last_name}`,
  title: application.title, // Add this
  // ... other fields
});
```

**File: `src/pages/Dashboard.tsx`**

Update the greeting (around line 810):
```typescript
const getUserGreeting = () => {
  if (!profile) return 'User';
  
  // If title exists, use "Title Lastname"
  if (profile.title && profile.full_name) {
    const nameParts = profile.full_name.trim().split(' ');
    const lastName = nameParts[nameParts.length - 1];
    return `${profile.title} ${lastName}`;
  }
  
  // Otherwise, use first name only
  return profile.full_name?.split(' ')[0] || 'User';
};

// In JSX:
Welcome back, {getUserGreeting()}!
```

---

## Issue 4: Transfer Charges Feature

### Requirements
- Add a "Transfer Charges" button to Admin Accounts tab
- Dialog with two inputs: "Domestic Charges" (default: 25) and "Intl Wire Charges" (default: 50)
- Store these values in a database table
- When admin approves a transfer, automatically debit the user's account with the appropriate charge

### Implementation

**1. Database Schema**

Create a new table for transfer charges configuration:
```sql
CREATE TABLE public.transfer_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domestic_charge NUMERIC NOT NULL DEFAULT 25.00,
  international_charge NUMERIC NOT NULL DEFAULT 50.00,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Insert default row
INSERT INTO transfer_charges (domestic_charge, international_charge)
VALUES (25.00, 50.00);

-- RLS policies
ALTER TABLE transfer_charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage transfer charges" ON transfer_charges
  FOR ALL USING (has_role(auth.uid(), 'admin'));
  
CREATE POLICY "Anyone can read transfer charges" ON transfer_charges
  FOR SELECT USING (true);
```

**2. Update Admin Accounts Tab**

**File: `src/components/admin/users/AdminAccountsTab.tsx`**

Add state and dialog for transfer charges:
```typescript
const [transferChargesDialogOpen, setTransferChargesDialogOpen] = useState(false);
const [domesticCharge, setDomesticCharge] = useState("25");
const [internationalCharge, setInternationalCharge] = useState("50");
```

Add button in the UI:
```tsx
<Button onClick={() => setTransferChargesDialogOpen(true)}>
  <DollarSign className="h-4 w-4 mr-2" />
  Transfer Charges
</Button>
```

Add dialog component:
```tsx
<Dialog open={transferChargesDialogOpen} onOpenChange={setTransferChargesDialogOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Transfer Charges Configuration</DialogTitle>
      <DialogDescription>
        Set the charges for domestic and international transfers.
      </DialogDescription>
    </DialogHeader>
    <div className="space-y-4">
      <div>
        <Label>Domestic Charges (Other Banks)</Label>
        <Input 
          type="number" 
          value={domesticCharge} 
          onChange={(e) => setDomesticCharge(e.target.value)}
          placeholder="25"
        />
      </div>
      <div>
        <Label>International Wire Charges</Label>
        <Input 
          type="number" 
          value={internationalCharge} 
          onChange={(e) => setInternationalCharge(e.target.value)}
          placeholder="50"
        />
      </div>
    </div>
    <DialogFooter>
      <Button onClick={handleSaveTransferCharges}>Save Charges</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

**3. Update Approval Functions**

**File: `approve_external_transfer` SQL function:**

Modify to debit transfer charges after approval:
```sql
-- After approving the transfer, debit the transfer charge
IF p_approve THEN
  -- Get domestic charge amount
  SELECT domestic_charge INTO v_charge_amount
  FROM transfer_charges
  LIMIT 1;
  
  -- Get account currency
  SELECT currency INTO v_account_currency
  FROM accounts
  WHERE id = v_transaction.account_id;
  
  -- Debit the transfer charge
  UPDATE accounts
  SET balance = balance - COALESCE(v_charge_amount, 25),
      updated_at = now()
  WHERE id = v_transaction.account_id
  RETURNING balance INTO v_new_balance;
  
  -- Create charge transaction record
  INSERT INTO transactions (
    account_id,
    transaction_type,
    amount,
    balance_after,
    description,
    status,
    reference_number
  ) VALUES (
    v_transaction.account_id,
    'fee',
    -COALESCE(v_charge_amount, 25),
    v_new_balance,
    'Domestic transfer fee for ' || v_transaction.reference_number,
    'completed',
    'FEE-' || v_transaction.reference_number
  );
  
  -- ... rest of approval logic
END IF;
```

**File: `approve_foreign_remittance` SQL function:**

Similar modification for international transfers:
```sql
IF approve THEN
  -- Get international charge amount
  SELECT international_charge INTO v_charge_amount
  FROM transfer_charges
  LIMIT 1;
  
  -- Debit the transfer charge
  UPDATE accounts
  SET balance = balance - COALESCE(v_charge_amount, 50),
      updated_at = now()
  WHERE id = v_remittance.account_id
  RETURNING balance INTO v_new_balance;
  
  -- Create charge transaction record
  INSERT INTO transactions (
    account_id,
    transaction_type,
    amount,
    balance_after,
    description,
    status,
    reference_number
  ) VALUES (
    v_remittance.account_id,
    'fee',
    -COALESCE(v_charge_amount, 50),
    v_new_balance,
    'International wire transfer fee for ' || v_remittance.reference_number,
    'completed',
    'FEE-' || v_remittance.reference_number
  );
  
  -- ... rest of approval logic
END IF;
```

---

## Files to Modify

### Frontend Files

1. **`src/components/transfers/InternationalTransfer.tsx`**
   - Add `recipientCountry` and `transferCurrency` to form state
   - Add country list constant (excluding sanctioned countries)
   - Add two new Select dropdowns for country and currency
   - Update validation and submission logic
   - Fix account lookup for receipt data

2. **`src/lib/transferReceiptGenerator.ts`**
   - No changes needed (already renders recipientCountry and currency)

3. **`src/pages/Dashboard.tsx`**
   - Update greeting logic to use Title + Last Name or First Name

4. **`src/components/admin/users/AdminAccountsTab.tsx`**
   - Add Transfer Charges button and dialog
   - Add state management for charges
   - Add save/fetch functions for charges

### Database Changes

1. **Add `title` column to `profiles` table**
2. **Create `transfer_charges` table** with defaults
3. **Update `approve_external_transfer` function** to debit domestic charges
4. **Update `approve_foreign_remittance` function** to debit international charges

### Edge Functions

1. **`approve-account-application/index.ts`**
   - Include `title` when creating user profile

---

## US Sanctioned Countries to Exclude

The following countries will be excluded from the recipient country dropdown:
- North Korea (DPRK)
- Iran
- Syria
- Cuba
- Russia
- Belarus
- Venezuela (partial sanctions)
- Myanmar/Burma
- Sudan
- South Sudan
- Zimbabwe

---

## Technical Flow for Transfer Charges

```text
1. User submits transfer (domestic or international)
   └── Amount debited from account immediately

2. Admin reviews and approves transfer
   └── System checks transfer_charges table
   └── Debits charge amount from same account
   └── Creates 'fee' transaction record for audit

3. If admin rejects transfer
   └── Original amount reversed
   └── NO charge applied
```

---

## Testing Checklist

After implementation:

1. **Country & Currency Selection:**
   - Verify all non-sanctioned countries appear in dropdown
   - Verify currency defaults to source account currency
   - Confirm values appear on PDF receipt

2. **From Account on Receipt:**
   - Submit international transfer
   - Download PDF receipt
   - Verify sender account number is shown correctly (not N/A)

3. **User Greeting:**
   - Create user with title (Mr., Mrs., etc.)
   - Login and verify greeting shows "Title Lastname"
   - Create user without title
   - Login and verify greeting shows "FirstName"

4. **Transfer Charges:**
   - Set domestic charge to $30, international to $75
   - Submit and approve a domestic transfer
   - Verify $30 fee transaction created
   - Submit and approve an international transfer
   - Verify $75 fee transaction created
   - Reject a transfer and verify NO fee charged

