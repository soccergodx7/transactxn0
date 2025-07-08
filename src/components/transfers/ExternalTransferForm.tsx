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
  const [formData, setFormData] = useState({
    fromAccount: "",
    amount: "",
    description: "",
    recipientName: "",
    recipientAccount: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fromAccount || !formData.amount || !formData.recipientName || !formData.recipientAccount) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(formData.amount);
    if (amount <= 0) {
      toast({
        title: "Error",
        description: "Amount must be greater than 0.",
        variant: "destructive",
      });
      return;
    }

    const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
    if (!fromAccount || fromAccount.balance < amount) {
      toast({
        title: "Error",
        description: "Insufficient balance for this transfer.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Update account balance
      await (supabase as any)
        .from('accounts')
        .update({ balance: fromAccount.balance - amount })
        .eq('id', formData.fromAccount);

      // Create transaction record
      await (supabase as any)
        .from('transactions')
        .insert({
          account_id: formData.fromAccount,
          transaction_type: 'transfer',
          amount: amount,
          description: formData.description || `Transfer to ${formData.recipientName}`,
          recipient_account: formData.recipientAccount,
          recipient_name: formData.recipientName,
          status: 'completed'
        });

      toast({
        title: "Transfer Successful",
        description: `$${amount.toFixed(2)} sent to ${formData.recipientName}.`,
      });

      // Reset form and refresh data
      setFormData({
        fromAccount: "",
        amount: "",
        description: "",
        recipientName: "",
        recipientAccount: ""
      });
      
      onTransferComplete();
    } catch (error) {
      console.error('Error processing external transfer:', error);
      toast({
        title: "Transfer Failed",
        description: "Unable to process transfer. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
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
                    {account.account_type} - {account.account_number} (${account.balance.toFixed(2)})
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
              <Label htmlFor="recipientAccount">Recipient Account Number</Label>
              <Input
                id="recipientAccount"
                placeholder="1234567890"
                value={formData.recipientAccount}
                onChange={(e) => setFormData({...formData, recipientAccount: e.target.value})}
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
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Send Money
              </div>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};