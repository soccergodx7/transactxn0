
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatAmount } from "@/lib/utils";
import { 
  Users, 
  Search, 
  Shield, 
  Lock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Eye,
  EyeOff,
  UserX,
  DollarSign,
  MessageSquare,
  FileText,
  Globe,
  Trash2,
  Plus,
  CreditCard,
  Activity,
  Check,
  X,
  Clock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { AdminForeignRemittances } from "@/components/admin/AdminForeignRemittances";

interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
  account_locked?: boolean;
  phone?: string;
  address?: string;
  date_of_birth?: string;
}

interface Account {
  id: string;
  account_number: string;
  account_type: string;
  balance: number;
  status: string;
  created_at: string;
  user_id: string;
  profiles: {
    full_name: string;
    email: string;
  };
}

interface Loan {
  id: string;
  user_id: string;
  loan_type: string;
  principal_amount: number;
  interest_rate: number;
  term_months: number;
  remaining_balance: number;
  status: string;
  created_at: string;
  profiles?: {
    full_name: string;
    email: string;
  };
}

interface LoanApplication {
  id: string;
  user_id: string;
  loan_type: string;
  requested_amount: number;
  status: string;
  created_at: string;
  employment_status?: string;
  monthly_income?: number;
  admin_notes?: string;
  profiles?: {
    full_name: string;
    email: string;
  };
}

interface Transaction {
  id: string;
  amount: number;
  transaction_type: string;
  description: string;
  status: string;
  created_at: string;
  user_name: string;
  account_number: string;
  reference_number: string;
}

interface KYCDocument {
  id: string;
  user_name: string;
  user_email: string;
  document_type: string;
  verification_status: string;
  uploaded_at: string;
  admin_notes?: string;
}

interface SupportTicket {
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
  const { user } = useAuth();
  
  // State
  const [users, setUsers] = useState<User[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [kycDocuments, setKycDocuments] = useState<KYCDocument[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [loansLoading, setLoansLoading] = useState(false);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [kycLoading, setKycLoading] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);
  
  // Dialog states
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [selectedLoanApplication, setSelectedLoanApplication] = useState<LoanApplication | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  
  // Form states
  const [searchTerm, setSearchTerm] = useState("");
  const [adminNotes, setAdminNotes] = useState('');
  const [ticketResponse, setTicketResponse] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to load users. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      setAccountsLoading(true);
      
      const { data, error } = await supabase
        .from('accounts')
        .select(`
          *,
          profiles!inner(full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      toast({
        title: "Error",
        description: "Failed to load accounts.",
        variant: "destructive",
      });
    } finally {
      setAccountsLoading(false);
    }
  };

  const fetchLoans = async () => {
    try {
      setLoansLoading(true);
      
      // Fetch both loans and loan applications
      const [loansResult, applicationsResult] = await Promise.all([
        supabase
          .from('loans')
          .select(`
            *,
            profiles!loans_user_id_fkey(full_name, email)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('loan_applications')
          .select(`
            *,
            profiles!loan_applications_user_id_fkey(full_name, email)
          `)
          .order('created_at', { ascending: false })
      ]);

      if (loansResult.error) throw loansResult.error;
      if (applicationsResult.error) throw applicationsResult.error;

