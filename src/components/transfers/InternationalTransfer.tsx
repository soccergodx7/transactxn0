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
import { TransferReviewModal } from "./TransferReviewModal";
import { TransferProgressModal } from "./TransferProgressModal";
import { TransferConfirmation } from "./TransferConfirmation";

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
}

interface InternationalTransfer {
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

export const InternationalTransfer = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transfers, setTransfers] = useState<InternationalTransfer[]>([]);
  const [loading, setLoading] = useState(false);
  const [transferStep, setTransferStep] = useState<'form' | 'review' | 'progress' | 'confirmation'>('form');
  const [transferResult, setTransferResult] = useState<any>(null);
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
      fetchTransfers();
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
      toast({
        title: "Error",
        description: "Failed to fetch accounts",
        variant: "destructive",
      });
    }
  };

  const fetchTransfers = async () => {
    try {
      const { data, error } = await supabase
        .from('foreign_remittances')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTransfers(data || []);
    } catch (error) {
      console.error('Error fetching international transfers:', error);
      toast({
        title: "Error",
        description: "Failed to fetch transfer history",
        variant: "destructive",
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const validateForm = () => {
    const required = ['fromAccount', 'swiftCode', 'bankName', 'bankAddress', 'recipientName', 'recipientAddress', 'amount', 'purposeOfTransfer'];
    const missing = required.filter(field => !formData[field as keyof typeof formData]);
    
    if (missing.length > 0) {
      toast({
        title: "Validation Error",
        description: `Please fill in all required fields: ${missing.join(', ')}`,
        variant: "destructive",
      });
      return false;
    }

    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount greater than 0",
        variant: "destructive",
      });
      return false;
    }

    const selectedAccount = accounts.find(acc => acc.id === formData.fromAccount);
    if (selectedAccount && amount > selectedAccount.balance) {
      toast({
        title: "Insufficient Funds",
        description: "Your account balance is insufficient for this transfer",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    setTransferStep('review');
  };

  const processTransfer = async () => {
    setLoading(true);
    setTransferStep('progress');
    
    try {
      console.log('Processing international transfer:', {
        user_id: user?.id,
        from_account_id: formData.fromAccount,
        amount: parseFloat(formData.amount),
        recipient_name: formData.recipientName
      });

      const { data, error } = await supabase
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
          amount: parseFloat(formData.amount),
          purpose_of_transfer: formData.purposeOfTransfer,
          priority: formData.priority,
          status: 'pending'
        })
        .select();

      if (error) {
        console.error('Database error:', error);
        throw error;
      }

      console.log('Transfer created successfully:', data);

      const fromAccount = accounts.find(acc => acc.id === formData.fromAccount);
      
      setTransferResult({
        referenceNumber: `SWIFT-${Date.now()}`,
        amount: parseFloat(formData.amount),
        fromAccount: `${fromAccount?.account_type} - ${fromAccount?.account_number}`,
        recipientName: formData.recipientName,
        bankName: formData.bankName,
        timestamp: new Date().toLocaleString(),
        status: 'submitted',
        priority: formData.priority
      });

      fetchTransfers();
    } catch (error) {
      console.error('Error submitting international transfer:', error);
      toast({
        title: "Error",
        description: "Failed to submit transfer request",
        variant: "destructive",
      });
      setTransferStep('form');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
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
    setTransferStep('form');
    setTransferResult(null);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'processing': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'urgent': return '🔴';
      case 'high': return '🟡';
      case 'normal': return '🟢';
      default: return '🟢';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Globe className="h-6 w-6 text-primary" />
        <div>
          <h2 className="text-2xl font-bold text-primary">International Transfer</h2>
          <p className="text-muted-foreground">Send money internationally through SWIFT network</p>
        </div>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create" className="flex items-center gap-2">
            <Send className="h-4 w-4" />
            Create Transfer
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            Transfer History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>New International Transfer</CardTitle>
              <CardDescription>
                Send money internationally. All transfers are subject to compliance review and may take 2-5 business days to process.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Account Selection */}
                <div className="space-y-2">
                  <Label htmlFor="fromAccount">From Account *</Label>
                  <Select
                    value={formData.fromAccount}
                    onValueChange={(value) => handleInputChange('fromAccount', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account to transfer from" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.account_type.toUpperCase()} - {account.account_number} 
                          (Balance: ${account.balance.toFixed(2)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Bank Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="swiftCode">SWIFT/BIC Code *</Label>
                    <Input
                      id="swiftCode"
                      value={formData.swiftCode}
                      onChange={(e) => handleInputChange('swiftCode', e.target.value)}
                      placeholder="e.g., CHASUS33"
                      className="uppercase"
                      maxLength={11}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="iban">IBAN (if applicable)</Label>
                    <Input
                      id="iban"
                      value={formData.iban}
                      onChange={(e) => handleInputChange('iban', e.target.value)}
                      placeholder="e.g., GB29 NWBK 6016 1331 9268 19"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="correspondentBank">Correspondent Bank (if required)</Label>
                  <Input
                    id="correspondentBank"
                    value={formData.correspondentBank}
                    onChange={(e) => handleInputChange('correspondentBank', e.target.value)}
                    placeholder="Correspondent bank name and SWIFT code"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="bankName">Bank Name *</Label>
                    <Input
                      id="bankName"
                      value={formData.bankName}
                      onChange={(e) => handleInputChange('bankName', e.target.value)}
                      placeholder="Recipient's bank name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bankAddress">Bank Address *</Label>
                    <Input
                      id="bankAddress"
                      value={formData.bankAddress}
                      onChange={(e) => handleInputChange('bankAddress', e.target.value)}
                      placeholder="Bank's full address"
                    />
                  </div>
                </div>

                {/* Recipient Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="recipientName">Recipient Name *</Label>
                    <Input
                      id="recipientName"
                      value={formData.recipientName}
                      onChange={(e) => handleInputChange('recipientName', e.target.value)}
                      placeholder="Full name as on bank account"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="recipientAddress">Recipient Address *</Label>
                    <Input
                      id="recipientAddress"
                      value={formData.recipientAddress}
                      onChange={(e) => handleInputChange('recipientAddress', e.target.value)}
                      placeholder="Recipient's full address"
                    />
                  </div>
                </div>

                {/* Transfer Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (USD) *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.amount}
                      onChange={(e) => handleInputChange('amount', e.target.value)}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) => handleInputChange('priority', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal (2-5 days)</SelectItem>
                        <SelectItem value="high">High (1-2 days)</SelectItem>
                        <SelectItem value="urgent">Urgent (Same day)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="purposeOfTransfer">Purpose of Transfer *</Label>
                  <Textarea
                    id="purposeOfTransfer"
                    value={formData.purposeOfTransfer}
                    onChange={(e) => handleInputChange('purposeOfTransfer', e.target.value)}
                    placeholder="e.g., Family support, Business payment, Property purchase"
                    rows={3}
                  />
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium">Important Information:</p>
                      <ul className="mt-1 list-disc list-inside space-y-1">
                        <li>All international transfers are subject to compliance review</li>
                        <li>Additional fees may apply for correspondent banks</li>
                        <li>Exchange rates are determined at the time of processing</li>
                        <li>Processing time may vary based on destination country</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={loading}
                >
                  <Send className="h-4 w-4 mr-2" />
                  Review Transfer
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>International Transfer History</CardTitle>
              <CardDescription>
                View your previous international transfer requests and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              {transfers.length === 0 ? (
                <div className="text-center py-8">
                  <Globe className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No international transfers found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transfers.map((transfer) => (
                    <div key={transfer.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{getPriorityIcon(transfer.priority)}</span>
                          <div>
                            <p className="font-medium">{transfer.recipient_name}</p>
                            <p className="text-sm text-muted-foreground">{transfer.bank_name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">${transfer.amount.toFixed(2)}</p>
                          <Badge className={getStatusColor(transfer.status)}>
                            {transfer.status.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Reference</p>
                          <p className="font-medium">{transfer.reference_number}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">SWIFT Code</p>
                          <p className="font-medium">{transfer.swift_code}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Priority</p>
                          <p className="font-medium capitalize">{transfer.priority}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Created</p>
                          <p className="font-medium">
                            {new Date(transfer.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div>
                        <p className="text-muted-foreground text-sm">Purpose</p>
                        <p className="text-sm">{transfer.purpose_of_transfer}</p>
                      </div>
                      
                      {transfer.admin_notes && (
                        <div className="bg-blue-50 border border-blue-200 rounded p-3">
                          <p className="text-sm text-blue-800">
                            <span className="font-medium">Admin Notes:</span> {transfer.admin_notes}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Review Modal */}
      <TransferReviewModal
        open={transferStep === 'review'}
        onOpenChange={(open) => !open && setTransferStep('form')}
        reviewData={{
          type: 'international',
          fromAccount: accounts.find(acc => acc.id === formData.fromAccount),
          amount: parseFloat(formData.amount),
          description: formData.purposeOfTransfer,
          recipientName: formData.recipientName,
          recipientAccount: formData.recipientAddress,
          bankName: formData.bankName,
          bankAddress: formData.bankAddress,
          swiftCode: formData.swiftCode,
          iban: formData.iban,
          correspondentBank: formData.correspondentBank,
          purposeOfTransfer: formData.purposeOfTransfer,
          priority: formData.priority
        }}
        onEdit={() => setTransferStep('form')}
        onConfirm={processTransfer}
        loading={loading}
      />

      {/* Progress Modal */}
      <TransferProgressModal
        open={transferStep === 'progress'}
        onComplete={() => setTransferStep('confirmation')}
        transferType="international"
        transferData={{
          amount: parseFloat(formData.amount),
          recipientName: formData.recipientName,
          bankName: formData.bankName
        }}
      />

      {/* Confirmation Page */}
      {transferStep === 'confirmation' && transferResult && (
        <TransferConfirmation
          transferType="international"
          transferData={transferResult}
          onReturnToTransfers={resetForm}
          onReturnToDashboard={resetForm}
        />
      )}
    </div>
  );
};