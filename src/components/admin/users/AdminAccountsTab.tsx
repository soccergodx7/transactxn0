
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatAmount, cn, formatCurrencyAmount } from "@/lib/utils";
import { CreditCard, EyeOff, Search, Users, ChevronDown, ChevronUp, Plus, CalendarIcon, DollarSign, Trash2, Ban } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { TransferLimitDialog } from "../TransferLimitDialog";

interface Account {
  id: string;
  account_number: string;
  account_type: string;
  balance: number;
  status: string;
  created_at: string;
  user_id: string;
  hidden: boolean;
  currency: string;
  transfers_blocked?: boolean;
  transfers_blocked_message?: string | null;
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
  
  // Add Transaction state
  const [transactionDialogOpen, setTransactionDialogOpen] = useState(false);
  const [transactionAccount, setTransactionAccount] = useState<Account | null>(null);
  const [transactionType, setTransactionType] = useState<string>("");
  const [transactionAmount, setTransactionAmount] = useState<string>("");
  const [transactionDescription, setTransactionDescription] = useState<string>("");
  const [transactionDate, setTransactionDate] = useState<Date>(new Date());
  const [transactionLoading, setTransactionLoading] = useState(false);

  // Transfer Limit state
  const [transferLimitDialogOpen, setTransferLimitDialogOpen] = useState(false);
  const [transferLimitAccount, setTransferLimitAccount] = useState<Account | null>(null);

  // Delete Account state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Block Transfers state
  const [blockTransfersDialogOpen, setBlockTransfersDialogOpen] = useState(false);
  const [accountToBlock, setAccountToBlock] = useState<Account | null>(null);
  const [blockTransfersMessage, setBlockTransfersMessage] = useState("");
  const [blockTransfersLoading, setBlockTransfersLoading] = useState(false);

