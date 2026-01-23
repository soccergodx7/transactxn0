import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ArrowRightLeft, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { parseDecimalAmount, formatAmount, capitalizeAccountType, formatCurrencyAmount } from "@/lib/utils";
import { TransferReviewModal } from "./TransferReviewModal";
import { TransferProgressModal } from "./TransferProgressModal";
import { TransferConfirmation } from "./TransferConfirmation";
import { AccountBlockedModal } from "./AccountBlockedModal";


interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
  currency: string;
  transfers_blocked?: boolean;
  transfers_blocked_message?: string | null;
  hidden?: boolean;
}

interface InternalTransferFormProps {
  accounts: Account[];
  onTransferComplete: () => void;
}

export const InternalTransferForm = ({ accounts, onTransferComplete }: InternalTransferFormProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [transferStep, setTransferStep] = useState<'form' | 'review' | 'progress' | 'confirmation'>('form');
  const [transferResult, setTransferResult] = useState<any>(null);
  const [hasProcessed, setHasProcessed] = useState(false); // Prevent double processing
  const [formData, setFormData] = useState({
    fromAccount: "",
    toAccount: "",
    amount: "",
    description: ""
  });
  
  const [validationErrors, setValidationErrors] = useState<{[key: string]: string}>({});
  
  // Account blocked state
  const [accountBlockedModalOpen, setAccountBlockedModalOpen] = useState(false);
  const [blockedAccountMessage, setBlockedAccountMessage] = useState("");
  

  const validateForm = () => {
    const errors: {[key: string]: string} = {};
    
    // Check required fields
    if (!formData.fromAccount) errors.fromAccount = 'Please select a source account';
    if (!formData.toAccount) errors.toAccount = 'Please select a destination account';
    if (!formData.amount) errors.amount = 'Please enter an amount';
    
    // Validate amount
    const amount = parseFloat(formData.amount);
    if (formData.amount && (isNaN(amount) || amount <= 0)) {
      errors.amount = 'Please enter a valid amount greater than 0';
    }

    // Check if same account
    if (formData.fromAccount === formData.toAccount && formData.fromAccount) {
      errors.toAccount = 'Cannot transfer to the same account';
    }

    // Check if currencies match
    const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
    const toAccount = accounts.find(acc => acc.id === formData.toAccount);
    if (fromAccount && toAccount && fromAccount.currency !== toAccount.currency) {
      errors.toAccount = `Cannot transfer between different currencies (${fromAccount.currency} → ${toAccount.currency})`;
    }

    // Check sufficient balance
    const selectedAccount = accounts.find(acc => acc.id === formData.fromAccount);
    if (selectedAccount && amount > selectedAccount.balance) {
      errors.amount = 'Your account balance is insufficient for this transfer';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    // Check if account is blocked for transfers
    const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
    if (fromAccount?.transfers_blocked) {
      setBlockedAccountMessage(fromAccount.transfers_blocked_message || "This account has been blocked for transfers. Please contact support.");
      setAccountBlockedModalOpen(true);
      return;
    }
    
    setTransferStep('review');
  };

  const processTransfer = async () => {
    // This is called when Review → Confirm is clicked
    // The actual DB call happens here, which will complete while progress shows
    setLoading(true);
    
    try {
      const amount = parseDecimalAmount(formData.amount);
      
      // Use secure database function for internal transfer
      const { data, error } = await (supabase as any)
        .rpc('process_internal_transfer', {
          p_from_account_id: formData.fromAccount,
          p_to_account_id: formData.toAccount,
          p_amount: amount,
          p_description: formData.description || 'Internal transfer'
        });

      if (error) throw error;

      if (!data.success) {
        toast({
          title: "Transfer Failed",
          description: data.error,
          variant: "destructive",
        });
        setTransferStep('form');
        return;
      }

      // Store transfer result for confirmation page
      const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
      const toAccount = accounts.find(acc => acc.id === formData.toAccount);
      
      setTransferResult({
        referenceNumber: data.transfer_id || `INT-${Date.now()}`,
        amount: amount,
        fromAccount: `${capitalizeAccountType(fromAccount?.account_type || '')} - ${fromAccount?.account_number}`,
        toAccount: `${capitalizeAccountType(toAccount?.account_type || '')} - ${toAccount?.account_number}`,
        timestamp: new Date().toLocaleString(),
        status: 'completed'
      });

    } catch (error) {
      console.error('Error processing transfer:', error);
      toast({
        title: "Transfer Failed",
        description: "Unable to process transfer. Please try again.",
        variant: "destructive",
      });
      setTransferStep('form');
    } finally {
      setLoading(false);
    }
  };

  const handleProgressComplete = () => {
    // Transfer already completed in processTransfer, just move to confirmation
    setTransferStep('confirmation');
  };

  const handleReviewConfirm = async () => {
    // Start progress animation first
    setTransferStep('progress');
    // Then process the transfer while animation runs
    await processTransfer();
  };

  const resetForm = () => {
    setFormData({
      fromAccount: "",
      toAccount: "",
      amount: "",
      description: ""
    });
    setValidationErrors({});
    setTransferStep('form');
    setTransferResult(null);
    setHasProcessed(false); // Reset processing flag
    onTransferComplete();
  };

  const getReviewData = () => {
    const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
    const toAccount = accounts.find(acc => acc.id === formData.toAccount);
    
    return {
      type: 'internal' as const,
      fromAccount,
      toAccount,
      amount: parseDecimalAmount(formData.amount),
      description: formData.description
    };
  };

  // Show confirmation page
  if (transferStep === 'confirmation' && transferResult) {
    return (
      <TransferConfirmation
        transferType="internal"
        transferData={transferResult}
        onReturnToTransfers={resetForm}
        onReturnToDashboard={resetForm}
      />
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Internal Transfer
          </CardTitle>
          <CardDescription>
            Transfer money between your accounts instantly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fromAccount">From Account</Label>
                <Select value={formData.fromAccount} onValueChange={(value) => 
                  setFormData({...formData, fromAccount: value})
                }>
                  <SelectTrigger className={validationErrors.fromAccount ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select source account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.filter(acc => !acc.hidden).map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {capitalizeAccountType(account.account_type)} - {account.account_number} ({formatCurrencyAmount(account.balance, account.currency || 'USD')})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {validationErrors.fromAccount && (
                  <p className="text-sm text-red-500">{validationErrors.fromAccount}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="toAccount">To Account</Label>
                <Select value={formData.toAccount} onValueChange={(value) => 
                  setFormData({...formData, toAccount: value})
                }>
                  <SelectTrigger className={validationErrors.toAccount ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select destination account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts
                      .filter(acc => {
                        const fromAcc = accounts.find(a => a.id === formData.fromAccount);
                        return acc.id !== formData.fromAccount && 
                               (!fromAcc || acc.currency === fromAcc.currency) &&
                               !acc.hidden;
                      })
                      .map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {capitalizeAccountType(account.account_type)} - {account.account_number}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {validationErrors.toAccount && (
                  <p className="text-sm text-red-500">{validationErrors.toAccount}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount ($)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                className={validationErrors.amount ? 'border-red-500' : ''}
              />
              {validationErrors.amount && (
                <p className="text-sm text-red-500">{validationErrors.amount}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="What's this transfer for?"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Review Transfer
              </div>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Review Modal */}
      <TransferReviewModal
        open={transferStep === 'review'}
        onOpenChange={(open) => !open && setTransferStep('form')}
        reviewData={getReviewData()}
        onEdit={() => setTransferStep('form')}
        onConfirm={handleReviewConfirm}
        loading={loading}
      />

      {/* Progress Modal */}
      <TransferProgressModal
        open={transferStep === 'progress'}
        onComplete={handleProgressComplete}
        transferType="internal"
        transferData={{
          amount: parseDecimalAmount(formData.amount),
          fromAccountType: accounts.find(acc => acc.id === formData.fromAccount)?.account_type,
          toAccountType: accounts.find(acc => acc.id === formData.toAccount)?.account_type
        }}
      />

      {/* Account Blocked Modal */}
      <AccountBlockedModal
        isOpen={accountBlockedModalOpen}
        onClose={() => setAccountBlockedModalOpen(false)}
        message={blockedAccountMessage}
      />

    </>
  );
};