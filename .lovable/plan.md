
## What’s actually causing the “Processing Internal Transfer” dialog to get stuck

The progress dialog is driven by `TransferProgressModal.tsx`. For internal/external transfers, it schedules a “completion” timeout that calls the parent `onComplete()`.

However, **right before scheduling the completion callback, the modal sets `hasAnimationCompleted` state to `true`.** Because `hasAnimationCompleted` is included in the `useEffect` dependency array, that state change triggers the effect to re-run, which triggers the **cleanup function to run first**, which **clears all timeouts (including the completion timeout)**.

Result:
- The progress UI can reach 100% and show “Redirecting…”
- But `onComplete()` never fires
- So the parent never runs `processTransfer()`
- So **no transactions are posted**
- And the modal **stays stuck** (because `transferStep` never changes away from `"progress"`)

This explains both symptoms you’re seeing.

---

## Implementation Plan (Frontend)

### 1) Fix `TransferProgressModal` so it can’t cancel its own completion callback
**File:** `src/components/transfers/TransferProgressModal.tsx`

**Goal:** Ensure the completion callback always fires for internal/external transfers.

**Approach (recommended):**
- Replace the `hasAnimationCompleted` *state* with a `useRef` guard (ex: `hasAnimationCompletedRef.current`).
- Keep all timeout IDs in a `useRef` array/map so cleanup only happens when:
  - modal closes (`open` becomes false), or
  - component unmounts
- Do not include “completion guard state” in effect dependencies in a way that causes the effect to re-run and clear timeouts before the completion callback executes.

**Concrete changes:**
- Introduce:
  - `const timeoutsRef = useRef<number[]>([])` (or `ReturnType<typeof setTimeout>[]`)
  - `const hasAnimationCompletedRef = useRef(false)`
- Add helper:
  - `clearAllTimeouts()` to clear + reset `timeoutsRef.current`
- In the main `useEffect`:
  - First call `clearAllTimeouts()` when opening starts (to avoid stray timers)
  - Schedule step timers and the final completion timer
  - Push every timeout id into `timeoutsRef.current`
- On final step:
  - schedule completion timer to:
    - set UI complete state
    - set `hasAnimationCompletedRef.current = true`
    - call `onCompleteRef.current()`

**Important:** Apply the same fix to the “international continuation” path (`continueTransferProgress`) so it uses the same timeout tracking and can’t leak timers.

**Expected outcome:** the modal will reliably call `onComplete()` and close/redirect as designed.

---

### 2) Make Same Bank Transfer completion handler robust (avoid “progress forever” if RPC errors)
**File:** `src/components/transfers/IntraBankTransferForm.tsx`

Even after fixing the progress modal, we should ensure the flow is resilient:

- Wrap `handleProgressComplete` in `useCallback` (same pattern used in External/International)
- Make `processTransfer()` return a boolean success flag
- Only advance to `"confirmation"` when transfer succeeded and `transferResult` is set
- If the transfer fails, return to `"form"` and reset `hasProcessed` so the user can retry

**Why:** right now `handleProgressComplete` unconditionally sets `"confirmation"` after awaiting `processTransfer()`, which can create inconsistent states.

**Expected outcome:** if backend fails, user sees a failure toast and the UI returns cleanly instead of getting stuck or showing no confirmation.

---

## Implementation Plan (Backend)

### 3) Remove the duplicate overloaded `process_intrabank_transfer` function to prevent ambiguity
Your backend currently has **two** `process_intrabank_transfer` functions (two signatures). This is risky for RPC calls and debugging.

**Goal:** leave only one authoritative function (the newer one that inserts into `transactions`).

**Migration steps:**
- `DROP FUNCTION public.process_intrabank_transfer(uuid,uuid,numeric,numeric,text,text,text);` (the older 7-arg version)
- Keep/ensure the 5-arg version exists and is the one that:
  - debits/credits accounts
  - inserts into `transfers`
  - inserts into `transactions`

---

### 4) Add an authorization check inside `process_intrabank_transfer` (important security fix)
Because the function is `SECURITY DEFINER`, it must enforce who can debit the source account.

Add:
- `v_caller_id := auth.uid()`
- Return error if caller is null
- Return error if `v_from_user_id != v_caller_id`

This prevents any authenticated user from debiting arbitrary accounts by UUID.

---

## Verification Checklist (End-to-End)

After changes:

1) Log in as a normal user
2) Go to Transfers → Same Bank Transfer
3) Enter a valid recipient account number, verify name auto-populates
4) Submit → Review → Confirm
5) On progress modal:
   - progresses to 100%
   - closes
   - redirects to confirmation page
6) Go to Transactions page:
   - verify a new **withdrawal** row exists for the sender with recipient info
7) (Optional) Log in as recipient and verify a **deposit** row exists
8) Also test External Transfer + Internal Transfer progress modals to ensure they didn’t regress (this progress-modal bug can affect them too)

---

## Files that will be changed (when implementing)
- `src/components/transfers/TransferProgressModal.tsx`
- `src/components/transfers/IntraBankTransferForm.tsx`
- `supabase/migrations/*.sql` (to drop old overload + harden/confirm the correct function)

---

## Why this should fix your exact report
- The stuck modal happens because the modal cancels its own “call parent onComplete” timeout.
- If onComplete never fires, Same Bank Transfer never calls `processTransfer()`.
- If `processTransfer()` never runs, no transaction is inserted, and the UI never transitions away from progress.
- Fixing the modal timing/cleanup guarantees the callback fires and the transfer is processed.
