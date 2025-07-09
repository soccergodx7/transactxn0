import { useState, useEffect, useMemo, useCallback } from "react";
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

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
  account_count: number;
  total_balance: number;
  status: string;
  account_locked?: boolean;
  phone?: string;
  address?: string;
  date_of_birth?: string;
}

interface PaginatedUserData {
  users: AdminUser[];
  total_count: number;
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
  reference_number: string;
}

interface AdminAccount {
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

interface AdminLoan {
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

interface AdminLoanApplication {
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
  const { user } = useAuth();
  
  // User management state (optimized)
  const [userData, setUserData] = useState<PaginatedUserData>({ users: [], total_count: 0 });
  const [currentPage, setCurrentPage] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const PAGE_SIZE = 25;
  
  // Other data states
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loans, setLoans] = useState<AdminLoan[]>([]);
  const [loanApplications, setLoanApplications] = useState<AdminLoanApplication[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [kycDocuments, setKycDocuments] = useState<AdminKYCDocument[]>([]);
  const [supportTickets, setSupportTickets] = useState<AdminSupportTicket[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(true);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [loansLoading, setLoansLoading] = useState(false);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [kycLoading, setKycLoading] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);
  
  // Dialog states
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<AdminAccount | null>(null);
  const [selectedLoanApplication, setSelectedLoanApplication] = useState<AdminLoanApplication | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<AdminSupportTicket | null>(null);
  
  // Form states
  const [adminNotes, setAdminNotes] = useState('');
  const [ticketResponse, setTicketResponse] = useState("");

  // Debounced search function
  const debouncedSearch = useMemo(() => {
    let timeoutId: NodeJS.Timeout;
    return (term: string) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setCurrentPage(0);
        fetchUsers(0, term);
      }, 300);
    };
  }, []);

  const fetchUsers = useCallback(async (page: number = 0, search: string = "") => {
    try {
      setLoading(true);
      
      // Use optimized database function with pagination
      const { data, error } = await supabase.rpc('get_admin_users_paginated', {
        p_offset: page * PAGE_SIZE,
        p_limit: PAGE_SIZE,
        p_search: search || null
      });

      if (error) throw error;

      setUserData((data as unknown as PaginatedUserData) || { users: [], total_count: 0 });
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
  }, [toast, PAGE_SIZE]);

  const fetchAccounts = useCallback(async () => {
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
  }, [toast]);

  const fetchLoans = useCallback(async () => {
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
  }, [toast]);

  const fetchTransactions = useCallback(async () => {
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
  }, [toast]);

  const fetchKYC = useCallback(async () => {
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
  }, [toast]);

  const fetchSupport = useCallback(async () => {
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
  }, [toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    debouncedSearch(searchTerm);
  }, [searchTerm, debouncedSearch]);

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

      fetchUsers(currentPage, searchTerm);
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

  const totalPages = Math.ceil(userData.total_count / PAGE_SIZE);

  const LoadingSkeleton = () => (
    <Card>
      <CardContent className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold">User Management</h2>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="loans">Loans</TabsTrigger>
          <TabsTrigger value="remittances">Remittances</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="kyc">KYC</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                User Management
              </CardTitle>
              <CardDescription>
                Manage user accounts and permissions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Search and Controls */}
              <div className="flex gap-4 items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">{userData.total_count} total users</Badge>
                </div>
                
                <div className="flex gap-3 items-center">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search users..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
                </div>
              </div>

              {/* Users List */}
              {loading && userData.users.length === 0 ? (
                <LoadingSkeleton />
              ) : (
                <div className="space-y-4">
                  {userData.users.map((user) => (
                    <Card key={user.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <h3 className="font-medium">{user.full_name}</h3>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                              <p className="text-xs text-muted-foreground">
                                {user.account_count} accounts • ${formatAmount(user.total_balance)} total
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(user.status)}>
                              {user.status}
                            </Badge>
                            
                            <Button
                              variant={user.account_locked ? "destructive" : "outline"}
                              size="sm"
                              onClick={() => handleUserStatusToggle(user.id, user.account_locked || false)}
                            >
                              {user.account_locked ? (
                                <>
                                  <UserX className="h-4 w-4 mr-1" />
                                  Unfreeze
                                </>
                              ) : (
                                <>
                                  <UserX className="h-4 w-4 mr-1" />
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newPage = currentPage - 1;
                      setCurrentPage(newPage);
                      fetchUsers(newPage, searchTerm);
                    }}
                    disabled={currentPage === 0}
                  >
                    Previous
                  </Button>
                  
                  <span className="text-sm text-muted-foreground">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newPage = currentPage + 1;
                      setCurrentPage(newPage);
                      fetchUsers(newPage, searchTerm);
                    }}
                    disabled={currentPage >= totalPages - 1}
                  >
                    Next
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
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
                Manage all user accounts and balances
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={fetchAccounts} 
                className="mb-4"
                disabled={accountsLoading}
              >
                {accountsLoading ? "Loading..." : "Load Accounts"}
              </Button>
              
              {accountsLoading ? (
                <LoadingSkeleton />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Account Number</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Balance</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {accounts.map((account) => (
                        <TableRow key={account.id}>
                          <TableCell className="font-mono">{account.account_number}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{account.profiles.full_name}</div>
                              <div className="text-sm text-muted-foreground">{account.profiles.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>{account.account_type}</TableCell>
                          <TableCell className="font-medium">${formatAmount(account.balance)}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(account.status)}>
                              {account.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Select onValueChange={(value) => handleAccountStatusUpdate(account.id, value)}>
                              <SelectTrigger className="w-32">
                                <SelectValue placeholder="Update" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="suspended">Suspended</SelectItem>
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
            </CardContent>
          </Card>
        </TabsContent>

        {/* Loans Tab */}
        <TabsContent value="loans">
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
              <Button 
                onClick={fetchLoans} 
                className="mb-4"
                disabled={loansLoading}
              >
                {loansLoading ? "Loading..." : "Load Loans"}
              </Button>
              
              {loansLoading ? (
                <LoadingSkeleton />
              ) : (
                <Tabs defaultValue="applications" className="space-y-4">
                  <TabsList>
                    <TabsTrigger value="applications">Applications ({loanApplications.length})</TabsTrigger>
                    <TabsTrigger value="active">Active Loans ({loans.length})</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="applications">
                    <div className="space-y-4">
                      {loanApplications.map((application) => (
                        <Card key={application.id}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <h3 className="font-medium">{application.profiles?.full_name}</h3>
                                <p className="text-sm text-muted-foreground">{application.profiles?.email}</p>
                                <p className="text-sm">
                                  {application.loan_type} • ${formatAmount(application.requested_amount)}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <Badge className={getStatusColor(application.status)}>
                                  {application.status}
                                </Badge>
                                {application.status === 'pending' && (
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
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="active">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Borrower</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Principal</TableHead>
                            <TableHead>Remaining</TableHead>
                            <TableHead>Rate</TableHead>
                            <TableHead>Status</TableHead>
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
                              <TableCell>{loan.loan_type}</TableCell>
                              <TableCell>${formatAmount(loan.principal_amount)}</TableCell>
                              <TableCell>${formatAmount(loan.remaining_balance)}</TableCell>
                              <TableCell>{loan.interest_rate}%</TableCell>
                              <TableCell>
                                <Badge className={getStatusColor(loan.status)}>
                                  {loan.status}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>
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
              <Button 
                onClick={fetchTransactions} 
                className="mb-4"
                disabled={transactionsLoading}
              >
                {transactionsLoading ? "Loading..." : "Load Transactions"}
              </Button>
              
              {transactionsLoading ? (
                <LoadingSkeleton />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell>
                            <Badge className={getStatusColor(transaction.transaction_type)}>
                              {transaction.transaction_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{transaction.user_name}</div>
                              <div className="text-sm text-muted-foreground">{transaction.account_number}</div>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">${formatAmount(transaction.amount)}</TableCell>
                          <TableCell className="max-w-xs truncate">{transaction.description}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(transaction.status)}>
                              {transaction.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(transaction.created_at).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* KYC Tab */}
        <TabsContent value="kyc">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                KYC Management
              </CardTitle>
              <CardDescription>
                Review and manage KYC document verifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={fetchKYC} 
                className="mb-4"
                disabled={kycLoading}
              >
                {kycLoading ? "Loading..." : "Load KYC Documents"}
              </Button>
              
              {kycLoading ? (
                <LoadingSkeleton />
              ) : (
                <div className="space-y-4">
                  {kycDocuments.map((kyc) => (
                    <Card key={kyc.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-medium">{kyc.user_name}</h3>
                            <p className="text-sm text-muted-foreground">{kyc.user_email}</p>
                            <p className="text-sm">{kyc.document_type}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={getStatusColor(kyc.verification_status)}>
                              {kyc.verification_status}
                            </Badge>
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
                        </div>
                        {kyc.admin_notes && (
                          <div className="mt-2 p-2 bg-muted rounded">
                            <p className="text-sm text-muted-foreground">Admin Notes:</p>
                            <p className="text-sm">{kyc.admin_notes}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Support Tab */}
        <TabsContent value="support">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Support Management
              </CardTitle>
              <CardDescription>
                Manage customer support tickets and responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={fetchSupport} 
                className="mb-4"
                disabled={supportLoading}
              >
                {supportLoading ? "Loading..." : "Load Support Tickets"}
              </Button>
              
              {supportLoading ? (
                <LoadingSkeleton />
              ) : (
                <div className="space-y-4">
                  {supportTickets.map((ticket) => (
                    <Card key={ticket.id}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-medium">{ticket.subject}</h3>
                              <Badge className={getStatusColor(ticket.status)}>
                                {ticket.status}
                              </Badge>
                              <Badge className={getPriorityColor(ticket.priority)}>
                                {ticket.priority}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{ticket.user_name} - {ticket.user_email}</p>
                            <p className="text-sm mt-2">{ticket.message}</p>
                            {ticket.admin_response && (
                              <div className="mt-2 p-2 bg-muted rounded">
                                <p className="text-sm text-muted-foreground">Admin Response:</p>
                                <p className="text-sm">{ticket.admin_response}</p>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {ticket.status !== 'closed' && (
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button 
                                    size="sm" 
                                    onClick={() => setSelectedTicket(ticket)}
                                  >
                                    Respond
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Respond to Support Ticket</DialogTitle>
                                    <DialogDescription>
                                      Ticket from {selectedTicket?.user_name}
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div>
                                      <Label htmlFor="ticketResponse">Response</Label>
                                      <Textarea
                                        id="ticketResponse"
                                        value={ticketResponse}
                                        onChange={(e) => setTicketResponse(e.target.value)}
                                        placeholder="Enter your response..."
                                      />
                                    </div>
                                    <div className="flex gap-2">
                                      <Button
                                        onClick={() => selectedTicket && handleTicketResponse(selectedTicket.id, ticketResponse, 'resolved')}
                                        className="flex-1"
                                      >
                                        Send & Close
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
                        </div>
                      </CardContent>
                    </Card>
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
