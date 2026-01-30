

# Fix Plan: Transfer Animation Recycling Issue

## Problem Summary
The transfer animation for domestic transfers (and potentially international) recycles/loops before displaying the confirmation page. The animation restarts from the beginning instead of completing and transitioning to the confirmation screen.

---

## Root Cause

The `TransferProgressModal` component has a `useEffect` that controls the animation timing with these dependencies:

```javascript
useEffect(() => {
  // Animation logic with setTimeout calls
}, [open, onComplete, steps, totalSteps, transferType, transferCodes, isCancelled]);
```

**The Problem**: The `onComplete` callback is passed as an inline function reference from parent components. Since React creates a new function reference on every render, any state change in the parent (like `setLoading(true)`) causes:

1. Parent component re-renders
2. New `onComplete` function reference is created
3. `useEffect` in `TransferProgressModal` sees a changed dependency
4. All existing timeouts are cleared (cleanup function runs)
5. Animation restarts from step 0

This creates an infinite loop where the animation keeps restarting before it can complete.

---

## Technical Solution

### 1. Memoize the `onComplete` Callbacks

Wrap the `handleProgressComplete` function in `useCallback` in both transfer form components to ensure a stable function reference.

**File: `src/components/transfers/ExternalTransferForm.tsx`**

```typescript
import { useState, useEffect, useCallback } from "react";

// Memoize to prevent animation restart on re-render
const handleProgressComplete = useCallback(async () => {
  if (hasProcessed) return;
  setHasProcessed(true);
  await processTransfer();
}, [hasProcessed]);
```

**File: `src/components/transfers/InternationalTransfer.tsx`**

```typescript
import { useState, useEffect, useCallback } from "react";

// Memoize to prevent animation restart on re-render
const handleProgressComplete = useCallback(async () => {
  if (hasProcessed) {
    console.log('Transfer already processed, skipping duplicate call');
    return;
  }
  setHasProcessed(true);
  await processTransfer();
  setTransferStep('confirmation');
}, [hasProcessed]);
```

### 2. Remove `onComplete` from useEffect Dependencies

Modify `TransferProgressModal.tsx` to use a ref for the `onComplete` callback instead of including it in the dependency array, preventing unnecessary effect re-runs.

**File: `src/components/transfers/TransferProgressModal.tsx`**

```typescript
import { useEffect, useState, useRef } from "react";

export const TransferProgressModal = ({ 
  open, 
  onComplete,
  onCancel,
  transferType, 
  transferData,
  userId
}: TransferProgressModalProps) => {
  // Use ref to store the latest onComplete without triggering re-renders
  const onCompleteRef = useRef(onComplete);
  
  // Keep ref updated with latest callback
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // ... rest of state declarations ...

  const continueTransferProgress = () => {
    // ... existing logic ...
    
    // Use ref instead of direct callback
    setTimeout(() => {
      onCompleteRef.current();
    }, 1500);
  };

  useEffect(() => {
    // ... existing animation logic ...
    
    // Replace all onComplete() calls with onCompleteRef.current()
    
    // IMPORTANT: Remove onComplete from dependency array
  }, [open, steps, totalSteps, transferType, transferCodes, isCancelled]);
  
  // ...
};
```

### 3. Add Animation Completion Flag

Add an additional guard in the modal to prevent the animation from restarting after it has completed:

```typescript
const [hasAnimationCompleted, setHasAnimationCompleted] = useState(false);

useEffect(() => {
  if (!open) {
    // Reset state including animation completion flag
    setHasAnimationCompleted(false);
    // ... other resets
    return;
  }

  // Don't restart if already completed
  if (hasAnimationCompleted) return;
  
  // ... animation logic ...
  
  if (index === totalSteps - 1) {
    setIsComplete(true);
    setHasAnimationCompleted(true); // Mark as complete to prevent restart
    // ...
  }
}, [open, steps, totalSteps, transferType, transferCodes, isCancelled, hasAnimationCompleted]);
```

---

## Files to Modify

1. **`src/components/transfers/TransferProgressModal.tsx`**
   - Use `useRef` for `onComplete` callback
   - Remove `onComplete` from `useEffect` dependencies
   - Add `hasAnimationCompleted` state guard

2. **`src/components/transfers/ExternalTransferForm.tsx`**
   - Import `useCallback` from React
   - Wrap `handleProgressComplete` in `useCallback`

3. **`src/components/transfers/InternationalTransfer.tsx`**
   - Import `useCallback` from React
   - Wrap `handleProgressComplete` in `useCallback`

---

## Verification Steps

After implementation:

1. **Test Domestic Transfer (Other Banks)**:
   - Fill out the external transfer form
   - Confirm the review modal
   - Watch the progress animation
   - Verify it completes all 4 steps without restarting
   - Confirm the confirmation page displays with receipt download option

2. **Test International Transfer**:
   - Fill out the international transfer form
   - Complete any security code prompts
   - Watch the progress animation
   - Verify it completes without recycling
   - Confirm the confirmation page displays correctly

3. **Edge Cases**:
   - Test with security code enabled for transfers
   - Test cancellation during animation
   - Test multiple transfers in succession

