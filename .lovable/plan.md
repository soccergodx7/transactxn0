

# Fix Plan: Same Bank Transfer Account Lookup

## Problem Summary
When a user attempts to do a Same Bank Transfer and enters a recipient's account number, the form shows "Account not found" even though the account exists. The Account Holder Name field is not auto-populated because the lookup query returns no results.

## Root Cause

The `accounts` table has Row-Level Security (RLS) policies that restrict users to only viewing their **own** accounts:

```sql
-- Current RLS policy
Policy: Users can view own accounts
Command: SELECT
Using Expression: (auth.uid() = user_id)
```

When the user `grabm0n3yz@gmail.com` attempts to look up account `CHK-000588232404` (owned by `icheckmymails@proton.me`), the query in `IntraBankTransferForm.tsx` returns no results because RLS blocks access to other users' accounts.

**Current code (lines 89-94):**
```javascript
const { data, error } = await supabase
  .from("accounts")
  .select("id, user_id, currency")
  .eq("account_number", formData.recipientAccountNumber)
  .eq("status", "active")
  .maybeSingle();
```

This query fails silently due to RLS, returning `null` for `data`.

## Technical Solution

### Step 1: Create a Database Function for Recipient Lookup

Create a `SECURITY DEFINER` function that allows authenticated users to look up **limited** recipient account information without exposing sensitive data like balances:

```sql
CREATE OR REPLACE FUNCTION lookup_intrabank_recipient(
  p_account_number TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_account_id UUID;
  v_user_id UUID;
  v_currency TEXT;
  v_full_name TEXT;
  v_caller_id UUID;
BEGIN
  -- Get the calling user's ID
  v_caller_id := auth.uid();
  
  IF v_caller_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;
  
  -- Look up the account
  SELECT id, user_id, currency
  INTO v_account_id, v_user_id, v_currency
  FROM accounts
  WHERE account_number = p_account_number
    AND status = 'active'
    AND hidden = false;
  
  IF v_account_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Account not found');
  END IF;
  
  -- Check if it's the caller's own account
  IF v_user_id = v_caller_id THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'Cannot transfer to your own account. Use "Between My Accounts" instead.'
    );
  END IF;
  
  -- Get the account holder's name
  SELECT full_name INTO v_full_name
  FROM profiles
  WHERE id = v_user_id;
  
  IF v_full_name IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Account holder not found');
  END IF;
  
  -- Return limited information (no balance, just what's needed)
  RETURN jsonb_build_object(
    'success', true,
    'account_id', v_account_id,
    'full_name', v_full_name,
    'currency', v_currency
  );
END;
$$;
```

This function:
- Uses `SECURITY DEFINER` to bypass RLS
- Only returns the account ID, holder name, and currency (no balance exposure)
- Validates the caller is authenticated
- Prevents transfers to the user's own account
- Excludes hidden accounts

### Step 2: Update the Frontend Component

Modify `IntraBankTransferForm.tsx` to use the new RPC function instead of a direct table query:

**File: `src/components/transfers/IntraBankTransferForm.tsx`**

Replace the `validateRecipientAccount` function (lines 76-136):

```typescript
// Validate recipient account when account number changes
useEffect(() => {
  const validateRecipientAccount = async () => {
    if (!formData.recipientAccountNumber || formData.recipientAccountNumber.length < 5) {
      setRecipientName(null);
      setRecipientAccountId(null);
      setRecipientCurrency(null);
      setRecipientError(null);
      return;
    }
    
    setValidatingRecipient(true);
    setRecipientError(null);
    
    try {
      // Use the secure RPC function to look up recipient
      const { data, error } = await supabase.rpc('lookup_intrabank_recipient', {
        p_account_number: formData.recipientAccountNumber
      });
      
      if (error) throw error;
      
      if (!data.success) {
        setRecipientName(null);
        setRecipientAccountId(null);
        setRecipientCurrency(null);
        setRecipientError(data.error);
        return;
      }
      
      setRecipientName(data.full_name);
      setRecipientAccountId(data.account_id);
      setRecipientCurrency(data.currency || "USD");
      setRecipientError(null);
    } catch (error) {
      console.error("Error validating recipient:", error);
      setRecipientName(null);
      setRecipientAccountId(null);
      setRecipientCurrency(null);
      setRecipientError("Error validating account");
    } finally {
      setValidatingRecipient(false);
    }
  };
  
  const debounceTimer = setTimeout(validateRecipientAccount, 500);
  return () => clearTimeout(debounceTimer);
}, [formData.recipientAccountNumber]);
```

## Security Considerations

The `lookup_intrabank_recipient` function is designed with security in mind:

| Exposed Data | Hidden Data |
|--------------|-------------|
| Account ID (needed for transfer) | Balance |
| Account holder name | Email |
| Currency | Phone |
| | Address |
| | Transaction history |

Only the minimum required information is returned to complete a transfer.

## Files to Modify

1. **Database Migration** - Create `lookup_intrabank_recipient` function
2. **`src/components/transfers/IntraBankTransferForm.tsx`** - Update to use RPC instead of direct query

## Verification Steps

After implementation:

1. Log in as `grabm0n3yz@gmail.com`
2. Navigate to Transfers > Same Bank Transfer
3. Enter recipient account number `CHK-000588232404`
4. Verify the Account Holder Name auto-populates with "Jimmy Jones"
5. Complete the transfer form and submit
6. Confirm the transfer processes successfully

