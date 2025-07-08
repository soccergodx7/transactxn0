import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRightLeft, Send, History, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { ForeignRemittance } from "@/components/transfers/ForeignRemittance";

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
}

interface Transfer {
  id: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  description: string;
  status: string;
  reference_number: string;
  created_at: string;
}

export const Transfers = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fromAccount: "",
    toAccount: "",
    amount: "",
    description: "",
    recipientName: "",
    recipientAccount: ""
  });

  useEffect(() => {
    if (user) {
      fetchAccounts();
      fetchTransfers();
    }
  }, [user]);

  const fetchAccounts = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('accounts')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'active');

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const fetchTransfers = async () => {
    try {
      const { data: userAccounts } = await (supabase as any)
        .from('accounts')
        .select('id')
        .eq('user_id', user?.id);

      if (userAccounts && userAccounts.length > 0) {
        const accountIds = userAccounts.map((acc: any) => acc.id);
        
        const { data, error } = await (supabase as any)
          .from('transfers')
          .select('*')
          .or(`from_account_id.in.(${accountIds.join(',')}),to_account_id.in.(${accountIds.join(',')})`)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setTransfers(data || []);
      }
    } catch (error) {
      console.error('Error fetching transfers:', error);
    }
  };

  const handleInternalTransfer = async (e: React.FormEvent) => {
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
        description: "",
        recipientName: "",
        recipientAccount: ""
      });
      
      fetchAccounts();
      fetchTransfers();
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

  const handleExternalTransfer = async (e: React.FormEvent) => {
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
        toAccount: "",
        amount: "",
        description: "",
        recipientName: "",
        recipientAccount: ""
      });
      
      fetchAccounts();
      fetchTransfers();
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">Money Transfers</h1>
        <p className="text-muted-foreground">Send money between accounts or to external recipients</p>
      </div>

      <Tabs defaultValue="transfer" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transfer">Domestic Transfer</TabsTrigger>
          <TabsTrigger value="foreign">Foreign Remittance</TabsTrigger>
          <TabsTrigger value="history">Transfer History</TabsTrigger>
        </TabsList>

        <TabsContent value="transfer" className="space-y-6">
          <Tabs defaultValue="internal" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="internal">Between My Accounts</TabsTrigger>
              <TabsTrigger value="external">To External Account</TabsTrigger>
            </TabsList>

            <TabsContent value="internal">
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
                  <form onSubmit={handleInternalTransfer} className="space-y-4">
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
            </TabsContent>

            <TabsContent value="external">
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
                  <form onSubmit={handleExternalTransfer} className="space-y-4">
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
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="foreign">
          <ForeignRemittance />
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Transfer History
              </CardTitle>
              <CardDescription>
                View your recent transfer activities
              </CardDescription>
            </CardHeader>
            <CardContent>
              {transfers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No transfers found
                </div>
              ) : (
                <div className="space-y-4">
                  {transfers.map((transfer) => (
                    <div
                      key={transfer.id}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <ArrowRightLeft className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{transfer.description}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{transfer.reference_number}</span>
                            <span>•</span>
                            <span>{new Date(transfer.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">${transfer.amount.toFixed(2)}</div>
                        <Badge className={getStatusColor(transfer.status)}>
                          {transfer.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};