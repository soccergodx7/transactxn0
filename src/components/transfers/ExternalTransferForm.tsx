import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Send, AlertCircle } from "lucide-react";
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

interface ExternalTransferFormProps {
  accounts: Account[];
  onTransferComplete: () => void;
}

export const ExternalTransferForm = ({ accounts, onTransferComplete }: ExternalTransferFormProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [transferStep, setTransferStep] = useState<'form' | 'review' | 'progress' | 'confirmation'>('form');
  const [transferResult, setTransferResult] = useState<any>(null);
  const [formData, setFormData] = useState({
    fromAccount: "",
    amount: "",
    description: "",
    recipientName: "",
    recipientAccount: "",
    bankName: "",
    routingCode: ""
  });
  
  // Transfer limit state
  const [limitExceededModalOpen, setLimitExceededModalOpen] = useState(false);
  const [limitExceededData, setLimitExceededData] = useState<{
    message: string;
    limit: number;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fromAccount || !formData.amount || !formData.recipientName || !formData.recipientAccount || !formData.bankName || !formData.routingCode) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Validate account number length (up to 20 digits)
    if (formData.recipientAccount.length > 20) {
      toast({
        title: "Error",
        description: "Account number cannot exceed 20 digits.",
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
      
      // Use secure database function for external transfer
      const { data, error } = await (supabase as any)
        .rpc('process_external_transfer', {
          p_from_account_id: formData.fromAccount,
          p_recipient_name: formData.recipientName,
          p_recipient_account: formData.recipientAccount,
          p_bank_name: formData.bankName,
          p_routing_code: formData.routingCode,
          p_amount: amount,
          p_description: formData.description || `External transfer to ${formData.recipientName}`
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
      
      setTransferResult({
        referenceNumber: `EXT-${Date.now()}`,
        amount: amount,
        fromAccount: `${fromAccount?.account_type} - ${fromAccount?.account_number}`,
        recipientName: formData.recipientName,
        bankName: formData.bankName,
        timestamp: new Date().toLocaleString(),
        status: 'processing'
      });

    } catch (error) {
      console.error('Error processing external transfer:', error);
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
      amount: "",
      description: "",
      recipientName: "",
      recipientAccount: "",
      bankName: "",
      routingCode: ""
    });
    setTransferStep('form');
    setTransferResult(null);
    onTransferComplete();
  };

  const getReviewData = () => {
    const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
    
    return {
      type: 'external' as const,
      fromAccount,
      amount: parseDecimalAmount(formData.amount),
      description: formData.description,
      recipientName: formData.recipientName,
      recipientAccount: formData.recipientAccount,
      bankName: formData.bankName,
      routingCode: formData.routingCode
    };
  };

  // Show confirmation page
  if (transferStep === 'confirmation' && transferResult) {
    return (
      <TransferConfirmation
        transferType="external"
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
            <Send className="h-5 w-5" />
            External Transfer
          </CardTitle>
          <CardDescription>
            Send money to external bank accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fromAccountExt">From Account</Label>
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="recipientName">Recipient Name</Label>
              <Input
                id="recipientName"
                placeholder="John Doe"
                value={formData.recipientName}
                onChange={(e) => setFormData({...formData, recipientName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="recipientAccount">Recipient Account Number (up to 20 digits)</Label>
              <Input
                id="recipientAccount"
                placeholder="12345678901234567890"
                maxLength={20}
                value={formData.recipientAccount}
                onChange={(e) => setFormData({...formData, recipientAccount: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bankName">Bank Name</Label>
              <Input
                id="bankName"
                placeholder="Bank of America"
                value={formData.bankName}
                onChange={(e) => setFormData({...formData, bankName: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="routingCode">Routing/Sort Code</Label>
              <Input
                id="routingCode"
                placeholder="021000322"
                value={formData.routingCode}
                onChange={(e) => setFormData({...formData, routingCode: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amountExt">Amount ($)</Label>
            <Input
              id="amountExt"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formData.amount}
              onChange={(e) => setFormData({...formData, amount: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="descriptionExt">Description (Optional)</Label>
            <Textarea
              id="descriptionExt"
              placeholder="What's this transfer for?"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-medium">External Transfer Notice</p>
                <p>External transfers may take 1-3 business days to process. Transfer fees may apply.</p>
              </div>
            </div>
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
      transferType="external"
      transferData={{
        amount: parseDecimalAmount(formData.amount),
        recipientName: formData.recipientName,
        bankName: formData.bankName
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