
# Fix: Transfer Email Notification & Currency Symbol Issues

## Issues Identified

### Issue 1: Domestic Transfer Approval Email Not Sent

**Root Cause**: In `AdminPendingExternalTransfers.tsx`, when the admin clicks the quick approve button, there's a race condition:

```typescript
// Lines 248-251 (current broken code)
onClick={() => {
  setSelectedTransfer(transfer);  // Async - state doesn't update immediately
  setAdminNotes("");
  handleApproval(transfer.id, true);  // Runs immediately with stale state
}}
```

When `handleApproval` runs, it checks `if (approve && selectedTransfer)` on line 123. Since React state updates are asynchronous, `selectedTransfer` is still `null` at this point, causing the email notification block to be skipped entirely.

**Solution**: Modify `handleApproval` to accept the transfer data as a parameter instead of relying on the `selectedTransfer` state. This ensures the transfer data is available synchronously when the function executes.

---

### Issue 2: Hardcoded Currency Symbol in Amount Fields

**Affected Files**:
| File | Current Label | Status |
|------|---------------|--------|
| `ExternalTransferForm.tsx` | `Amount ($)` | Needs fix |
| `InternationalTransfer.tsx` | `Amount (USD) *` | Needs fix |
| `InternalTransferForm.tsx` | Dynamic symbol | OK |
| `IntraBankTransferForm.tsx` | Dynamic symbol | OK |

**Solution**: Remove the hardcoded currency symbols from the amount field labels. Change to just "Amount" for simplicity and consistency across all transfer forms.

---

## Technical Changes

### 1. Fix Email Notification in AdminPendingExternalTransfers.tsx

**Modify handleApproval signature**:
```typescript
// Before
const handleApproval = async (transferId: string, approve: boolean) => {

// After  
const handleApproval = async (transferId: string, approve: boolean, transfer?: PendingTransfer) => {
```

**Update email notification block (around line 123)**:
```typescript
// Before
if (approve && selectedTransfer) {

// After
const transferData = transfer || selectedTransfer;
if (approve && transferData) {
```

**Update quick approve button call**:
```typescript
// Before (line 251)
handleApproval(transfer.id, true);

// After
handleApproval(transfer.id, true, transfer);
```

---

### 2. Fix Currency Symbol in ExternalTransferForm.tsx

**Line 420**:
```typescript
// Before
<Label htmlFor="amountExt">Amount ($)</Label>

// After
<Label htmlFor="amountExt">Amount</Label>
```

---

### 3. Fix Currency Symbol in InternationalTransfer.tsx

**Line 622**:
```typescript
// Before
<Label htmlFor="amount">Amount (USD) *</Label>

// After
<Label htmlFor="amount">Amount *</Label>
```

---

## Summary of Files to Edit

| File | Change |
|------|--------|
| `src/components/admin/AdminPendingExternalTransfers.tsx` | Update `handleApproval` to accept transfer parameter |
| `src/components/transfers/ExternalTransferForm.tsx` | Remove `($)` from amount label |
| `src/components/transfers/InternationalTransfer.tsx` | Remove `(USD)` from amount label |

---

## Expected Outcome

After these changes:
1. When an admin approves a domestic transfer (Other Banks), the user will receive a confirmation email
2. Amount field labels will display as "Amount" or "Amount *" without any currency symbol, regardless of account currency
3. The transfer forms will have consistent labeling across all transfer types
