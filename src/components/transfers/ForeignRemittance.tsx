import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, Send, History, AlertCircle, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
}

interface ForeignRemittance {
  id: string;
  user_id: string;
  from_account_id: string;
  swift_code: string;
  iban?: string;
  correspondent_bank?: string;
  bank_name: string;
  bank_address: string;
  recipient_name: string;
  recipient_address: string;
  amount: number;
  reference_number: string;
  purpose_of_transfer: string;
  priority: string;
  status: string;
  created_at: string;
  admin_notes?: string;
}

export const ForeignRemittance = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [remittances, setRemittances] = useState<ForeignRemittance[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fromAccount: "",
    swiftCode: "",
    iban: "",
    correspondentBank: "",
    bankName: "",
    bankAddress: "",
    recipientName: "",
    recipientAddress: "",
    amount: "",
    purposeOfTransfer: "",
    priority: "normal"
  });

  useEffect(() => {
    if (user) {
      fetchAccounts();
      fetchRemittances();
    }
  }, [user]);

  const fetchAccounts = async () => {
    try {
      const { data, error } = await supabase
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

  const fetchRemittances = async () => {
    try {
      const { data, error } = await supabase
        .from('foreign_remittances')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setRemittances(data || []);
    } catch (error) {
      console.error('Error fetching foreign remittances:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fromAccount || !formData.amount || !formData.swiftCode || !formData.bankName || 
        !formData.bankAddress || !formData.recipientName || !formData.recipientAddress || 
        !formData.purposeOfTransfer) {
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
      const { error } = await supabase
        .from('foreign_remittances')
        .insert({
          user_id: user?.id,
          from_account_id: formData.fromAccount,
          swift_code: formData.swiftCode,
          iban: formData.iban || null,
          correspondent_bank: formData.correspondentBank || null,
          bank_name: formData.bankName,
          bank_address: formData.bankAddress,
          recipient_name: formData.recipientName,
          recipient_address: formData.recipientAddress,
          amount: amount,
          purpose_of_transfer: formData.purposeOfTransfer,
          priority: formData.priority
        });

      if (error) throw error;

      toast({
        title: "Transfer Request Submitted",
        description: "Your foreign remittance request has been submitted for approval.",
      });

      // Reset form and refresh data
      setFormData({
        fromAccount: "",
        swiftCode: "",
        iban: "",
        correspondentBank: "",
        bankName: "",
        bankAddress: "",
        recipientName: "",
        recipientAddress: "",
        amount: "",
        purposeOfTransfer: "",
        priority: "normal"
      });
      
      fetchRemittances();
    } catch (error) {
      console.error('Error creating foreign remittance:', error);
      toast({
        title: "Transfer Request Failed",
        description: "Unable to submit transfer request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent': return '🔴';
      case 'express': return '🟡';
      default: return '🟢';
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="create" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create">Send Overseas Transfer</TabsTrigger>
          <TabsTrigger value="history">Transfer History</TabsTrigger>
        </TabsList>

        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Foreign Remittance / Overseas Transfer
              </CardTitle>
              <CardDescription>
                Send money internationally with SWIFT and IBAN support
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Source Account */}
                <div className="space-y-2">
                  <Label htmlFor="fromAccount">From Account *</Label>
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

                {/* Bank Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Recipient Bank Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="swiftCode">SWIFT Code *</Label>
                      <Input
                        id="swiftCode"
                        placeholder="e.g., CHASUS33"
                        value={formData.swiftCode}
                        onChange={(e) => setFormData({...formData, swiftCode: e.target.value.toUpperCase()})}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="iban">IBAN (Optional)</Label>
                      <Input
                        id="iban"
                        placeholder="e.g., DE89370400440532013000"
                        value={formData.iban}
                        onChange={(e) => setFormData({...formData, iban: e.target.value.toUpperCase()})}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="correspondentBank">Correspondent Bank (Optional)</Label>
                    <Input
                      id="correspondentBank"
                      placeholder="Intermediate bank details if required"
                      value={formData.correspondentBank}
                      onChange={(e) => setFormData({...formData, correspondentBank: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bankName">Bank Name *</Label>
                    <Input
                      id="bankName"
                      placeholder="e.g., JPMorgan Chase Bank"
                      value={formData.bankName}
                      onChange={(e) => setFormData({...formData, bankName: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bankAddress">Bank Address *</Label>
                    <Textarea
                      id="bankAddress"
                      placeholder="Full bank address including city, state, and country"
                      value={formData.bankAddress}
                      onChange={(e) => setFormData({...formData, bankAddress: e.target.value})}
                    />
                  </div>
                </div>

                {/* Recipient Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Recipient Information</h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="recipientName">Recipient Name *</Label>
                    <Input
                      id="recipientName"
                      placeholder="Full name as it appears on bank account"
                      value={formData.recipientName}
                      onChange={(e) => setFormData({...formData, recipientName: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="recipientAddress">Recipient Address *</Label>
                    <Textarea
                      id="recipientAddress"
                      placeholder="Full address of the recipient"
                      value={formData.recipientAddress}
                      onChange={(e) => setFormData({...formData, recipientAddress: e.target.value})}
                    />
                  </div>
                </div>

                {/* Transfer Details */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Transfer Details</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount">Amount (USD) *</Label>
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
                      <Label htmlFor="priority">Priority *</Label>
                      <Select value={formData.priority} onValueChange={(value) => 
                        setFormData({...formData, priority: value})
                      }>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">🟢 Normal (3-5 business days)</SelectItem>
                          <SelectItem value="express">🟡 Express (1-2 business days)</SelectItem>
                          <SelectItem value="urgent">🔴 Urgent (Same day)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="purposeOfTransfer">Purpose of Transfer *</Label>
                    <Textarea
                      id="purposeOfTransfer"
                      placeholder="e.g., Family support, Business payment, Investment, etc."
                      value={formData.purposeOfTransfer}
                      onChange={(e) => setFormData({...formData, purposeOfTransfer: e.target.value})}
                    />
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium">International Transfer Notice</p>
                      <ul className="mt-2 list-disc list-inside space-y-1">
                        <li>All foreign remittances require admin approval</li>
                        <li>Processing times vary by destination and priority</li>
                        <li>Additional fees and exchange rates may apply</li>
                        <li>Compliance and verification may be required</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Submitting Request...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Send className="h-4 w-4" />
                      Submit Transfer Request
                    </div>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Foreign Remittance History
              </CardTitle>
              <CardDescription>
                Track your international transfer requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              {remittances.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No international transfers found
                </div>
              ) : (
                <div className="space-y-4">
                  {remittances.map((remittance) => (
                    <div
                      key={remittance.id}
                      className="flex items-center justify-between p-4 rounded-lg border bg-card"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <Globe className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{remittance.recipient_name}</p>
                          <p className="text-sm text-muted-foreground">{remittance.bank_name}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                            <span>{getPriorityIcon(remittance.priority)} {remittance.priority}</span>
                            <span>•</span>
                            <span>{remittance.reference_number}</span>
                            <span>•</span>
                            <span>{new Date(remittance.created_at).toLocaleDateString()}</span>
                          </div>
                          {remittance.admin_notes && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Admin notes: {remittance.admin_notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">${remittance.amount.toFixed(2)}</div>
                        <Badge className={getStatusColor(remittance.status)}>
                          {remittance.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                          {remittance.status}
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