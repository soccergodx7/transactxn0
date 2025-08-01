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
import { parseDecimalAmount, formatAmount } from "@/lib/utils";
import { TransferReviewModal } from "./TransferReviewModal";
import { TransferProgressModal } from "./TransferProgressModal";
import { TransferConfirmation } from "./TransferConfirmation";
import { TransferLimitExceededModal } from "./TransferLimitExceededModal";

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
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
  const [formData, setFormData] = useState({
    fromAccount: "",
    toAccount: "",
    amount: "",
    description: ""
  });
  
  // Transfer limit state
  const [limitExceededModalOpen, setLimitExceededModalOpen] = useState(false);
  const [limitExceededData, setLimitExceededData] = useState<{
    message: string;
    limit: number;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fromAccount || !formData.toAccount || !formData.amount) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (formData.fromAccount === formData.toAccount) {
      toast({
        title: "Error",
        description: "Cannot transfer to the same account.",
        variant: "destructive",
      });
      return;
    }

    const amount = parseDecimalAmount(formData.amount);
    if (amount <= 0) {
      toast({
        title: "Error",
        description: "Amount must be greater than 0.",
        variant: "destructive",
      });
      return;
    }

    // Proceed to review step
    setTransferStep('review');
  };

  const processTransfer = async () => {
    setLoading(true);
    setTransferStep('progress');
    
    try {
      const amount = parseDecimalAmount(formData.amount);
      
      // First check transfer limit
      const { data: limitCheck, error: limitError } = await supabase.rpc('check_transfer_limit', {
        p_account_id: formData.fromAccount,
        p_amount: amount
      });

      if (limitError) {
        console.error('Error checking transfer limit:', limitError);
      } else if (limitCheck && !limitCheck.allowed) {
        // Transfer exceeds limit - show modal and return
        setLimitExceededData({
          message: limitCheck.message,
          limit: limitCheck.limit
        });
        setLimitExceededModalOpen(true);
        setTransferStep('form');
        setLoading(false);
        return;
      }
      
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
        fromAccount: `${fromAccount?.account_type} - ${fromAccount?.account_number}`,
        toAccount: `${toAccount?.account_type} - ${toAccount?.account_number}`,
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
    setTransferStep('confirmation');
  };

  const resetForm = () => {
    setFormData({
      fromAccount: "",
      toAccount: "",
      amount: "",
      description: ""
    });
    setTransferStep('form');
    setTransferResult(null);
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
                  <SelectTrigger>
                    <SelectValue placeholder="Select source account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.account_type} - {account.account_number} (${formatAmount(account.balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="toAccount">To Account</Label>
                <Select value={formData.toAccount} onValueChange={(value) => 
                  setFormData({...formData, toAccount: value})
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Select destination account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.filter(acc => acc.id !== formData.fromAccount).map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.account_type} - {account.account_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              />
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
        onConfirm={processTransfer}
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

      {/* Transfer Limit Exceeded Modal */}
      {limitExceededData && (
        <TransferLimitExceededModal
          isOpen={limitExceededModalOpen}
          onClose={() => {
            setLimitExceededModalOpen(false);
            setLimitExceededData(null);
          }}
          message={limitExceededData.message}
          limit={limitExceededData.limit}
        />
      )}
    </>
  );
};