      setLoans(loansResult.data || []);
      setLoanApplications(applicationsResult.data || []);
    } catch (error) {
      console.error('Error fetching loans:', error);
      toast({
        title: "Error",
        description: "Failed to load loans.",
        variant: "destructive",
      });
    } finally {
      setLoansLoading(false);
    }
  };

  const fetchTransactions = async () => {
    try {
      setTransactionsLoading(true);
      
      const { data, error } = await supabase
        .from('transactions')
        .select(`
          id,
          amount,
          transaction_type,
          description,
          status,
          created_at,
          reference_number,
          accounts!inner(
            account_number,
            profiles!inner(full_name)
          )
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      const processedTransactions = (data || []).map(t => ({
        ...t,
        user_name: t.accounts?.profiles?.full_name || 'Unknown',
        account_number: t.accounts?.account_number || 'Unknown'
      }));
      
      setTransactions(processedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast({
        title: "Error",
        description: "Failed to load transactions.",
        variant: "destructive",
      });
    } finally {
      setTransactionsLoading(false);
    }
  };

  const fetchKYC = async () => {
    try {
      setKycLoading(true);
      
      const { data, error } = await supabase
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

      if (error) throw error;

      const processedKyc = (data || []).map(k => ({
        ...k,
        user_name: k.profiles?.full_name || 'Unknown',
        user_email: k.profiles?.email || 'Unknown'
      }));
      
      setKycDocuments(processedKyc);
    } catch (error) {
      console.error('Error fetching KYC documents:', error);
      toast({
        title: "Error",
        description: "Failed to load KYC documents.",
        variant: "destructive",
      });
    } finally {
      setKycLoading(false);
    }
  };

  const fetchSupport = async () => {
    try {
      setSupportLoading(true);
      
      const { data, error } = await supabase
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

      if (error) throw error;

      const processedTickets = (data || []).map(t => ({
        ...t,
        user_name: t.profiles?.full_name || 'Unknown',
        user_email: t.profiles?.email || 'Unknown'
      }));
      
      setSupportTickets(processedTickets);
    } catch (error) {
      console.error('Error fetching support tickets:', error);
      toast({
        title: "Error",
        description: "Failed to load support tickets.",
        variant: "destructive",
      });
    } finally {
      setSupportLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUserStatusToggle = async (userId: string, currentlyLocked: boolean) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ account_locked: !currentlyLocked })
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `User account ${!currentlyLocked ? 'frozen' : 'unfrozen'} successfully`,
      });

      fetchUsers();
    } catch (error) {
      console.error('Error updating user status:', error);
      toast({
        title: "Error",
        description: "Failed to update user status",
        variant: "destructive",
      });
    }
  };

  const handleAccountStatusUpdate = async (accountId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ status: newStatus })
        .eq('id', accountId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Account status updated successfully",
      });

      fetchAccounts();
    } catch (error) {
      console.error('Error updating account status:', error);
      toast({
        title: "Error",
        description: "Failed to update account status",
        variant: "destructive",
      });
    }
  };

  const handleLoanApplicationDecision = async (applicationId: string, decision: 'approve' | 'deny', notes: string = '') => {
    try {
      const { error } = await supabase
        .from('loan_applications')
        .update({
          status: decision === 'approve' ? 'approved' : 'denied',
          admin_notes: notes,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Loan application ${decision}d successfully`,
      });

      fetchLoans();
      setSelectedLoanApplication(null);
      setAdminNotes('');
    } catch (error) {
      console.error('Error updating loan application:', error);
      toast({
        title: "Error",
        description: "Failed to update loan application",
        variant: "destructive",
      });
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
        title: "Success",
        description: `KYC document ${status} successfully`,
      });

      fetchKYC();
    } catch (error) {
      console.error('Error updating KYC document:', error);
      toast({
        title: "Error",
        description: "Failed to update KYC document",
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
        title: "Success",
        description: "Support ticket response sent successfully",
      });

      fetchSupport();
      setSelectedTicket(null);
      setTicketResponse("");
    } catch (error) {
      console.error('Error updating support ticket:', error);
      toast({
        title: "Error",
        description: "Failed to update support ticket",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'open':
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'frozen':
      case 'rejected':
      case 'failed':
      case 'closed':
        return 'bg-red-100 text-red-800';
      case 'suspended':
        return 'bg-orange-100 text-orange-800';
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

  const filteredUsers = users.filter(user =>
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">User Management</h1>
          </div>
          <p className="text-muted-foreground">
            Manage user accounts, permissions, and system access
          </p>
        </div>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Users</span>
          </TabsTrigger>
          <TabsTrigger value="accounts" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            <span className="hidden sm:inline">Accounts</span>
          </TabsTrigger>
          <TabsTrigger value="loans" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Loans</span>
          </TabsTrigger>
          <TabsTrigger value="remittances" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">Remittances</span>
          </TabsTrigger>
          <TabsTrigger value="transactions" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Transactions</span>
          </TabsTrigger>
          <TabsTrigger value="kyc" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">KYC</span>
          </TabsTrigger>
          <TabsTrigger value="support" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Support</span>
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">System Users</CardTitle>
                    <CardDescription>
                      Manage user accounts and access permissions
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="text-sm">
                    {users.length} total users
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search Bar */}
                <div className="flex gap-4 items-center">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </div>

                {/* Users List */}
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filteredUsers.map((user) => (
                      <Card key={user.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-4">
                              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                <Users className="h-6 w-6 text-primary" />
                              </div>
                              <div className="space-y-1">
                                <h3 className="font-semibold text-lg">{user.full_name}</h3>
                                <p className="text-muted-foreground">{user.email}</p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="capitalize">
                                    {user.role}
                                  </Badge>
                                  <Badge className={user.account_locked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                                    {user.account_locked ? 'Frozen' : 'Active'}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  Joined {new Date(user.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUser(user)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              <Button
                                variant={user.account_locked ? "default" : "destructive"}
                                size="sm"
                                onClick={() => handleUserStatusToggle(user.id, user.account_locked || false)}
                              >
                                {user.account_locked ? (
                                  <>
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Unfreeze
                                  </>
                                ) : (
                                  <>
                                    <Lock className="h-4 w-4 mr-1" />
                                    Freeze
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Accounts Tab */}
        <TabsContent value="accounts">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Account Management
              </CardTitle>
              <CardDescription>
                View and manage all user accounts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  onClick={fetchAccounts}
                  disabled={accountsLoading}
                >
                  {accountsLoading ? "Loading..." : "Load Accounts"}
                </Button>
                
                {accountsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Account Number</TableHead>
                          <TableHead>Account Holder</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Balance</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {accounts.map((account) => (
                          <TableRow key={account.id}>
                            <TableCell className="font-mono text-sm">
                              {account.account_number}
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{account.profiles.full_name}</div>
                                <div className="text-sm text-muted-foreground">{account.profiles.email}</div>
                              </div>
                            </TableCell>
                            <TableCell className="capitalize">{account.account_type}</TableCell>
                            <TableCell className="font-medium">
                              ${formatAmount(account.balance)}
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(account.status)}>
                                {account.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(account.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Select onValueChange={(value) => handleAccountStatusUpdate(account.id, value)}>
                                <SelectTrigger className="w-32">
                                  <SelectValue placeholder="Update" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="frozen">Frozen</SelectItem>
                                  <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                              </Select>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Loans Tab */}
        <TabsContent value="loans">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Loan Management
                </CardTitle>
                <CardDescription>
                  Review loan applications and manage active loans
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button 
                    onClick={fetchLoans}
                    disabled={loansLoading}
                  >
                    {loansLoading ? "Loading..." : "Load Loans"}
                  </Button>
                  
                  {loansLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                  ) : (
                    <Tabs defaultValue="applications" className="space-y-4">
                      <TabsList>
                        <TabsTrigger value="applications">
                          Loan Applications ({loanApplications.length})
                        </TabsTrigger>
                        <TabsTrigger value="active">
                          Active Loans ({loans.length})
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="applications">
                        <div className="space-y-4">
                          {loanApplications.map((application) => (
                            <Card key={application.id}>
                              <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                  <div className="space-y-2">
                                    <h3 className="font-semibold text-lg">
                                      {application.profiles?.full_name}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                      {application.profiles?.email}
                                    </p>
                                    <div className="flex items-center gap-4">
                                      <Badge variant="outline" className="capitalize">
                                        {application.loan_type}
                                      </Badge>
                                      <span className="font-medium">
                                        ${formatAmount(application.requested_amount)}
                                      </span>
                                      <Badge className={getStatusColor(application.status)}>
                                        {application.status}
                                      </Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                      Applied {new Date(application.created_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                  
                                  {application.status === 'pending' && (
                                    <div className="flex gap-2">
                                      <Dialog>
                                        <DialogTrigger asChild>
                                          <Button 
                                            size="sm" 
                                            onClick={() => setSelectedLoanApplication(application)}
                                          >
                                            Review
                                          </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                          <DialogHeader>
                                            <DialogTitle>Review Loan Application</DialogTitle>
                                            <DialogDescription>
                                              Application for {selectedLoanApplication?.profiles?.full_name}
                                            </DialogDescription>
                                          </DialogHeader>
                                          <div className="space-y-4">
                                            <div>
                                              <Label htmlFor="adminNotes">Admin Notes</Label>
                                              <Textarea
                                                id="adminNotes"
                                                value={adminNotes}
                                                onChange={(e) => setAdminNotes(e.target.value)}
                                                placeholder="Add notes for approval/rejection..."
                                              />
                                            </div>
                                            <div className="flex gap-2">
                                              <Button
                                                onClick={() => selectedLoanApplication && handleLoanApplicationDecision(selectedLoanApplication.id, 'approve', adminNotes)}
                                                className="flex-1"
                                              >
                                                <Check className="h-4 w-4 mr-1" />
                                                Approve
                                              </Button>
                                              <Button
                                                variant="destructive"
                                                onClick={() => selectedLoanApplication && handleLoanApplicationDecision(selectedLoanApplication.id, 'deny', adminNotes)}
                                                className="flex-1"
                                              >
                                                <X className="h-4 w-4 mr-1" />
                                                Deny
                                              </Button>
                                            </div>
                                          </div>
                                        </DialogContent>
                                      </Dialog>
                                    </div>
                                  )}
                                </div>
                              </CardContent>
                            </Card>
                          ))}
                        </div>
                      </TabsContent>
                      
                      <TabsContent value="active">
                        <div className="rounded-md border">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Borrower</TableHead>
                                <TableHead>Loan Type</TableHead>
                                <TableHead>Principal</TableHead>
                                <TableHead>Remaining</TableHead>
                                <TableHead>Interest Rate</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Created</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {loans.map((loan) => (
                                <TableRow key={loan.id}>
                                  <TableCell>
                                    <div>
                                      <div className="font-medium">{loan.profiles?.full_name}</div>
                                      <div className="text-sm text-muted-foreground">{loan.profiles?.email}</div>
                                    </div>
                                  </TableCell>
                                  <TableCell className="capitalize">{loan.loan_type}</TableCell>
                                  <TableCell>${formatAmount(loan.principal_amount)}</TableCell>
                                  <TableCell>${formatAmount(loan.remaining_balance)}</TableCell>
                                  <TableCell>{loan.interest_rate}%</TableCell>
                                  <TableCell>
                                    <Badge className={getStatusColor(loan.status)}>
                                      {loan.status}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    {new Date(loan.created_at).toLocaleDateString()}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </TabsContent>
                    </Tabs>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Remittances Tab */}
        <TabsContent value="remittances">
          <AdminForeignRemittances />
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Transaction Management
              </CardTitle>
              <CardDescription>
                Monitor all system transactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  onClick={fetchTransactions}
                  disabled={transactionsLoading}
                >
                  {transactionsLoading ? "Loading..." : "Load Transactions"}
                </Button>
                
                {transactionsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>User</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Reference</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions.map((transaction) => (
                          <TableRow key={transaction.id}>
                            <TableCell>
                              <Badge variant="outline" className="capitalize">
                                {transaction.transaction_type}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{transaction.user_name}</div>
                                <div className="text-sm text-muted-foreground font-mono">
                                  {transaction.account_number}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">
                              ${formatAmount(transaction.amount)}
                            </TableCell>
                            <TableCell className="max-w-xs truncate">
                              {transaction.description}
                            </TableCell>
                            <TableCell>
                              <Badge className={getStatusColor(transaction.status)}>
                                {transaction.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(transaction.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {transaction.reference_number}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* KYC Tab */}
        <TabsContent value="kyc">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                KYC Document Management
              </CardTitle>
              <CardDescription>
                Review and manage Know Your Customer documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  onClick={fetchKYC}
                  disabled={kycLoading}
                >
                  {kycLoading ? "Loading..." : "Load KYC Documents"}
                </Button>
                
                {kycLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {kycDocuments.map((kyc) => (
                      <Card key={kyc.id}>
                        <CardContent className="p-6">
                          <div className="flex items-center justify-between">
                            <div className="space-y-2">
                              <h3 className="font-semibold text-lg">{kyc.user_name}</h3>
                              <p className="text-sm text-muted-foreground">{kyc.user_email}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="capitalize">
                                  {kyc.document_type?.replace('_', ' ')}
                                </Badge>
                                <Badge className={getStatusColor(kyc.verification_status)}>
                                  {kyc.verification_status}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                Uploaded {new Date(kyc.uploaded_at).toLocaleDateString()}
                              </p>
                            </div>
                            
                            {kyc.verification_status === 'pending' && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleKycApproval(kyc.id, 'approved')}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleKycApproval(kyc.id, 'rejected')}
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                          
                          {kyc.admin_notes && (
                            <div className="mt-4 p-3 bg-muted rounded-lg">
                              <p className="text-sm font-medium text-muted-foreground mb-1">Admin Notes:</p>
                              <p className="text-sm">{kyc.admin_notes}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Support Ticket Management
              </CardTitle>
              <CardDescription>
                Manage customer support requests and responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button 
                  onClick={fetchSupport}
                  disabled={supportLoading}
                >
                  {supportLoading ? "Loading..." : "Load Support Tickets"}
                </Button>
                
                {supportLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {supportTickets.map((ticket) => (
                      <Card key={ticket.id}>
                        <CardContent className="p-6">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                                  <Badge className={getStatusColor(ticket.status)}>
                                    {ticket.status}
                                  </Badge>
                                  <Badge className={getPriorityColor(ticket.priority)}>
                                    {ticket.priority}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {ticket.user_name} - {ticket.user_email}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  Created {new Date(ticket.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              
                              {ticket.status !== 'closed' && (
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button 
                                      size="sm" 
                                      onClick={() => setSelectedTicket(ticket)}
                                    >
                                      <MessageSquare className="h-4 w-4 mr-1" />
                                      Respond
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>Respond to Support Ticket</DialogTitle>
                                      <DialogDescription>
                                        Ticket from {selectedTicket?.user_name}
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      <div className="p-4 bg-muted rounded-lg">
                                        <p className="text-sm font-medium mb-2">Original Message:</p>
                                        <p className="text-sm">{selectedTicket?.message}</p>
                                      </div>
                                      <div>
                                        <Label htmlFor="ticketResponse">Your Response</Label>
                                        <Textarea
                                          id="ticketResponse"
                                          value={ticketResponse}
                                          onChange={(e) => setTicketResponse(e.target.value)}
                                          placeholder="Enter your response..."
                                          rows={4}
                                        />
                                      </div>
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => selectedTicket && handleTicketResponse(selectedTicket.id, ticketResponse, 'resolved')}
                                          className="flex-1"
                                        >
                                          Send & Close Ticket
                                        </Button>
                                        <Button
                                          variant="outline"
                                          onClick={() => selectedTicket && handleTicketResponse(selectedTicket.id, ticketResponse, 'in_progress')}
                                          className="flex-1"
                                        >
                                          Send & Keep Open
                                        </Button>
                                      </div>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </div>
                            
                            <div className="p-4 bg-muted/50 rounded-lg">
                              <p className="text-sm font-medium mb-2">Customer Message:</p>
                              <p className="text-sm">{ticket.message}</p>
                            </div>
                            
                            {ticket.admin_response && (
                              <div className="p-4 bg-primary/5 rounded-lg border-l-4 border-primary">
                                <p className="text-sm font-medium mb-2">Admin Response:</p>
                                <p className="text-sm">{ticket.admin_response}</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