  const fetchAccounts = async () => {
    try {
      setAccountsLoading(true);
      
      const { data: accountsData, error } = await supabase
        .from('accounts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (accountsData) {
        // Fetch profiles separately
        const userIds = [...new Set(accountsData.map(a => a.user_id))];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);

        const accountsWithProfiles = accountsData.map(account => ({
          ...account,
          profiles: profilesData?.find(p => p.id === account.user_id) || { full_name: 'Unknown', email: 'Unknown' }
        }));

        setAccounts(accountsWithProfiles as any);
        const grouped = groupAccountsByUser(accountsWithProfiles as any);
        setGroupedAccounts(grouped);
      }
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
        .update({ status: newStatus as 'active' | 'frozen' | 'closed' })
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
        .update({ hidden: true } as any)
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
        .update({ hidden: false } as any)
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

  const handleAddTransaction = async () => {
    if (!transactionAccount || !transactionType || !transactionAmount || !transactionDescription) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(transactionAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    setTransactionLoading(true);
    try {
      // Map transaction type and determine amount sign
      const finalAmount = transactionType === 'deposit' ? amount : -amount;
      
      const { data, error } = await supabase.rpc('admin_create_transaction' as any, {
        p_account_id: transactionAccount.id,
        p_transaction_type: transactionType as 'deposit' | 'withdrawal' | 'transfer' | 'payment' | 'fee' | 'interest',
        p_amount: finalAmount,
        p_description: transactionDescription,
        p_status: 'completed',
        p_transaction_date: transactionDate.toISOString()
      });

      if (error) throw error;

      const result = data as { success: boolean; error?: string; message?: string };
      
      if (!result.success) {
        throw new Error(result.error || 'Transaction failed');
      }

      toast({
        title: "Success",
        description: result.message || "Transaction processed successfully",
      });

      // Reset form and close dialog
      setTransactionDialogOpen(false);
      setTransactionAccount(null);
      setTransactionType("");
      setTransactionAmount("");
      setTransactionDescription("");
      setTransactionDate(new Date());
      
      // Refresh accounts to show updated balance
      fetchAccounts();
    } catch (error) {
      console.error('Error creating transaction:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to process transaction",
        variant: "destructive",
      });
    } finally {
      setTransactionLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!accountToDelete) return;

    setDeleteLoading(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_account' as any, {
        p_account_id: accountToDelete.id
      });

      if (error) throw error;

      const result = data as { success: boolean; error?: string; message?: string; deleted?: any };

      if (!result.success) {
        throw new Error(result.error || 'Failed to delete account');
      }

      toast({
        title: "Account Deleted",
        description: result.message || "Account and all related data deleted successfully",
      });

      setDeleteDialogOpen(false);
      setAccountToDelete(null);
      fetchAccounts();
    } catch (error) {
      console.error('Error deleting account:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete account",
        variant: "destructive",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleToggleTransferBlock = async (block: boolean) => {
    if (!accountToBlock) return;

    // If blocking, validate message
    if (block && !blockTransfersMessage.trim()) {
      toast({
        title: "Error",
        description: "Please enter a block message",
        variant: "destructive",
      });
      return;
    }

    setBlockTransfersLoading(true);
    try {
      const { data, error } = await supabase.rpc('admin_toggle_account_transfer_block' as any, {
        p_account_id: accountToBlock.id,
        p_blocked: block,
        p_message: block ? blockTransfersMessage : null
      });

      if (error) throw error;

      const result = data as { success: boolean; error?: string };

      if (!result.success) {
        throw new Error(result.error || 'Failed to update transfer block status');
      }

      toast({
        title: block ? "Transfers Blocked" : "Transfers Unblocked",
        description: block 
          ? "Transfers from this account have been blocked" 
          : "Transfers from this account are now allowed",
      });

      setBlockTransfersDialogOpen(false);
      setAccountToBlock(null);
      setBlockTransfersMessage("");
      fetchAccounts();
    } catch (error) {
      console.error('Error toggling transfer block:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update transfer block status",
        variant: "destructive",
      });
    } finally {
      setBlockTransfersLoading(false);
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
      case 'inactive':
        return 'bg-red-100 text-red-800';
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
                                    {account.transfers_blocked && (
                                      <Badge variant="destructive" className="text-xs">
                                        Transfers Blocked
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                 <TableCell className="capitalize">
                                   <div className="flex items-center gap-2">
                                     <span>{account.account_type}</span>
                                     <Badge variant="outline" className="text-xs">
                                       {account.currency || 'USD'}
                                     </Badge>
                                   </div>
                                 </TableCell>
                                 <TableCell className="font-medium">
                                   {formatCurrencyAmount(account.balance, account.currency || 'USD')}
                                 </TableCell>
                                 <TableCell>
                                   <Badge className={getStatusColor(account.status)}>
                                     {account.status === 'awaiting_deposit' ? 'awaiting initial deposit' : account.status}
                                   </Badge>
                                 </TableCell>
                                <TableCell>
                                  {new Date(account.created_at).toLocaleDateString()}
                                </TableCell>
                                 <TableCell>
                                   <div className="flex gap-2 flex-wrap">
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
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setTransactionAccount(account);
                                          setTransactionDialogOpen(true);
                                        }}
                                      >
                                        <Plus className="h-4 w-4 mr-1" />
                                        Add Transaction
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setTransferLimitAccount(account);
                                          setTransferLimitDialogOpen(true);
                                        }}
                                      >
                                        <DollarSign className="h-4 w-4 mr-1" />
                                        Set Transfer Limit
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
                                      <Button
                                        variant={account.transfers_blocked ? "outline" : "secondary"}
                                        size="sm"
                                        onClick={() => {
                                          setAccountToBlock(account);
                                          setBlockTransfersMessage(account.transfers_blocked_message || "");
                                          setBlockTransfersDialogOpen(true);
                                        }}
                                      >
                                        <Ban className="h-4 w-4 mr-1" />
                                        {account.transfers_blocked ? "Unblock Transfers" : "Block Transfers"}
                                      </Button>
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                          setAccountToDelete(account);
                                          setDeleteDialogOpen(true);
                                        }}
                                      >
                                        <Trash2 className="h-4 w-4 mr-1" />
                                        Delete
                                      </Button>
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

      {/* Add Transaction Dialog */}
      <Dialog open={transactionDialogOpen} onOpenChange={setTransactionDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Transaction</DialogTitle>
            <DialogDescription>
              Create a new transaction for account {transactionAccount?.account_number}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="transaction-type">Transaction Type</Label>
              <Select value={transactionType} onValueChange={setTransactionType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select transaction type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deposit">Deposit</SelectItem>
                  <SelectItem value="withdrawal">Withdrawal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={transactionAmount}
                onChange={(e) => setTransactionAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Enter transaction description..."
                value={transactionDescription}
                onChange={(e) => setTransactionDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transaction-date">Transaction Date</Label>
              <Input
                id="transaction-date"
                type="date"
                value={transactionDate ? format(transactionDate, "yyyy-MM-dd") : ""}
                onChange={(e) => {
                  const date = new Date(e.target.value);
                  if (!isNaN(date.getTime())) {
                    setTransactionDate(date);
                  }
                }}
                placeholder="YYYY-MM-DD"
                max={format(new Date(), "yyyy-MM-dd")}
              />
              <p className="text-xs text-muted-foreground">
                Format: YYYY-MM-DD (e.g., {format(new Date(), "yyyy-MM-dd")})
              </p>
            </div>
          </div>
          
          <div className="flex gap-2 justify-end pt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setTransactionDialogOpen(false);
                setTransactionType("");
                setTransactionAmount("");
                setTransactionDescription("");
                setTransactionDate(new Date());
              }}
              disabled={transactionLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddTransaction}
              disabled={transactionLoading || !transactionType || !transactionAmount || !transactionDescription}
            >
              {transactionLoading ? "Processing..." : "Add Transaction"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transfer Limit Dialog */}
      <TransferLimitDialog
        isOpen={transferLimitDialogOpen}
        onClose={() => {
          setTransferLimitDialogOpen(false);
          setTransferLimitAccount(null);
        }}
        accountId={transferLimitAccount?.id || ''}
        accountNumber={transferLimitAccount?.account_number || ''}
        onSuccess={() => {
          // Optionally refresh accounts or show success message
        }}
      />

      {/* Delete Account Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Account</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete account <strong>{accountToDelete?.account_number}</strong>?
              <br /><br />
              <span className="text-destructive font-medium">
                This action is irreversible and will delete:
              </span>
              <ul className="list-disc list-inside mt-2 text-sm text-muted-foreground">
                <li>All transactions for this account</li>
                <li>All transfers involving this account</li>
                <li>All check deposits for this account</li>
                <li>All crypto deposits for this account</li>
                <li>All account statements</li>
                <li>All foreign remittances</li>
                <li>All bill payments</li>
              </ul>
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 justify-end pt-4">
            <Button 
              variant="outline" 
              onClick={() => {
                setDeleteDialogOpen(false);
                setAccountToDelete(null);
              }}
              disabled={deleteLoading}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDeleteAccount}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Deleting..." : "Delete Account"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Block Transfers Dialog */}
      <Dialog open={blockTransfersDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setBlockTransfersDialogOpen(false);
          setAccountToBlock(null);
          setBlockTransfersMessage("");
        }
      }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Ban className="h-5 w-5" />
              {accountToBlock?.transfers_blocked ? "Unblock Transfers" : "Block Transfers"}
            </DialogTitle>
            <DialogDescription>
              {accountToBlock?.transfers_blocked 
                ? `Allow transfers from account ${accountToBlock?.account_number}`
                : `Block all transfers from account ${accountToBlock?.account_number}`
              }
            </DialogDescription>
          </DialogHeader>
          
          {accountToBlock?.transfers_blocked ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 dark:bg-green-950/20 dark:border-green-900/50">
                <p className="text-sm text-green-800 dark:text-green-400">
                  Unblocking this account will allow the user to make transfers again.
                </p>
              </div>
              <div className="flex gap-2 justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setBlockTransfersDialogOpen(false);
                    setAccountToBlock(null);
                    setBlockTransfersMessage("");
                  }}
                  disabled={blockTransfersLoading}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={() => handleToggleTransferBlock(false)}
                  disabled={blockTransfersLoading}
                >
                  {blockTransfersLoading ? "Processing..." : "Unblock Transfers"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-sm text-destructive font-medium">
                  ⚠️ Warning: This will prevent all transfers from this account.
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="block-message">Block Message *</Label>
                <textarea
                  id="block-message"
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Enter the message to display when a transfer is attempted from this account..."
                  value={blockTransfersMessage}
                  onChange={(e) => setBlockTransfersMessage(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  This message will be shown to the user when they attempt a transfer.
                </p>
              </div>
              
              <div className="flex gap-2 justify-end">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setBlockTransfersDialogOpen(false);
                    setAccountToBlock(null);
                    setBlockTransfersMessage("");
                  }}
                  disabled={blockTransfersLoading}
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive"
                  onClick={() => handleToggleTransferBlock(true)}
                  disabled={blockTransfersLoading || !blockTransfersMessage.trim()}
                >
                  {blockTransfersLoading ? "Processing..." : "Block Transfers"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
};
