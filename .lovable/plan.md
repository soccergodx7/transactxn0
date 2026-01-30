
# Fix International Transfer Security Code UUID Error

## Problem Analysis

The error `"invalid input syntax for type uuid: """` occurs because when `processTransfer()` is called after security code verification, the `formData` state values are empty strings instead of the user's input.

### Root Cause: Stale Closure in `useCallback`

The issue is in the `handleProgressComplete` callback (lines 403-417):

```javascript
const handleProgressComplete = useCallback(async () => {
  if (hasProcessed) {
    return;
  }
  setHasProcessed(true);
  
  await processTransfer();  // <-- Uses stale formData!
  
  setTransferStep('confirmation');
}, [hasProcessed]);  // <-- Missing dependency: processTransfer or formData
```

**What happens:**
1. On initial render, `handleProgressComplete` is created with `formData` empty
2. User fills in the form
3. User goes through review and security code verification
4. `handleProgressComplete` is passed to `TransferProgressModal`
5. When called, it still references the OLD `processTransfer` function that has the INITIAL empty `formData`

The dependency array only includes `hasProcessed`, but the callback internally uses `processTransfer` which depends on `formData`. Since `hasProcessed` starts as `false` and stays `false` until the callback runs, the callback is never recreated with the updated `formData`.

---

## Solution

Use a **ref** to store the form data, ensuring `processTransfer` always accesses the current values regardless of when it's called. This is a common React pattern for handling asynchronous callbacks that need access to current state.

### Changes to `InternationalTransfer.tsx`

**1. Add a ref to track current form data:**
```typescript
import { useState, useEffect, useCallback, useRef } from "react";

// After state declarations:
const formDataRef = useRef(formData);

// Keep ref in sync with state:
useEffect(() => {
  formDataRef.current = formData;
}, [formData]);
```

**2. Update `processTransfer` to use the ref:**
Replace all `formData.X` references inside `processTransfer` with `formDataRef.current.X`:

```typescript
const processTransfer = async () => {
  setLoading(true);
  
  try {
    const currentFormData = formDataRef.current;  // Get current form data from ref
    const amount = parseFloat(currentFormData.amount);
    
    // Use currentFormData throughout
    const { data: limitCheck, error: limitError } = await (supabase as any).rpc('check_transfer_limit', {
      p_account_id: currentFormData.fromAccount,
      p_amount: amount
    });
    // ... rest of function uses currentFormData
  }
}
```

---

## Alternative Solution (Simpler)

Instead of using a ref, we could also fix this by including the necessary dependencies in `handleProgressComplete`. However, this has a downside: it would recreate the callback on every form change, potentially causing unnecessary re-renders of the `TransferProgressModal`.

The ref approach is cleaner because:
- No dependency array issues
- The callback remains stable
- Always accesses current state values

---

## Files to Modify

1. **`src/components/transfers/InternationalTransfer.tsx`**
   - Import `useRef`
   - Add `formDataRef` ref
   - Add effect to sync ref with state
   - Update `processTransfer` to use `formDataRef.current`

---

## Technical Details

### Why This Happens

React's `useCallback` creates a memoized function that "remembers" the variables it closes over at creation time. When the dependency array doesn't include all referenced values, the callback uses stale values.

In this case:
- `handleProgressComplete` → depends on `processTransfer`
- `processTransfer` → closes over `formData`
- But `formData` isn't in `handleProgressComplete`'s dependency array
- Result: When callback runs, it uses initial empty `formData`

### Why Ref Works

Refs are mutable containers whose `.current` value always reflects the latest assignment. By storing `formData` in a ref and reading from `formDataRef.current` inside the callback, we bypass the closure staleness problem because we're reading from a mutable reference rather than a closed-over constant.

---

## Testing Checklist

After implementing the fix:

1. Enable security code for transfers in user security settings
2. Navigate to International Transfer
3. Fill out all required fields
4. Submit and click "Confirm Transfer" in review modal
5. Enter valid security code
6. Verify transfer processes successfully without UUID errors
7. Verify confirmation page shows correct transfer details
8. Test without security code enabled to ensure that flow still works
