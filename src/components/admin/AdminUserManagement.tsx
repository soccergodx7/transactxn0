import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  Search, 
  Shield, 
  Lock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Eye,
  UserX,
  DollarSign,
  MessageSquare
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
  account_count: number;
  total_balance: number;
  status: string;
}

interface AdminTransaction {
  id: string;
  amount: number;
  transaction_type: string;
  description: string;
  status: string;
  created_at: string;
  user_name: string;
  account_number: string;
}

interface AdminKYCDocument {
  id: string;
  user_name: string;
  user_email: string;
  document_type: string;
  verification_status: string;
  uploaded_at: string;
  admin_notes?: string;
}

interface AdminSupportTicket {
  id: string;
  user_name: string;
  user_email: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  created_at: string;
  admin_response?: string;
}

export const AdminUserManagement = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [kycDocuments, setKycDocuments] = useState<AdminKYCDocument[]>([]);
  const [supportTickets, setSupportTickets] = useState<AdminSupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [newAccountStatus, setNewAccountStatus] = useState("");
  const [isUpdatingAccount, setIsUpdatingAccount] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchUsers = async () => {
    // This function is referenced in updateAccountStatus
    await fetchData();
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch all accounts for admin management
      const { data: accountsData } = await supabase
        .from('accounts')
        .select(`
          *,
          profiles!inner(full_name, email)
        `);

      // Fetch users with account summaries
      const { data: userData } = await supabase
        .from('profiles')
        .select(`
          id,
          email,
          full_name,
          role,
          created_at
        `);

      // Fetch recent transactions
      const { data: transactionData } = await supabase
        .from('transactions')
        .select(`
          id,
          amount,
          transaction_type,
          description,
          status,
          created_at,
          accounts!inner(
            account_number,
            profiles!inner(full_name)
          )
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      // Fetch KYC documents needing review
      const { data: kycData } = await supabase
        .from('kyc_documents')
        .select(`
          id,
          document_type,
          verification_status,
          uploaded_at,
          admin_notes,
          profiles!inner(full_name, email)
        `)
        .order('uploaded_at', { ascending: false });

      // Fetch support tickets
      const { data: ticketData } = await supabase
        .from('support_tickets')
        .select(`
          id,
          subject,
          message,
          status,
          priority,
          created_at,
          admin_response,
          profiles!inner(full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (userData && accountsData) {
        setAccounts(accountsData);
        
        const processedUsers = userData.map(user => {
          const userAccounts = accountsData.filter(acc => acc.user_id === user.id);
          return {
            ...user,
            account_count: userAccounts.length,
            total_balance: userAccounts.reduce((sum: number, acc: any) => sum + (acc.balance || 0), 0),
            status: 'active' // This would come from user_security table in real implementation
          };
        });
        setUsers(processedUsers);
      }

      if (transactionData) {
        const processedTransactions = transactionData.map(t => ({
          ...t,
          user_name: t.accounts?.profiles?.full_name || 'Unknown',
          account_number: t.accounts?.account_number || 'Unknown'
        }));
        setTransactions(processedTransactions);
      }

      if (kycData) {
        const processedKyc = kycData.map(k => ({
          ...k,
          user_name: k.profiles?.full_name || 'Unknown',
          user_email: k.profiles?.email || 'Unknown'
        }));
        setKycDocuments(processedKyc);
      }

      if (ticketData) {
        const processedTickets = ticketData.map(t => ({
          ...t,
          user_name: t.profiles?.full_name || 'Unknown',
          user_email: t.profiles?.email || 'Unknown'
        }));
        setSupportTickets(processedTickets);
      }

    } catch (error) {
      console.error('Error fetching admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKycApproval = async (documentId: string, status: 'approved' | 'rejected', notes: string = '') => {
    try {
      const { error } = await supabase
        .from('kyc_documents')
        .update({
          verification_status: status,
          admin_notes: notes,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', documentId);

      if (error) throw error;

      toast({
        title: "KYC Document Updated",
        description: `Document ${status} successfully.`,
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error updating KYC document:', error);
      toast({
        title: "Error",
        description: "Failed to update KYC document.",
        variant: "destructive",
      });
    }
  };

  const handleTicketResponse = async (ticketId: string, response: string, newStatus: string = 'in_progress') => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({
          admin_response: response,
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', ticketId);

      if (error) throw error;

      toast({
        title: "Ticket Updated",
        description: "Support ticket response sent successfully.",
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error updating support ticket:', error);
      toast({
        title: "Error",
        description: "Failed to update support ticket.",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'completed':
      case 'resolved':
      case 'active': 
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'in_progress':
      case 'open':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
      case 'failed':
      case 'closed':
        return 'bg-red-100 text-red-800';
      default: 
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-blue-100 text-blue-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const updateAccountStatus = async () => {
    if (!selectedAccount || !newAccountStatus) return;

    setIsUpdatingAccount(true);
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ status: newAccountStatus })
        .eq('id', selectedAccount.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Account status updated successfully",
      });

      setSelectedAccount(null);
      setNewAccountStatus("");
      fetchUsers(); // Refresh data
    } catch (error) {
      console.error('Error updating account status:', error);
      toast({
        title: "Error",
        description: "Failed to update account status",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingAccount(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-primary">User Management</h2>
        <p className="text-muted-foreground">Manage users, transactions, and administrative tasks</p>
      </div>

      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="kyc">KYC Approval</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    System Users ({filteredUsers.length})
                  </CardTitle>
                  <CardDescription>Manage user accounts and permissions</CardDescription>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{user.full_name}</p>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                            {user.role}
                          </Badge>
                          <Badge className={getStatusColor(user.status)}>
                            {user.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">${user.total_balance.toFixed(2)}</p>
                      <p className="text-sm text-muted-foreground">
                        {user.account_count} account{user.account_count !== 1 ? 's' : ''}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button variant="outline" size="sm">
                          <Lock className="h-4 w-4 mr-1" />
                          Freeze
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Account Management ({accounts.length} accounts)
              </CardTitle>
              <CardDescription>Manage user accounts and their statuses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{account.profiles?.full_name}</p>
                      <p className="text-sm text-muted-foreground">{account.profiles?.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="capitalize">
                          {account.account_type}
                        </Badge>
                        <span className="text-sm font-mono">{account.account_number}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">${account.balance?.toFixed(2) || '0.00'}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge 
                          variant={
                            account.status === 'active' ? 'default' : 
                            account.status === 'frozen' ? 'destructive' : 
                            'secondary'
                          }
                          className="capitalize"
                        >
                          {account.status}
                        </Badge>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedAccount(account);
                                setNewAccountStatus(account.status);
                              }}
                            >
                              Edit Status
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Update Account Status</DialogTitle>
                              <DialogDescription>
                                Change the status for account {account.account_number}
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div>
                                <p className="text-sm font-medium mb-2">Current Status: {account.status}</p>
                                <Select value={newAccountStatus} onValueChange={setNewAccountStatus}>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select new status" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                    <SelectItem value="frozen">Frozen</SelectItem>
                                    <SelectItem value="dormant">Dormant</SelectItem>
                                    <SelectItem value="awaiting_initial_deposit">Awaiting Initial Deposit</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <Button 
                                onClick={updateAccountStatus} 
                                disabled={isUpdatingAccount}
                                className="w-full"
                              >
                                {isUpdatingAccount ? "Updating..." : "Update Status"}
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Recent Transactions ({transactions.length})
              </CardTitle>
              <CardDescription>Monitor and review system transactions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions.slice(0, 20).map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {transaction.user_name} • {transaction.account_number}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(transaction.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-semibold ${
                        transaction.transaction_type === 'deposit' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {transaction.transaction_type === 'deposit' ? '+' : '-'}${transaction.amount.toFixed(2)}
                      </p>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kyc" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                KYC Document Review ({kycDocuments.filter(d => d.verification_status === 'pending').length} pending)
              </CardTitle>
              <CardDescription>Review and approve user verification documents</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {kycDocuments.map((document) => (
                  <div
                    key={document.id}
                    className="border rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{document.user_name}</p>
                        <p className="text-sm text-muted-foreground">{document.user_email}</p>
                        <p className="text-sm mt-1">
                          Document: <span className="font-medium">{document.document_type}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Uploaded: {new Date(document.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(document.verification_status)}>
                          {document.verification_status}
                        </Badge>
                        {document.verification_status === 'pending' && (
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              onClick={() => handleKycApproval(document.id, 'approved')}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleKycApproval(document.id, 'rejected', 'Document quality insufficient')}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    {document.admin_notes && (
                      <div className="mt-3 p-3 bg-muted rounded">
                        <p className="text-sm font-medium">Admin Notes:</p>
                        <p className="text-sm text-muted-foreground">{document.admin_notes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="support" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Support Tickets ({supportTickets.filter(t => t.status === 'open').length} open)
              </CardTitle>
              <CardDescription>Manage customer support requests</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {supportTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="border rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium">{ticket.subject}</p>
                        <p className="text-sm text-muted-foreground">
                          {ticket.user_name} • {ticket.user_email}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={getStatusColor(ticket.status)}>
                            {ticket.status}
                          </Badge>
                          <Badge className={getPriorityColor(ticket.priority)}>
                            {ticket.priority}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    
                    <div className="bg-muted p-3 rounded mb-3">
                      <p className="text-sm">{ticket.message}</p>
                    </div>

                    {ticket.admin_response ? (
                      <div className="bg-blue-50 p-3 rounded border-l-4 border-blue-500">
                        <p className="text-sm font-medium text-blue-900">Admin Response:</p>
                        <p className="text-sm text-blue-800">{ticket.admin_response}</p>
                      </div>
                    ) : ticket.status === 'open' && (
                      <div className="space-y-2">
                        <Textarea
                          placeholder="Type your response..."
                          id={`response-${ticket.id}`}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              const textarea = document.getElementById(`response-${ticket.id}`) as HTMLTextAreaElement;
                              handleTicketResponse(ticket.id, textarea.value, 'resolved');
                            }}
                          >
                            Resolve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const textarea = document.getElementById(`response-${ticket.id}`) as HTMLTextAreaElement;
                              handleTicketResponse(ticket.id, textarea.value, 'in_progress');
                            }}
                          >
                            Respond
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};