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
  const [formData, setFormData] = useState({
    fromAccount: "",
    toAccount: "",
    amount: "",
    description: ""
  });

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

    const amount = parseFloat(formData.amount);
    if (amount <= 0) {
      toast({
        title: "Error",
        description: "Amount must be greater than 0.",
        variant: "destructive",
      });
      return;
    }

    // Check balance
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
      // Create transfer record
      const { error: transferError } = await (supabase as any)
        .from('transfers')
        .insert({
          from_account_id: formData.fromAccount,
          to_account_id: formData.toAccount,
          amount: amount,
          description: formData.description || 'Internal transfer',
          status: 'completed'
        });

      if (transferError) throw transferError;

      // Update account balances
      await (supabase as any)
        .from('accounts')
        .update({ balance: fromAccount.balance - amount })
        .eq('id', formData.fromAccount);

      const toAccount = accounts.find(acc => acc.id === formData.toAccount);
      if (toAccount) {
        await (supabase as any)
          .from('accounts')
          .update({ balance: toAccount.balance + amount })
          .eq('id', formData.toAccount);
      }

      // Create transaction records
      await (supabase as any)
        .from('transactions')
        .insert([
          {
            account_id: formData.fromAccount,
            transaction_type: 'transfer',
            amount: amount,
            description: `Transfer to ${toAccount?.account_number || 'account'}`,
            status: 'completed'
          },
          {
            account_id: formData.toAccount,
            transaction_type: 'deposit',
            amount: amount,
            description: `Transfer from ${fromAccount.account_number}`,
            status: 'completed'
          }
        ]);

      toast({
        title: "Transfer Successful",
        description: `$${amount.toFixed(2)} transferred successfully.`,
      });

      // Reset form and refresh data
      setFormData({
        fromAccount: "",
        toAccount: "",
        amount: "",
        description: ""
      });
      
      onTransferComplete();
    } catch (error) {
      console.error('Error processing transfer:', error);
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
                      {account.account_type} - {account.account_number} (${account.balance.toFixed(2)})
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
            {loading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Processing...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Transfer Money
              </div>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};