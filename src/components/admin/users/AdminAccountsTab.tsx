
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatAmount } from "@/lib/utils";
import { CreditCard, EyeOff, Search, Users, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Account {
  id: string;
  account_number: string;
  account_type: string;
  balance: number;
  status: string;
  created_at: string;
  user_id: string;
  hidden: boolean;
  profiles: {
    full_name: string;
    email: string;
  };
}

interface GroupedAccount {
  user_id: string;
  user_name: string;
  user_email: string;
  accounts: Account[];
  expanded: boolean;
}

export const AdminAccountsTab = () => {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [groupedAccounts, setGroupedAccounts] = useState<GroupedAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [hideDialogOpen, setHideDialogOpen] = useState(false);
  const [accountToHide, setAccountToHide] = useState<Account | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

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
      
      // Group accounts by user
      const grouped = groupAccountsByUser(data || []);
      setGroupedAccounts(grouped);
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

  useEffect(() => {
    fetchAccounts();
  }, []);

  const groupAccountsByUser = (accounts: Account[]): GroupedAccount[] => {
    const groups = accounts.reduce((acc, account) => {
      if (!acc[account.user_id]) {
        acc[account.user_id] = {
          user_id: account.user_id,
          user_name: account.profiles.full_name,
          user_email: account.profiles.email,
          accounts: [],
          expanded: false,
        };
      }
      acc[account.user_id].accounts.push(account);
      return acc;
    }, {} as Record<string, GroupedAccount>);
    
    return Object.values(groups).sort((a, b) => a.user_name.localeCompare(b.user_name));
  };

  const toggleUserExpansion = (userId: string) => {
    setGroupedAccounts(prev => prev.map(group => 
      group.user_id === userId 
        ? { ...group, expanded: !group.expanded }
        : group
    ));
  };

  const filteredGroups = groupedAccounts.filter(group => {
    const searchLower = searchTerm.toLowerCase();
    return (
      group.user_name.toLowerCase().includes(searchLower) ||
      group.user_email.toLowerCase().includes(searchLower) ||
      group.accounts.some(account => 
        account.account_number.toLowerCase().includes(searchLower) ||
        account.account_type.toLowerCase().includes(searchLower)
      )
    );
  });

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
      setStatusDialogOpen(false);
      setSelectedAccount(null);
    } catch (error) {
      console.error('Error updating account status:', error);
      toast({
        title: "Error",
        description: "Failed to update account status",
        variant: "destructive",
      });
    }
  };

  const handleHideAccount = async (accountId: string) => {
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ hidden: true })
        .eq('id', accountId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Account hidden successfully",
      });

      fetchAccounts();
      setHideDialogOpen(false);
      setAccountToHide(null);
    } catch (error) {
      console.error('Error hiding account:', error);
      toast({
        title: "Error",
        description: "Failed to hide account",
        variant: "destructive",
      });
    }
  };

  const handleUnhideAccount = async (accountId: string) => {
    try {
      const { error } = await supabase
        .from('accounts')
        .update({ hidden: false })
        .eq('id', accountId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Account unhidden successfully",
      });

      fetchAccounts();
    } catch (error) {
      console.error('Error unhiding account:', error);
      toast({
        title: "Error",
        description: "Failed to unhide account",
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
      case 'awaiting_deposit':
        return 'bg-yellow-100 text-yellow-800';
      case 'frozen':
      case 'dormant':
      case 'locked':
      case 'rejected':
      case 'failed':
      case 'closed':
        return 'bg-red-100 text-red-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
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
          {/* Search Bar */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by user, account number, type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {accountsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGroups.map((group) => (
                <Card key={group.user_id} className="border">
                  <CardHeader 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => toggleUserExpansion(group.user_id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Users className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <CardTitle className="text-lg">{group.user_name}</CardTitle>
                          <CardDescription>{group.user_email}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary">
                          {group.accounts.length} account{group.accounts.length !== 1 ? 's' : ''}
                        </Badge>
                        {group.expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  
                  {group.expanded && (
                    <CardContent className="pt-0">
                      <div className="rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Account Number</TableHead>
                              <TableHead>Type</TableHead>
                              <TableHead>Balance</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Created</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {group.accounts.map((account) => (
                              <TableRow key={account.id}>
                                <TableCell className="font-mono text-sm">
                                  <div className="flex items-center gap-2">
                                    {account.account_number}
                                    {account.hidden && (
                                      <Badge variant="secondary" className="text-xs">
                                        Hidden
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="capitalize">{account.account_type}</TableCell>
                                <TableCell className="font-medium">
                                  ${formatAmount(account.balance)}
                                </TableCell>
                                 <TableCell>
                                   <Badge className={getStatusColor(account.status)}>
                                     {account.status === 'awaiting_deposit' ? 'awaiting deposit' : account.status}
                                   </Badge>
                                 </TableCell>
                                <TableCell>
                                  {new Date(account.created_at).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                  <div className="flex gap-2">
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => {
                                        setSelectedAccount(account);
                                        setStatusDialogOpen(true);
                                      }}
                                    >
                                      Change Status
                                    </Button>
                                     {account.hidden ? (
                                       <Button
                                         variant="outline"
                                         size="sm"
                                         onClick={() => handleUnhideAccount(account.id)}
                                       >
                                         <EyeOff className="h-4 w-4" />
                                         Unhide
                                       </Button>
                                     ) : (
                                       <Button
                                         variant="outline"
                                         size="sm"
                                         onClick={() => {
                                           setAccountToHide(account);
                                           setHideDialogOpen(true);
                                         }}
                                       >
                                         <EyeOff className="h-4 w-4" />
                                         Hide
                                       </Button>
                                     )}
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
              
              {filteredGroups.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No accounts found matching your search.
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
      
      {/* Status Change Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Account Status</DialogTitle>
            <DialogDescription>
              Update the status for account {selectedAccount?.account_number}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'active')}
            >
              Active
            </Button>
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'inactive')}
            >
              Inactive
            </Button>
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'dormant')}
            >
              Dormant
            </Button>
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'frozen')}
            >
              Frozen
            </Button>
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'closed')}
            >
              Closed
            </Button>
            <Button 
              variant="outline" 
              onClick={() => selectedAccount && handleAccountStatusUpdate(selectedAccount.id, 'awaiting_deposit')}
              disabled={selectedAccount && selectedAccount.balance > 0}
              className={selectedAccount && selectedAccount.balance > 0 ? 'opacity-50 cursor-not-allowed' : ''}
            >
              Awaiting Initial Deposit
              {selectedAccount && selectedAccount.balance > 0 && (
                <span className="ml-2 text-xs">(Account has balance)</span>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hide Confirmation Dialog */}
      <Dialog open={hideDialogOpen} onOpenChange={setHideDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hide Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to hide account {accountToHide?.account_number}? The user will no longer see this account in their dashboard, but it will remain accessible to admins.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setHideDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => accountToHide && handleHideAccount(accountToHide.id)}
            >
              Hide Account
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
