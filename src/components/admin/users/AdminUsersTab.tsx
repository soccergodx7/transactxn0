
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AdminRole } from "@/pages/AdminDashboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Users, Search, CheckCircle, Lock, Edit, Plus, Trash2, UserPlus, CreditCard, Eye, EyeOff, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { UserEditModal } from "./UserEditModal";

interface User {
  id: string;
  email: string;
  full_name: string;
  middle_name?: string;
  role: string;
  created_at: string;
  account_locked?: boolean;
  phone?: string;
  date_of_birth?: string;
  street_address?: string;
  apt_suite?: string;
  city?: string;
  state_region?: string;
  zip_code?: string;
  country?: string;
}

type AccountType = 
  | 'checking'
  | 'savings'
  | 'premium_checking'
  | 'premium_savings'
  | 'high_yield_savings'
  | 'trust_account'
  | 'escrow_account'
  | 'investment_account'
  | 'business_account';

interface AdminUsersTabProps {
  adminRole?: AdminRole;
  currentAdminId?: string;
}

export const AdminUsersTab = ({ adminRole, currentAdminId }: AdminUsersTabProps) => {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminCount, setAdminCount] = useState(0);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [addAccountDialogOpen, setAddAccountDialogOpen] = useState(false);
  const [selectedUserForAccount, setSelectedUserForAccount] = useState<User | null>(null);
  const [newUserForm, setNewUserForm] = useState({
    email: "",
    password: "",
    full_name: "",
    username: "",
    role: "user",
    phone: "",
    date_of_birth: "",
    address: "",
    nok_full_name: "",
    nok_relationship: "",
    nok_phone_number: "",
    nok_email: "",
    security_code: "",
    confirm_security_code: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState<{
    account_type: AccountType;
    balance: string;
    currency: string;
    useAutoGenerate: boolean;
    customAccountNumber: string;
  }>({
    account_type: "checking",
    balance: "0",
    currency: "USD",
    useAutoGenerate: true,
    customAccountNumber: "",
  });
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*, created_by_admin')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch roles separately
      if (profiles) {
        const { data: roles } = await supabase
          .from('user_roles')
          .select('user_id, role')
          .in('user_id', profiles.map(p => p.id));

        const usersWithRoles = profiles.map(profile => ({
          ...profile,
          role: roles?.find(r => r.user_id === profile.id)?.role || 'user'
        }));

        // Sort to ensure admin users are at the top
        const sortedUsers = usersWithRoles.sort((a, b) => {
          if (a.role === 'admin' && b.role !== 'admin') return -1;
          if (b.role === 'admin' && a.role !== 'admin') return 1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
        
        setUsers(sortedUsers);
        
        // Count admin users
        const adminUserCount = sortedUsers.filter(user => user.role === 'admin').length;
        setAdminCount(adminUserCount);
      }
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
        description: `User account ${!currentlyLocked ? 'locked' : 'unlocked'} successfully`,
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

  const handleDeleteUser = async (userId: string) => {
    try {
      // Use the comprehensive deletion edge function that handles both public data and auth records
      const { data, error } = await supabase.functions.invoke('delete-user-completely', {
        body: { userId }
      });

      if (error) throw error;

      if (!data || !data.success) {
        throw new Error(data?.error || "Failed to delete user");
      }

      toast({
        title: "Success",
        description: "User and all authentication records deleted successfully",
      });

      fetchUsers();
      setDeleteDialogOpen(false);
      setUserToDelete(null);
      setDeleteConfirmationText("");
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete user",
        variant: "destructive",
      });
    }
  };

  const handleAddUser = async () => {
    if (!newUserForm.email || !newUserForm.full_name || !newUserForm.password) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (newUserForm.password.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      });
      return;
    }

    // Validate security code
    if (!newUserForm.security_code || newUserForm.security_code.length !== 10) {
      toast({
        title: "Error",
        description: "Security code must be exactly 10 digits",
        variant: "destructive",
      });
      return;
    }

    if (!/^\d{10}$/.test(newUserForm.security_code)) {
      toast({
        title: "Error",
        description: "Security code must contain only digits",
        variant: "destructive",
      });
      return;
    }

    if (newUserForm.security_code !== newUserForm.confirm_security_code) {
      toast({
        title: "Error",
        description: "Security codes do not match",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log('Creating user with:', { email: newUserForm.email, full_name: newUserForm.full_name });
      
      // Call the edge function to create user
      const { data, error } = await supabase.functions.invoke('admin-create-user', {
        body: {
          email: newUserForm.email,
          password: newUserForm.password,
          full_name: newUserForm.full_name,
          username: newUserForm.username || undefined,
          role: newUserForm.role || 'user',
          security_code: newUserForm.security_code,
        },
      });

      if (error || !data?.success) {
        console.error('Error creating user:', error || data);
        throw new Error(data?.error || error?.message || "Failed to create user");
      }

      const userId = data.user?.id;
      if (!userId) {
        throw new Error("Failed to create user - no user ID returned");
      }

      console.log('User created via edge function:', userId);

      // Update additional profile data
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          phone: newUserForm.phone || null,
          date_of_birth: newUserForm.date_of_birth || null,
          address: newUserForm.address || null,
        })
        .eq('id', userId);

      if (profileError) {
        console.error('Error updating profile:', profileError);
      }

      // Create Next-Of-Kin record if data is provided
      if (newUserForm.nok_full_name) {
        const { error: nokError } = await supabase
          .from('next_of_kin' as any)
          .insert({
            user_id: userId,
            full_name: newUserForm.nok_full_name,
            relationship: newUserForm.nok_relationship || null,
            phone_number: newUserForm.nok_phone_number || null,
            email: newUserForm.nok_email || null,
          });

        if (nokError) {
          console.error('Error creating next-of-kin:', nokError);
          // Don't throw error here as the main user creation was successful
        }
      }

      toast({
        title: "Success",
        description: "User created successfully",
      });

      setNewUserForm({ 
        email: "", 
        password: "",
        full_name: "",
        username: "",
        role: "user", 
        phone: "",
        date_of_birth: "",
        address: "",
        nok_full_name: "",
        nok_relationship: "",
        nok_phone_number: "",
        nok_email: "",
        security_code: "",
        confirm_security_code: "",
      });
      setShowPassword(false);
      setAddUserDialogOpen(false);
      fetchUsers();
    } catch (error) {
      console.error('Error creating user:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create user",
        variant: "destructive",
      });
    }
  };

  const validateCustomAccountNumber = (accountNumber: string): string | null => {
    if (!accountNumber) return "Account number is required";
    if (accountNumber.length !== 16) return "Account number must be exactly 16 characters";
    
    // Validate format: XXX-000XXXXXXXXX
    if (!/^[A-Z]{3}-\d{12}$/.test(accountNumber)) {
      return "Format must be XXX-000XXXXXXXXX (3 letters, hyphen, 12 digits)";
    }
    
    // Check if prefix is valid
    const validPrefixes = ['CHK', 'SAV', 'PCK', 'PSV', 'HYS', 'TST', 'ESC', 'INV', 'BUS'];
    const prefix = accountNumber.substring(0, 3);
    if (!validPrefixes.includes(prefix)) {
      return `Invalid prefix. Must be one of: ${validPrefixes.join(', ')}`;
    }
    
    return null;
  };

  const handleAddAccount = async () => {
    if (!selectedUserForAccount) return;

    // Validate custom account number if not using auto-generation
    if (!newAccountForm.useAutoGenerate) {
      const validationError = validateCustomAccountNumber(newAccountForm.customAccountNumber);
      if (validationError) {
        toast({
          title: "Error",
          description: validationError,
          variant: "destructive",
        });
        return;
      }

      // Check if custom account number already exists
      const { data: existingAccount, error: checkError } = await supabase
        .from('accounts')
        .select('account_number')
        .eq('account_number', newAccountForm.customAccountNumber)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        toast({
          title: "Error",
          description: "Failed to validate account number uniqueness",
          variant: "destructive",
        });
        return;
      }

      if (existingAccount) {
        toast({
          title: "Error",
          description: "This account number already exists. Please choose a different one.",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      console.log('Creating account with type:', newAccountForm.account_type);
      
      let accountNumber;
      
      if (newAccountForm.useAutoGenerate) {
        // Generate account number using the database function with account type
        const { data, error: numberError } = await supabase
          .rpc('generate_account_number', { account_type: newAccountForm.account_type });

        if (numberError) {
          console.error('Error generating account number:', numberError);
          throw numberError;
        }
        accountNumber = data as string;
      } else {
        // Use custom account number
        accountNumber = newAccountForm.customAccountNumber;
      }

      console.log('Using account number:', accountNumber);

      // Validate account type format (must use underscores, not spaces)
      const validAccountTypes: AccountType[] = [
        'checking', 'savings', 'premium_checking', 'premium_savings',
        'high_yield_savings', 'trust_account', 'escrow_account',
        'investment_account', 'business_account'
      ];

      if (!validAccountTypes.includes(newAccountForm.account_type as AccountType)) {
        toast({
          title: "Error",
          description: `Invalid account type: ${newAccountForm.account_type}. Please refresh the page and try again.`,
          variant: "destructive",
        });
        return;
      }

      console.log('Validated account type:', newAccountForm.account_type);

      const { data: accountData, error } = await (supabase as any)
        .from('accounts')
        .insert({
          user_id: selectedUserForAccount.id,
          account_type: newAccountForm.account_type as AccountType,
          account_number: accountNumber,
          balance: parseFloat(newAccountForm.balance),
          currency: newAccountForm.currency,
          status: 'active',
        });

      if (error) {
        console.error('Error inserting account:', error);
        throw error;
      }

      console.log('Account created successfully:', accountData);

      toast({
        title: "Success",
        description: `${newAccountForm.account_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} account created successfully for ${selectedUserForAccount.full_name}`,
      });

      setNewAccountForm({ 
        account_type: "checking", 
        balance: "0",
        currency: "USD",
        useAutoGenerate: true, 
        customAccountNumber: "" 
      });
      setAddAccountDialogOpen(false);
      setSelectedUserForAccount(null);
    } catch (error) {
      console.error('Error creating account:', error);
      toast({
        title: "Error",
        description: `Failed to create account: ${error.message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  // Filter out admin users - they should be managed in Admin Settings
  // For virtual_admin: only show users they created
  const filteredUsers = users
    .filter(user => user.role !== 'admin' && user.role !== 'virtual_admin')
    .filter(user => {
      if (adminRole === 'virtual_admin' && currentAdminId) {
        return (user as any).created_by_admin === currentAdminId;
      }
      return true;
    })
    .filter(user =>
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

  return (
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
              {filteredUsers.length} users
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
            <div className="flex gap-2">
              <Button onClick={() => setAddUserDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add User
              </Button>
            </div>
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
                            <Badge 
                              variant={user.role === 'admin' ? 'default' : 'outline'} 
                              className="capitalize"
                            >
                              {user.role}
                            </Badge>
                            <Badge className={user.account_locked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}>
                              {user.account_locked ? 'Locked' : 'Active'}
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
                            onClick={() => {
                              setEditingUser(user);
                              setEditModalOpen(true);
                            }}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            User Profile Settings
                          </Button>
                          {user.role !== 'admin' && (
                            <Button
                             variant="outline"
                             size="sm"
                             onClick={() => {
                               setSelectedUserForAccount(user);
                               setAddAccountDialogOpen(true);
                             }}
                           >
                             <CreditCard className="h-4 w-4 mr-1" />
                             Add Account
                           </Button>
                          )}
                         <Button
                           variant={user.account_locked ? "default" : "destructive"}
                           size="sm"
                           onClick={() => handleUserStatusToggle(user.id, user.account_locked || false)}
                         >
                           {user.account_locked ? (
                             <>
                               <CheckCircle className="h-4 w-4 mr-1" />
                               Unlock Account
                             </>
                           ) : (
                             <>
                               <Lock className="h-4 w-4 mr-1" />
                               Lock Account
                             </>
                           )}
                         </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={user.role === 'admin' && adminCount <= 1}
                            onClick={() => {
                              setUserToDelete(user);
                              setDeleteDialogOpen(true);
                            }}
                            title={user.role === 'admin' && adminCount <= 1 ? "Cannot delete the last admin account" : "Delete user"}
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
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

      {/* User Edit Modal */}
      <UserEditModal
        user={editingUser}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onUserUpdated={() => {
          fetchUsers();
          setEditingUser(null);
        }}
      />

      {/* Add User Dialog */}
      <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Create a new user account in the system.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="user@example.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Minimum 6 characters"
                    required
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(prev => !prev)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Security Code Section */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">Security Code Setup *</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                This 10-digit code will be required during login verification and for secure transactions.
              </p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>10-Digit Security Code *</Label>
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={10}
                      value={newUserForm.security_code}
                      onChange={(value) => setNewUserForm(prev => ({ ...prev, security_code: value }))}
                    >
                      <InputOTPGroup className="gap-1">
                        <InputOTPSlot index={0} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={1} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={2} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={3} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={4} className="w-8 h-10 text-center border rounded" />
                      </InputOTPGroup>
                      <span className="mx-2">-</span>
                      <InputOTPGroup className="gap-1">
                        <InputOTPSlot index={5} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={6} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={7} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={8} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={9} className="w-8 h-10 text-center border rounded" />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Confirm Security Code *</Label>
                  <div className="flex justify-center">
                    <InputOTP
                      maxLength={10}
                      value={newUserForm.confirm_security_code}
                      onChange={(value) => setNewUserForm(prev => ({ ...prev, confirm_security_code: value }))}
                    >
                      <InputOTPGroup className="gap-1">
                        <InputOTPSlot index={0} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={1} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={2} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={3} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={4} className="w-8 h-10 text-center border rounded" />
                      </InputOTPGroup>
                      <span className="mx-2">-</span>
                      <InputOTPGroup className="gap-1">
                        <InputOTPSlot index={5} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={6} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={7} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={8} className="w-8 h-10 text-center border rounded" />
                        <InputOTPSlot index={9} className="w-8 h-10 text-center border rounded" />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  {newUserForm.security_code && newUserForm.confirm_security_code && 
                   newUserForm.security_code !== newUserForm.confirm_security_code && (
                    <p className="text-sm text-destructive text-center">Security codes do not match</p>
                  )}
                  {newUserForm.security_code && newUserForm.confirm_security_code && 
                   newUserForm.security_code === newUserForm.confirm_security_code && 
                   newUserForm.security_code.length === 10 && (
                    <p className="text-sm text-green-600 text-center flex items-center justify-center gap-1">
                      <CheckCircle className="h-4 w-4" /> Security codes match
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            <div>
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                value={newUserForm.full_name}
                onChange={(e) => setNewUserForm(prev => ({ ...prev, full_name: e.target.value }))}
                placeholder="John Doe"
                required
              />
            </div>

            <div>
              <Label htmlFor="username">Username (optional)</Label>
              <Input
                id="username"
                value={newUserForm.username}
                onChange={(e) => setNewUserForm(prev => ({ ...prev, username: e.target.value }))}
                placeholder="johndoe"
              />
              <p className="text-xs text-muted-foreground mt-1">
                User can log in with this username instead of email
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={newUserForm.phone}
                  onChange={(e) => setNewUserForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="+1 (555) 123-4567"
                />
              </div>
              <div>
                <Label htmlFor="date_of_birth">Date of Birth</Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  value={newUserForm.date_of_birth}
                  onChange={(e) => setNewUserForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                value={newUserForm.address}
                onChange={(e) => setNewUserForm(prev => ({ ...prev, address: e.target.value }))}
                placeholder="123 Main St, City, State 12345, Country"
              />
            </div>

            <div>
              <Label htmlFor="role">Role</Label>
              <Select value={newUserForm.role} onValueChange={(value) => setNewUserForm(prev => ({ ...prev, role: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Next-Of-Kin Section */}
            <div className="space-y-4 border-t pt-4">
              <h3 className="text-lg font-semibold">Next of Kin Information</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nok_full_name">Full Name</Label>
                  <Input
                    id="nok_full_name"
                    value={newUserForm.nok_full_name}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, nok_full_name: e.target.value }))}
                    placeholder="Next of kin full name"
                  />
                </div>
                <div>
                  <Label htmlFor="nok_relationship">Relationship</Label>
                  <Select value={newUserForm.nok_relationship} onValueChange={(value) => setNewUserForm(prev => ({ ...prev, nok_relationship: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select relationship" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="spouse">Spouse</SelectItem>
                      <SelectItem value="parent">Parent</SelectItem>
                      <SelectItem value="child">Child</SelectItem>
                      <SelectItem value="sibling">Sibling</SelectItem>
                      <SelectItem value="relative">Other Relative</SelectItem>
                      <SelectItem value="friend">Friend</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nok_phone_number">Phone Number</Label>
                  <Input
                    id="nok_phone_number"
                    type="tel"
                    value={newUserForm.nok_phone_number}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, nok_phone_number: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
                <div>
                  <Label htmlFor="nok_email">Email Address</Label>
                  <Input
                    id="nok_email"
                    type="email"
                    value={newUserForm.nok_email}
                    onChange={(e) => setNewUserForm(prev => ({ ...prev, nok_email: e.target.value }))}
                    placeholder="nextofkin@example.com"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end flex-shrink-0 pt-4 border-t">
            <Button variant="outline" onClick={() => setAddUserDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddUser}>
              Create User
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Account Dialog */}
      <Dialog open={addAccountDialogOpen} onOpenChange={setAddAccountDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Account</DialogTitle>
            <DialogDescription>
              Create a new bank account for {selectedUserForAccount?.full_name}.
            </DialogDescription>
          </DialogHeader>
          
          <Alert className="mb-4">
            <AlertDescription className="text-sm">
              ⚠️ <strong>Important:</strong> Account numbers cannot be changed once created.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <Label htmlFor="account_type">Account Type</Label>
              <Select value={newAccountForm.account_type} onValueChange={(value) => setNewAccountForm(prev => ({ ...prev, account_type: value as AccountType }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="checking">Checking</SelectItem>
                  <SelectItem value="savings">Savings</SelectItem>
                  <SelectItem value="premium_checking">Premium Checking</SelectItem>
                  <SelectItem value="premium_savings">Premium Savings</SelectItem>
                  <SelectItem value="high_yield_savings">High Yield Savings</SelectItem>
                  <SelectItem value="trust_account">Trust Account</SelectItem>
                  <SelectItem value="escrow_account">Escrow Account</SelectItem>
                  <SelectItem value="investment_account">Investment Account</SelectItem>
                  <SelectItem value="business_account">Business Account</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>Account Number Generation</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="auto-generate"
                  checked={newAccountForm.useAutoGenerate}
                  onCheckedChange={(checked) => setNewAccountForm(prev => ({ 
                    ...prev, 
                    useAutoGenerate: checked,
                    customAccountNumber: checked ? "" : prev.customAccountNumber
                  }))}
                />
                <Label htmlFor="auto-generate" className="text-sm">
                  Auto-generate account number
                </Label>
              </div>
              
              {!newAccountForm.useAutoGenerate && (
                <div className="space-y-2">
                  <Label htmlFor="custom-account">Custom Account Number</Label>
                  <Input
                    id="custom-account"
                    value={newAccountForm.customAccountNumber}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase();
                      if (value.length <= 16) {
                        setNewAccountForm(prev => ({ ...prev, customAccountNumber: value }));
                      }
                    }}
                    placeholder="CHK-000123456789"
                    maxLength={16}
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Format: XXX-000XXXXXXXXX (e.g., CHK-000123456789). Must be exactly 16 characters.
                  </p>
                  {newAccountForm.customAccountNumber && validateCustomAccountNumber(newAccountForm.customAccountNumber) && (
                    <p className="text-xs text-red-600">
                      {validateCustomAccountNumber(newAccountForm.customAccountNumber)}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="balance">Initial Balance</Label>
              <Input
                id="balance"
                type="number"
                step="0.01"
                value={newAccountForm.balance}
                onChange={(e) => setNewAccountForm(prev => ({ ...prev, balance: e.target.value }))}
                placeholder="0.00"
              />
            </div>

            <div>
              <Label htmlFor="currency">Currency</Label>
              <Select value={newAccountForm.currency} onValueChange={(value) => setNewAccountForm(prev => ({ ...prev, currency: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">🇺🇸 USD - US Dollar</SelectItem>
                  <SelectItem value="EUR">🇪🇺 EUR - Euro</SelectItem>
                  <SelectItem value="GBP">🇬🇧 GBP - British Pound</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button 
              variant="outline" 
              onClick={() => {
                setAddAccountDialogOpen(false);
                setNewAccountForm({ 
                  account_type: "checking", 
                  balance: "0",
                  currency: "USD",
                  useAutoGenerate: true, 
                  customAccountNumber: "" 
                });
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddAccount}
              disabled={!newAccountForm.useAutoGenerate && !!validateCustomAccountNumber(newAccountForm.customAccountNumber)}
            >
              Create Account
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              This action will permanently delete {userToDelete?.full_name} and all associated data including authentication records. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="deleteConfirmation">
                To confirm deletion, please type the user's email address: <strong>{userToDelete?.email}</strong>
              </Label>
              <Input
                id="deleteConfirmation"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="Type the email address to confirm"
                className="mt-2"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => {
              setDeleteDialogOpen(false);
              setDeleteConfirmationText("");
            }}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              disabled={deleteConfirmationText !== userToDelete?.email}
              onClick={() => userToDelete && handleDeleteUser(userToDelete.id)}
            >
              Delete User
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
