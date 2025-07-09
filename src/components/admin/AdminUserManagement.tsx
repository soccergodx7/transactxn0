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
  Trash2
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
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [kycDocuments, setKycDocuments] = useState<AdminKYCDocument[]>([]);
  const [supportTickets, setSupportTickets] = useState<AdminSupportTicket[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [loanApplications, setLoanApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [newAccountStatus, setNewAccountStatus] = useState("");
  const [isUpdatingAccount, setIsUpdatingAccount] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [showApplicationDialog, setShowApplicationDialog] = useState(false);
  const [applicationDecision, setApplicationDecision] = useState<'approve' | 'deny' | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [showAddAccountDialog, setShowAddAccountDialog] = useState(false);
  const [selectedUserForAccount, setSelectedUserForAccount] = useState<AdminUser | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    dateOfBirth: '',
    streetAddress: '',
    aptSuite: '',
    city: '',
    zipCode: '',
    stateRegion: '',
    country: '',
    currency: 'USD',
    accountType: 'checking',
    customAccountType: '',
    initialBalance: '0',
    nextOfKin: {
      fullName: '',
      phoneNumber: '',
      email: '',
      relationship: ''
    }
  });
  const [newAccountForm, setNewAccountForm] = useState({
    accountType: 'checking',
    customAccountType: '',
    initialBalance: '0',
    currency: 'USD'
  });
  const [showUserDialog, setShowUserDialog] = useState(false);
  const [selectedUserForView, setSelectedUserForView] = useState<AdminUser | null>(null);
  const [showFreezeDialog, setShowFreezeDialog] = useState(false);
  const [selectedUserForFreeze, setSelectedUserForFreeze] = useState<AdminUser | null>(null);
  const [freezeReason, setFreezeReason] = useState('');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketResponse, setTicketResponse] = useState("");
  const [loanToApprove, setLoanToApprove] = useState<any>(null);
  const [userAccounts, setUserAccounts] = useState<any[]>([]);
  const [ticketMessages, setTicketMessages] = useState<any[]>([]);
  const [newTicketMessage, setNewTicketMessage] = useState("");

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
          created_at,
          account_locked,
          phone,
          address,
          date_of_birth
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

      // Fetch loan applications
      const { data: loanApplicationsData } = await supabase
        .from('loan_applications')
        .select(`
          *,
          profiles!loan_applications_user_id_fkey(full_name, email)
        `)
        .order('created_at', { ascending: false });

      // Fetch loans
      const { data: loansData } = await supabase
        .from('loans')
        .select(`
          *,
          profiles!loans_user_id_fkey(full_name, email)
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
            status: user.account_locked ? 'frozen' : 'active'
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

      if (loanApplicationsData) {
        const processedLoanApplications = loanApplicationsData.map(la => ({
          ...la,
          user_name: la.profiles?.full_name || 'Unknown',
          user_email: la.profiles?.email || 'Unknown'
        }));
        setLoanApplications(processedLoanApplications);
      }

      if (loansData) {
        const processedLoans = loansData.map(l => ({
          ...l,
          user_name: l.profiles?.full_name || 'Unknown',
          user_email: l.profiles?.email || 'Unknown'
        }));
        setLoans(processedLoans);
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

  const handleCloseTicket = async (ticketId: string) => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({
          status: 'closed',
          updated_at: new Date().toISOString()
        })
        .eq('id', ticketId);

      if (error) throw error;

      toast({
        title: "Ticket Closed",
        description: "Support ticket has been closed successfully.",
      });

      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error closing support ticket:', error);
      toast({
        title: "Error",
        description: "Failed to close support ticket.",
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

  const handleLoanApplicationDecision = async (applicationId: string, decision: 'approve' | 'deny', notes: string = '') => {
    try {
      const application = loanApplications.find(app => app.id === applicationId);
      if (!application) return;

      // Update the application status
      const { error: updateError } = await supabase
        .from('loan_applications')
        .update({
          status: decision === 'approve' ? 'approved' : 'denied',
          admin_notes: notes,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      if (updateError) throw updateError;

      // If approved, create the loan
      if (decision === 'approve') {
        const interestRate = 5.99; // Default rate
        const termMonths = 60; // Default term
        const monthlyPayment = calculateMonthlyPayment(application.requested_amount, interestRate, termMonths);

        const { error: loanError } = await supabase
          .from('loans')
          .insert([{
            user_id: application.user_id,
            application_id: applicationId,
            loan_type: application.loan_type,
            principal_amount: application.requested_amount,
            interest_rate: interestRate,
            term_months: termMonths,
            monthly_payment: monthlyPayment,
            remaining_balance: application.requested_amount,
            status: 'active',
            disbursement_date: new Date().toISOString(),
            maturity_date: new Date(Date.now() + termMonths * 30 * 24 * 60 * 60 * 1000).toISOString()
          }]);

        if (loanError) throw loanError;
      }

      toast({
        title: "Application Updated",
        description: `Loan application ${decision === 'approve' ? 'approved' : 'denied'} successfully.`,
      });

      setSelectedApplication(null);
      setShowApplicationDialog(false);
      setApplicationDecision(null);
      setAdminNotes('');
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error updating loan application:', error);
      toast({
        title: "Error",
        description: "Failed to update loan application.",
        variant: "destructive",
      });
    }
  };

  const handleCreateUser = async () => {
    try {
      const fullName = `${newUserForm.firstName} ${newUserForm.middleName ? newUserForm.middleName + ' ' : ''}${newUserForm.lastName}`.trim();
      
      // Use the provided password or generate a temporary one
      const password = newUserForm.password || Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
      
      // Create auth user using the service role key for admin operations
      const response = await fetch(`https://szmzrrrazerbxmwawhevc.supabase.co/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6bXNycmF6ZXJxeG13YXdoZXZjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTk2MzI2NiwiZXhwIjoyMDY3NTM5MjY2fQ.GG_mgjbJI3eWa-srtbdj-cYMNQ3eDjDZM4G5PQXj4dQ`,
          'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6bXNycmF6ZXJxeG13YXdoZXZjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTk2MzI2NiwiZXhwIjoyMDY3NTM5MjY2fQ.GG_mgjbJI3eWa-srtbdj-cYMNQ3eDjDZM4G5PQXj4dQ'
        },
        body: JSON.stringify({
          email: newUserForm.email,
          password: password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.msg || 'Failed to create user');
      }

      const authData = await response.json();

      // No need to check authError since we're handling the response above

      // Create profile
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          id: authData.id,
          email: newUserForm.email,
          full_name: fullName,
          middle_name: newUserForm.middleName,
          phone: newUserForm.phone,
          date_of_birth: newUserForm.dateOfBirth,
          street_address: newUserForm.streetAddress,
          apt_suite: newUserForm.aptSuite,
          city: newUserForm.city,
          zip_code: newUserForm.zipCode,
          state_region: newUserForm.stateRegion,
          country: newUserForm.country,
          currency: newUserForm.currency,
          role: 'user'
        }]);

      if (profileError) throw profileError;

      // Generate account number
      const accountType = newUserForm.accountType === 'custom' ? newUserForm.customAccountType : newUserForm.accountType;
      const { data: accountNumberData, error: accountNumberError } = await supabase
        .rpc('generate_account_number', { account_type: accountType });

      if (accountNumberError) throw accountNumberError;

      // Create account
      const { error: accountError } = await supabase
        .from('accounts')
        .insert([{
          user_id: authData.id,
          account_type: accountType,
          account_number: accountNumberData,
          balance: parseFloat(newUserForm.initialBalance),
          status: 'active'
        }]);

      if (accountError) throw accountError;

      // Create next of kin if provided
      if (newUserForm.nextOfKin.fullName) {
        const { error: nextOfKinError } = await supabase
          .from('next_of_kin')
          .insert([{
            user_id: authData.id,
            full_name: newUserForm.nextOfKin.fullName,
            phone_number: newUserForm.nextOfKin.phoneNumber,
            email: newUserForm.nextOfKin.email,
            relationship: newUserForm.nextOfKin.relationship || 'Emergency Contact'
          }]);

        if (nextOfKinError) throw nextOfKinError;
      }

      toast({
        title: "User Created",
        description: `User ${fullName} created successfully${newUserForm.password ? '' : ` with temporary password: ${password}`}`,
      });

      setShowCreateUserDialog(false);
      setShowPassword(false);
      setNewUserForm({
        firstName: '',
        middleName: '',
        lastName: '',
        email: '',
        password: '',
        phone: '',
        dateOfBirth: '',
        streetAddress: '',
        aptSuite: '',
        city: '',
        zipCode: '',
        stateRegion: '',
        country: '',
        currency: 'USD',
        accountType: 'checking',
        customAccountType: '',
        initialBalance: '0',
        nextOfKin: {
          fullName: '',
          phoneNumber: '',
          email: '',
          relationship: ''
        }
      });
      fetchData();
    } catch (error) {
      console.error('Error creating user:', error);
      toast({
        title: "Error",
        description: "Failed to create user. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddBankAccount = async () => {
    if (!selectedUserForAccount) return;

    try {
      console.log('Creating account for user:', selectedUserForAccount.id);
      
      const accountType = newAccountForm.accountType === 'custom' ? newAccountForm.customAccountType : newAccountForm.accountType;
      console.log('Account type:', accountType);
      
      // Generate account number
      const { data: accountNumberData, error: accountNumberError } = await supabase
        .rpc('generate_account_number', { account_type: accountType });

      console.log('Account number result:', accountNumberData, accountNumberError);
      if (accountNumberError) {
        console.error('Account number generation error:', accountNumberError);
        throw accountNumberError;
      }

      // Create account
      const { error: accountError } = await supabase
        .from('accounts')
        .insert([{
          user_id: selectedUserForAccount.id,
          account_type: accountType,
          account_number: accountNumberData,
          balance: parseFloat(newAccountForm.initialBalance),
          status: 'active'
        }]);

      console.log('Account creation error:', accountError);
      if (accountError) {
        console.error('Account creation error details:', accountError);
        throw accountError;
      }

      toast({
        title: "Account Added",
        description: `New ${accountType} account created for ${selectedUserForAccount.full_name}`,
      });

      setShowAddAccountDialog(false);
      setSelectedUserForAccount(null);
      setNewAccountForm({
        accountType: 'checking',
        customAccountType: '',
        initialBalance: '0',
        currency: 'USD'
      });
      fetchData();
    } catch (error) {
      console.error('Error adding account:', error);
      toast({
        title: "Error",
        description: `Failed to add account: ${error.message || 'Please try again.'}`,
        variant: "destructive",
      });
    }
  };

  const calculateMonthlyPayment = (principal: number, annualRate: number, termMonths: number): number => {
    const monthlyRate = annualRate / 100 / 12;
    return (principal * monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / 
           (Math.pow(1 + monthlyRate, termMonths) - 1);
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;

    try {
      // Delete user and all associated data
      const { error } = await supabase.auth.admin.deleteUser(deletingUser.id);
      
      if (error) throw error;

      toast({ title: "Success", description: "User deleted successfully" });
      setShowDeleteDialog(false);
      setDeletingUser(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({ title: "Error", description: "Failed to delete user", variant: "destructive" });
    }
  };

  const handleFreezeUser = async () => {
    if (!selectedUserForFreeze) return;

    try {
      // Update user profile to set account_locked
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ account_locked: true })
        .eq('id', selectedUserForFreeze.id);

      if (profileError) throw profileError;

      // Update user_security table with freeze reason
      const { error: securityError } = await supabase
        .from('user_security')
        .upsert({
          user_id: selectedUserForFreeze.id,
          account_locked: true,
          login_attempts: 0
        });

      if (securityError) throw securityError;

      toast({ title: "Success", description: "User account frozen successfully" });
      setShowFreezeDialog(false);
      setSelectedUserForFreeze(null);
      setFreezeReason('');
      fetchData();
    } catch (error) {
      console.error('Error freezing user:', error);
      toast({ title: "Error", description: "Failed to freeze user account", variant: "destructive" });
    }
  };

  const handleUnfreezeUser = async (userId: string) => {
    try {
      // Update user profile to unfreeze
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ account_locked: false })
        .eq('id', userId);

      if (profileError) throw profileError;

      // Update user_security table
      const { error: securityError } = await supabase
        .from('user_security')
        .upsert({
          user_id: userId,
          account_locked: false,
          login_attempts: 0
        });

      if (securityError) throw securityError;

      toast({ title: "Success", description: "User account unfrozen successfully" });
      fetchData();
    } catch (error) {
      console.error('Error unfreezing user:', error);
      toast({ title: "Error", description: "Failed to unfreeze user account", variant: "destructive" });
    }
  };

  const fetchUserAccounts = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active');

      if (error) throw error;
      setUserAccounts(data || []);
    } catch (error) {
      console.error('Error fetching user accounts:', error);
      setUserAccounts([]);
    }
  };

  const fetchTicketMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('support_ticket_messages')
        .select(`
          *,
          profiles:sender_id (full_name)
        `)
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setTicketMessages(data || []);
    } catch (error) {
      console.error('Error fetching ticket messages:', error);
      setTicketMessages([]);
    }
  };

  const handleSendTicketMessage = async () => {
    if (!selectedTicket || !newTicketMessage.trim()) return;

    try {
      const { error } = await supabase
        .from('support_ticket_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: user?.id,
          message: newTicketMessage,
          is_admin_message: true
        });

      if (error) throw error;

      setNewTicketMessage("");
      await fetchTicketMessages(selectedTicket.id);
      
      toast({
        title: "Success",
        description: "Message sent successfully.",
      });
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message.",
        variant: "destructive",
      });
    }
  };

  const handleApproveLoan = async () => {
    if (!loanToApprove || !selectedAccount) {
      toast({
        title: "Error",
        description: "Please select an account for loan disbursement.",
        variant: "destructive",
      });
      return;
    }

    try {
      // First approve the loan application
      const { error: loanError } = await supabase
        .from('loan_applications')
        .update({ 
          status: 'approved',
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString(),
          admin_notes: 'Loan approved by admin'
        })
        .eq('id', loanToApprove.id);

      if (loanError) throw loanError;

      // Get account details for balance update
      const { data: accountData, error: accountFetchError } = await supabase
        .from('accounts')
        .select('balance')
        .eq('id', selectedAccount)
        .single();

      if (accountFetchError) throw accountFetchError;

      // Create the loan record
      const { data: loanData, error: createLoanError } = await supabase
        .from('loans')
        .insert({
          user_id: loanToApprove.user_id,
          application_id: loanToApprove.id,
          loan_type: loanToApprove.loan_type,
          principal_amount: loanToApprove.requested_amount,
          remaining_balance: loanToApprove.requested_amount,
          interest_rate: 8.5, // Default rate
          term_months: 12, // Default term
          monthly_payment: loanToApprove.requested_amount / 12, // Simplified calculation
          status: 'active',
          disbursement_date: new Date().toISOString()
        })
        .select()
        .single();

      if (createLoanError) throw createLoanError;

      // Update account balance
      const { error: balanceError } = await supabase
        .from('accounts')
        .update({ 
          balance: accountData.balance + loanToApprove.requested_amount 
        })
        .eq('id', selectedAccount);

      if (balanceError) throw balanceError;

      // Create transaction record
      const { error: transactionError } = await supabase
        .from('transactions')
        .insert({
          account_id: selectedAccount,
          transaction_type: 'deposit',
          amount: loanToApprove.requested_amount,
          description: `Loan disbursement - ${loanToApprove.loan_type} loan`,
          status: 'completed',
          reference_number: `LOAN-${loanData.id.slice(0, 8)}`
        });

      if (transactionError) throw transactionError;

      setLoanToApprove(null);
      setSelectedAccount("");
      setUserAccounts([]);
      await fetchData();
      
      toast({
        title: "Success",
        description: "Loan approved and funds disbursed successfully.",
      });
    } catch (error) {
      console.error('Error approving loan:', error);
      toast({
        title: "Error",
        description: "Failed to approve loan application.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteLoan = async (loanId: string) => {
    if (!confirm("Are you sure you want to delete this loan? This will also delete all associated payment records.")) {
      return;
    }

    try {
      console.log('Deleting loan with ID:', loanId);
      
      const { error } = await supabase
        .from('loans')
        .delete()
        .eq('id', loanId);

      if (error) {
        console.error('Delete loan error:', error);
        throw error;
      }

      console.log('Loan deleted successfully, refreshing data...');
      
      // Force refresh loans data immediately
      setLoans(prevLoans => prevLoans.filter(loan => loan.id !== loanId));
      
      // Also refresh all data to ensure consistency
      await fetchData();
      
      toast({
        title: "Success",
        description: "Loan deleted successfully.",
      });
    } catch (error) {
      console.error('Error deleting loan:', error);
      toast({
        title: "Error",
        description: `Failed to delete loan: ${error.message || 'Unknown error'}`,
        variant: "destructive",
      });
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
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="loans">Loans</TabsTrigger>
          <TabsTrigger value="remittances">
            <Globe className="h-4 w-4 mr-1" />
            Remittances
          </TabsTrigger>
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
                <div className="flex items-center gap-3">
                  <Button
                    onClick={() => setShowCreateUserDialog(true)}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Add User
                  </Button>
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
                      <p className="font-medium">${formatAmount(user.total_balance)}</p>
                      <p className="text-sm text-muted-foreground">
                        {user.account_count} account{user.account_count !== 1 ? 's' : ''}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedUserForView(user);
                            setShowUserDialog(true);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedUserForAccount(user);
                            setShowAddAccountDialog(true);
                          }}
                        >
                          <DollarSign className="h-4 w-4 mr-1" />
                          Add Account
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            if (user.account_locked) {
                              handleUnfreezeUser(user.id);
                            } else {
                              setSelectedUserForFreeze(user);
                              setShowFreezeDialog(true);
                            }
                          }}
                        >
                          <Lock className="h-4 w-4 mr-1" />
                          {user.account_locked ? 'Unfreeze' : 'Freeze'}
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm"
                          onClick={() => {
                            setDeletingUser(user);
                            setShowDeleteDialog(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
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
                      <p className="font-semibold">${formatAmount(account.balance || 0)}</p>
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

        <TabsContent value="loans" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Loan Applications */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Loan Applications ({loanApplications.filter(app => app.status === 'pending').length} pending)
                </CardTitle>
                <CardDescription>Review and manage loan applications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loanApplications.map((application) => (
                    <div
                      key={application.id}
                      className="border rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-medium">{application.user_name}</p>
                          <p className="text-sm text-muted-foreground">{application.user_email}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="capitalize">
                              {application.loan_type}
                            </Badge>
                            <Badge className={getStatusColor(application.status)}>
                              {application.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${formatAmount(application.requested_amount || 0)}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(application.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Purpose</p>
                          <p className="font-medium">{application.loan_purpose || 'Not specified'}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Monthly Income</p>
                          <p className="font-medium">${formatAmount(application.monthly_income || 0) || 'N/A'}</p>
                        </div>
                      </div>

                      {application.status === 'pending' && (
                        <div className="flex gap-2 mt-4">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedApplication(application);
                                  setApplicationDecision('approve');
                                  setShowApplicationDialog(true);
                                }}
                              >
                                <CheckCircle className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                            </DialogTrigger>
                          </Dialog>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setSelectedApplication(application);
                                  setApplicationDecision('deny');
                                  setShowApplicationDialog(true);
                                }}
                              >
                                <XCircle className="h-4 w-4 mr-1" />
                                Deny
                              </Button>
                            </DialogTrigger>
                          </Dialog>
                        </div>
                      )}

                      {application.admin_notes && (
                        <div className="mt-3 p-3 bg-muted rounded">
                          <p className="text-sm font-medium">Admin Notes:</p>
                          <p className="text-sm text-muted-foreground">{application.admin_notes}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Active Loans */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Active Loans ({loans.filter(loan => loan.status === 'active').length})
                </CardTitle>
                <CardDescription>Monitor loan portfolio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loans.map((loan) => (
                    <div
                      key={loan.id}
                      className="border rounded-lg p-4"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-medium">{loan.user_name}</p>
                          <p className="text-sm text-muted-foreground">{loan.user_email}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="capitalize">
                              {loan.loan_type}
                            </Badge>
                            <Badge className={getStatusColor(loan.status)}>
                              {loan.status}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${formatAmount(loan.remaining_balance || 0)}</p>
                          <p className="text-xs text-muted-foreground">Remaining</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Principal</p>
                          <p className="font-medium">${formatAmount(loan.principal_amount || 0)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Monthly Payment</p>
                          <p className="font-medium">${formatAmount(loan.monthly_payment || 0)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Interest Rate</p>
                          <p className="font-medium">{loan.interest_rate}%</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Term</p>
                          <p className="font-medium">{loan.term_months} months</p>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t flex items-center justify-between">
                        {loan.maturity_date && (
                          <p className="text-xs text-muted-foreground">
                            Maturity Date: {new Date(loan.maturity_date).toLocaleDateString()}
                          </p>
                        )}
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteLoan(loan.id)}
                          className="ml-auto"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Loan
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Loan Decision Dialog */}
          <Dialog open={showApplicationDialog} onOpenChange={setShowApplicationDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {applicationDecision === 'approve' ? 'Approve' : 'Deny'} Loan Application
                </DialogTitle>
                <DialogDescription>
                  {selectedApplication && 
                    `${applicationDecision === 'approve' ? 'Approve' : 'Deny'} loan application for ${selectedApplication.user_name} requesting $${formatAmount(selectedApplication.requested_amount || 0)}`
                  }
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="admin-notes">Admin Notes</Label>
                  <Textarea
                    id="admin-notes"
                    placeholder="Enter notes about this decision..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowApplicationDialog(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      if (selectedApplication && applicationDecision) {
                        handleLoanApplicationDecision(selectedApplication.id, applicationDecision, adminNotes);
                      }
                    }}
                    variant={applicationDecision === 'approve' ? 'default' : 'destructive'}
                  >
                    {applicationDecision === 'approve' ? 'Approve Application' : 'Deny Application'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="remittances">
          <AdminForeignRemittances />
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
                        {transaction.transaction_type === 'deposit' ? '+' : '-'}${formatAmount(transaction.amount)}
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
                      <div className="space-y-3">
                        <div className="bg-blue-50 p-3 rounded border-l-4 border-blue-500">
                          <p className="text-sm font-medium text-blue-900">Admin Response:</p>
                          <p className="text-sm text-blue-800">{ticket.admin_response}</p>
                        </div>
                        {ticket.status !== 'closed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCloseTicket(ticket.id)}
                          >
                            Close Ticket
                          </Button>
                        )}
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

      {/* Create User Dialog */}
      <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
        <DialogContent className="max-w-4xl max-h-screen overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>Create a new user account with complete profile information</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Personal Information</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={newUserForm.firstName}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, firstName: e.target.value }))}
                    placeholder="John"
                  />
                </div>
                <div>
                  <Label htmlFor="middleName">Middle Name</Label>
                  <Input
                    id="middleName"
                    value={newUserForm.middleName}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, middleName: e.target.value }))}
                    placeholder="Michael"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={newUserForm.lastName}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, lastName: e.target.value }))}
                    placeholder="Doe"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="john.doe@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={newUserForm.phone}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={newUserForm.dateOfBirth}
                  onChange={(e) => setNewUserForm(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                />
              </div>
            </div>

            {/* Address Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Residential Address</h3>
              <div>
                <Label htmlFor="streetAddress">Street Address</Label>
                <Input
                  id="streetAddress"
                  value={newUserForm.streetAddress}
                  onChange={(e) => setNewUserForm(prev => ({ ...prev, streetAddress: e.target.value }))}
                  placeholder="123 Main Street"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="aptSuite">Suite/Apartment</Label>
                  <Input
                    id="aptSuite"
                    value={newUserForm.aptSuite}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, aptSuite: e.target.value }))}
                    placeholder="Apt 101"
                  />
                </div>
                <div>
                  <Label htmlFor="city">City/Town</Label>
                  <Input
                    id="city"
                    value={newUserForm.city}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="New York"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="zipCode">Zip/Postcode</Label>
                  <Input
                    id="zipCode"
                    value={newUserForm.zipCode}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, zipCode: e.target.value }))}
                    placeholder="10001"
                  />
                </div>
                <div>
                  <Label htmlFor="stateRegion">State/Region</Label>
                  <Input
                    id="stateRegion"
                    value={newUserForm.stateRegion}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, stateRegion: e.target.value }))}
                    placeholder="NY"
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Select value={newUserForm.country} onValueChange={(value) => setNewUserForm(prev => ({ ...prev, country: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="United States">United States</SelectItem>
                      <SelectItem value="Canada">Canada</SelectItem>
                      <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                      <SelectItem value="Australia">Australia</SelectItem>
                      <SelectItem value="Germany">Germany</SelectItem>
                      <SelectItem value="France">France</SelectItem>
                      <SelectItem value="Italy">Italy</SelectItem>
                      <SelectItem value="Spain">Spain</SelectItem>
                      <SelectItem value="Netherlands">Netherlands</SelectItem>
                      <SelectItem value="Belgium">Belgium</SelectItem>
                      <SelectItem value="Switzerland">Switzerland</SelectItem>
                      <SelectItem value="Austria">Austria</SelectItem>
                      <SelectItem value="Sweden">Sweden</SelectItem>
                      <SelectItem value="Norway">Norway</SelectItem>
                      <SelectItem value="Denmark">Denmark</SelectItem>
                      <SelectItem value="Finland">Finland</SelectItem>
                      <SelectItem value="Japan">Japan</SelectItem>
                      <SelectItem value="South Korea">South Korea</SelectItem>
                      <SelectItem value="Singapore">Singapore</SelectItem>
                      <SelectItem value="Hong Kong">Hong Kong</SelectItem>
                      <SelectItem value="New Zealand">New Zealand</SelectItem>
                      <SelectItem value="Ireland">Ireland</SelectItem>
                      <SelectItem value="Portugal">Portugal</SelectItem>
                      <SelectItem value="Greece">Greece</SelectItem>
                      <SelectItem value="Poland">Poland</SelectItem>
                      <SelectItem value="Czech Republic">Czech Republic</SelectItem>
                      <SelectItem value="Hungary">Hungary</SelectItem>
                      <SelectItem value="Brazil">Brazil</SelectItem>
                      <SelectItem value="Mexico">Mexico</SelectItem>
                      <SelectItem value="Argentina">Argentina</SelectItem>
                      <SelectItem value="Chile">Chile</SelectItem>
                      <SelectItem value="Colombia">Colombia</SelectItem>
                      <SelectItem value="Peru">Peru</SelectItem>
                      <SelectItem value="India">India</SelectItem>
                      <SelectItem value="China">China</SelectItem>
                      <SelectItem value="Thailand">Thailand</SelectItem>
                      <SelectItem value="Malaysia">Malaysia</SelectItem>
                      <SelectItem value="Philippines">Philippines</SelectItem>
                      <SelectItem value="Indonesia">Indonesia</SelectItem>
                      <SelectItem value="Vietnam">Vietnam</SelectItem>
                      <SelectItem value="South Africa">South Africa</SelectItem>
                      <SelectItem value="Nigeria">Nigeria</SelectItem>
                      <SelectItem value="Kenya">Kenya</SelectItem>
                      <SelectItem value="Ghana">Ghana</SelectItem>
                      <SelectItem value="Egypt">Egypt</SelectItem>
                      <SelectItem value="Morocco">Morocco</SelectItem>
                      <SelectItem value="Israel">Israel</SelectItem>
                      <SelectItem value="United Arab Emirates">United Arab Emirates</SelectItem>
                      <SelectItem value="Saudi Arabia">Saudi Arabia</SelectItem>
                      <SelectItem value="Turkey">Turkey</SelectItem>
                      <SelectItem value="Russia">Russia</SelectItem>
                      <SelectItem value="Ukraine">Ukraine</SelectItem>
                      <SelectItem value="Romania">Romania</SelectItem>
                      <SelectItem value="Bulgaria">Bulgaria</SelectItem>
                      <SelectItem value="Croatia">Croatia</SelectItem>
                      <SelectItem value="Serbia">Serbia</SelectItem>
                      <SelectItem value="Slovenia">Slovenia</SelectItem>
                      <SelectItem value="Slovakia">Slovakia</SelectItem>
                      <SelectItem value="Lithuania">Lithuania</SelectItem>
                      <SelectItem value="Latvia">Latvia</SelectItem>
                      <SelectItem value="Estonia">Estonia</SelectItem>
                      <SelectItem value="Iceland">Iceland</SelectItem>
                      <SelectItem value="Luxembourg">Luxembourg</SelectItem>
                      <SelectItem value="Cyprus">Cyprus</SelectItem>
                      <SelectItem value="Malta">Malta</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Account Setup</h3>
              <div>
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Enter user password"
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="currency">Currency</Label>
                  <Select value={newUserForm.currency} onValueChange={(value) => setNewUserForm(prev => ({ ...prev, currency: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD - US Dollar</SelectItem>
                      <SelectItem value="GBP">GBP - British Pound</SelectItem>
                      <SelectItem value="EUR">EUR - Euro</SelectItem>
                      <SelectItem value="CAD">CAD - Canadian Dollar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="initialBalance">Initial Balance</Label>
                  <Input
                    id="initialBalance"
                    type="number"
                    min="0"
                    step="0.01"
                    value={newUserForm.initialBalance}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, initialBalance: e.target.value }))}
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="accountType">Account Type</Label>
                <Select value={newUserForm.accountType} onValueChange={(value) => setNewUserForm(prev => ({ ...prev, accountType: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checking">Checking</SelectItem>
                    <SelectItem value="savings">Savings</SelectItem>
                    <SelectItem value="premium checking">Premium Checking</SelectItem>
                    <SelectItem value="premium savings">Premium Savings</SelectItem>
                    <SelectItem value="high yield savings">High Yield Savings</SelectItem>
                    <SelectItem value="escrow account">Escrow Account</SelectItem>
                    <SelectItem value="call account">Call Account</SelectItem>
                    <SelectItem value="investment account">Investment Account</SelectItem>
                    <SelectItem value="trust account">Trust Account</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newUserForm.accountType === 'custom' && (
                <div>
                  <Label htmlFor="customAccountType">Custom Account Type</Label>
                  <Input
                    id="customAccountType"
                    value={newUserForm.customAccountType}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, customAccountType: e.target.value }))}
                    placeholder="Enter custom account type"
                  />
                </div>
              )}
            </div>

            {/* Next of Kin Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Next of Kin (Optional)</h3>
              <div>
                <Label htmlFor="nokFullName">Full Name</Label>
                <Input
                  id="nokFullName"
                  value={newUserForm.nextOfKin.fullName}
                  onChange={(e) => setNewUserForm(prev => ({ 
                    ...prev, 
                    nextOfKin: { ...prev.nextOfKin, fullName: e.target.value }
                  }))}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nokPhone">Phone Number</Label>
                  <Input
                    id="nokPhone"
                    value={newUserForm.nextOfKin.phoneNumber}
                    onChange={(e) => setNewUserForm(prev => ({ 
                      ...prev, 
                      nextOfKin: { ...prev.nextOfKin, phoneNumber: e.target.value }
                    }))}
                    placeholder="+1 (555) 987-6543"
                  />
                </div>
                <div>
                  <Label htmlFor="nokEmail">Email</Label>
                  <Input
                    id="nokEmail"
                    type="email"
                    value={newUserForm.nextOfKin.email}
                    onChange={(e) => setNewUserForm(prev => ({ 
                      ...prev, 
                      nextOfKin: { ...prev.nextOfKin, email: e.target.value }
                    }))}
                    placeholder="jane.doe@example.com"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="nokRelationship">Relationship</Label>
                <Input
                  id="nokRelationship"
                  value={newUserForm.nextOfKin.relationship}
                  onChange={(e) => setNewUserForm(prev => ({ 
                    ...prev, 
                    nextOfKin: { ...prev.nextOfKin, relationship: e.target.value }
                  }))}
                  placeholder="Mother, Father, Spouse, Sibling, etc."
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateUserDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateUser}
              disabled={!newUserForm.firstName || !newUserForm.lastName || !newUserForm.email || !newUserForm.password}
            >
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Bank Account Dialog */}
      <Dialog open={showAddAccountDialog} onOpenChange={setShowAddAccountDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Bank Account</DialogTitle>
            <DialogDescription>
              Add a new bank account for {selectedUserForAccount?.full_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="newAccountType">Account Type</Label>
              <Select value={newAccountForm.accountType} onValueChange={(value) => setNewAccountForm(prev => ({ ...prev, accountType: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="checking">Checking</SelectItem>
                  <SelectItem value="savings">Savings</SelectItem>
                  <SelectItem value="premium checking">Premium Checking</SelectItem>
                  <SelectItem value="premium savings">Premium Savings</SelectItem>
                  <SelectItem value="high yield savings">High Yield Savings</SelectItem>
                  <SelectItem value="escrow account">Escrow Account</SelectItem>
                  <SelectItem value="call account">Call Account</SelectItem>
                  <SelectItem value="investment account">Investment Account</SelectItem>
                  <SelectItem value="trust account">Trust Account</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {newAccountForm.accountType === 'custom' && (
              <div>
                <Label htmlFor="customNewAccountType">Custom Account Type</Label>
                <Input
                  id="customNewAccountType"
                  value={newAccountForm.customAccountType}
                  onChange={(e) => setNewAccountForm(prev => ({ ...prev, customAccountType: e.target.value }))}
                  placeholder="Enter custom account type"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="newInitialBalance">Initial Balance</Label>
                <Input
                  id="newInitialBalance"
                  type="number"
                  min="0"
                  step="0.01"
                  value={newAccountForm.initialBalance}
                  onChange={(e) => setNewAccountForm(prev => ({ ...prev, initialBalance: e.target.value }))}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="newCurrency">Currency</Label>
                <Select value={newAccountForm.currency} onValueChange={(value) => setNewAccountForm(prev => ({ ...prev, currency: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="CAD">CAD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddAccountDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddBankAccount}>
              Add Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Deletion Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600">Delete User Account</DialogTitle>
            <DialogDescription>
              This action will permanently delete {deletingUser?.full_name}'s account and ALL associated data including:
              <ul className="mt-2 list-disc list-inside text-sm space-y-1">
                <li>All bank accounts and transactions</li>
                <li>Loan applications and active loans</li>
                <li>KYC documents and support tickets</li>
                <li>Transfer history and payment records</li>
                <li>All other user-related data</li>
              </ul>
              <p className="mt-3 font-semibold text-red-600">This action cannot be undone!</p>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="delete-confirmation">
                Type "DELETE" to confirm deletion of {deletingUser?.full_name}
              </Label>
              <Input
                id="delete-confirmation"
                value={deleteConfirmation}
                onChange={(e) => setDeleteConfirmation(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="mt-1"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowDeleteDialog(false);
                  setDeletingUser(null);
                  setDeleteConfirmation('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteUser}
                disabled={deleteConfirmation !== 'DELETE'}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete User Permanently
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* User Details Dialog */}
      <Dialog open={showUserDialog} onOpenChange={setShowUserDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>User Details - {selectedUserForView?.full_name}</DialogTitle>
            <DialogDescription>
              View and manage user information
            </DialogDescription>
          </DialogHeader>
          {selectedUserForView && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold mb-2">Personal Information</h4>
                  <div className="space-y-2 text-sm">
                    <p><strong>Full Name:</strong> {selectedUserForView.full_name}</p>
                    <p><strong>Email:</strong> {selectedUserForView.email}</p>
                    <p><strong>Phone:</strong> {selectedUserForView.phone || 'Not provided'}</p>
                    <p><strong>Address:</strong> {selectedUserForView.address || 'Not provided'}</p>
                    <p><strong>Date of Birth:</strong> {selectedUserForView.date_of_birth ? new Date(selectedUserForView.date_of_birth).toLocaleDateString() : 'Not provided'}</p>
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Account Information</h4>
                  <div className="space-y-2 text-sm">
                    <p><strong>Role:</strong> <Badge>{selectedUserForView.role}</Badge></p>
                    <p><strong>Status:</strong> <Badge className={selectedUserForView.account_locked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>{selectedUserForView.account_locked ? 'Frozen' : 'Active'}</Badge></p>
                    <p><strong>Total Balance:</strong> ${formatAmount(selectedUserForView.total_balance)}</p>
                    <p><strong>Accounts:</strong> {selectedUserForView.account_count}</p>
                    <p><strong>Member Since:</strong> {new Date(selectedUserForView.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Freeze User Dialog */}
      <Dialog open={showFreezeDialog} onOpenChange={setShowFreezeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Freeze User Account</DialogTitle>
            <DialogDescription>
              {selectedUserForFreeze && `Freeze account for ${selectedUserForFreeze.full_name}? The user will not be able to log in until the account is unfrozen.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="freeze-reason">Reason (Optional)</Label>
              <Textarea
                id="freeze-reason"
                placeholder="Enter reason for freezing this account..."
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFreezeDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleFreezeUser}>
              Freeze Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Loan Approval Dialog */}
      <Dialog open={!!loanToApprove} onOpenChange={() => {
        setLoanToApprove(null);
        setSelectedAccount("");
        setUserAccounts([]);
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Loan</DialogTitle>
            <DialogDescription>
              Select an account to receive the loan disbursement
            </DialogDescription>
          </DialogHeader>
          {loanToApprove && (
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Loan Details</h4>
                <div className="space-y-1 text-sm">
                  <p><strong>Amount:</strong> ${formatAmount(loanToApprove.requested_amount)}</p>
                  <p><strong>Type:</strong> {loanToApprove.loan_type}</p>
                  <p><strong>Purpose:</strong> {loanToApprove.loan_purpose}</p>
                </div>
              </div>
              <div>
                <Label htmlFor="account-select">Disbursement Account</Label>
                <Select 
                  value={selectedAccount} 
                  onValueChange={(value) => {
                    setSelectedAccount(value);
                    if (value && userAccounts.length === 0) {
                      fetchUserAccounts(loanToApprove.user_id);
                    }
                  }}
                  onOpenChange={(open) => {
                    if (open && userAccounts.length === 0) {
                      fetchUserAccounts(loanToApprove.user_id);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account for disbursement" />
                  </SelectTrigger>
                  <SelectContent>
                    {userAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.account_type} - {account.account_number} (${formatAmount(account.balance)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLoanToApprove(null)}>
              Cancel
            </Button>
            <Button onClick={handleApproveLoan} disabled={!selectedAccount}>
              Approve & Disburse
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Support Ticket Messages Dialog */}
      <Dialog open={!!selectedTicket} onOpenChange={() => {
        setSelectedTicket(null);
        setTicketMessages([]);
        setNewTicketMessage("");
      }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Support Ticket: {selectedTicket?.subject}</DialogTitle>
            <DialogDescription>
              Ticket conversation with {selectedTicket?.user_name}
            </DialogDescription>
          </DialogHeader>
          {selectedTicket && (
            <div className="space-y-4">
              {/* Original ticket */}
              <div className="border rounded-lg p-4 bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">{selectedTicket.user_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(selectedTicket.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm">{selectedTicket.message}</p>
              </div>

              {/* Messages */}
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {ticketMessages.map((message) => (
                  <div 
                    key={message.id} 
                    className={`border rounded-lg p-3 ${
                      message.is_admin_message 
                        ? 'bg-blue-50 border-blue-200 ml-8' 
                        : 'bg-green-50 border-green-200 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs">
                        {message.is_admin_message ? 'Support Team' : selectedTicket.user_name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(message.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm">{message.message}</p>
                  </div>
                ))}
              </div>

              {/* New message form - only show if ticket is not closed */}
              {selectedTicket.status !== 'closed' && (
                <div className="space-y-2">
                  <Label htmlFor="new-message">Reply to Customer</Label>
                  <Textarea
                    id="new-message"
                    placeholder="Type your response..."
                    value={newTicketMessage}
                    onChange={(e) => setNewTicketMessage(e.target.value)}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleSendTicketMessage}
                      disabled={!newTicketMessage.trim()}
                      size="sm"
                    >
                      Send Reply
                    </Button>
                    <Button 
                      onClick={() => handleCloseTicket(selectedTicket.id)}
                      variant="outline"
                      size="sm"
                    >
                      Close Ticket
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};