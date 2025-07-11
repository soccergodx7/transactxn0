import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  FileText, 
  Download, 
  Calendar as CalendarIcon, 
  Filter,
  Eye,
  Search
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatAmount } from "@/lib/utils";

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
}

interface Statement {
  id: string;
  account_id: string;
  statement_period_start: string;
  statement_period_end: string;
  opening_balance: number;
  closing_balance: number;
  total_deposits: number;
  total_withdrawals: number;
  transaction_count: number;
  created_at: string;
}

interface Transaction {
  id: string;
  transaction_type: string;
  amount: number;
  description: string;
  created_at: string;
  status: string;
}

export const Statements = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [accountFilter, setAccountFilter] = useState("all");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [statements, setStatements] = useState<Statement[]>([]);
  const [selectedStatement, setSelectedStatement] = useState<Statement | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (user) {
      fetchAccountsAndStatements();
    }
  }, [user]);

  const fetchAccountsAndStatements = async () => {
    try {
      const { data: accountsData, error: accountsError } = await supabase
        .from('accounts')
        .select('*')
        .eq('user_id', user?.id);

      if (accountsError) throw accountsError;
      setAccounts(accountsData || []);

      if (accountsData && accountsData.length > 0) {
        const accountIds = accountsData.map(acc => acc.id);
        
        const { data: statementsData, error: statementsError } = await supabase
          .from('account_statements')
          .select('*')
          .in('account_id', accountIds)
          .order('statement_period_start', { ascending: false });

        if (statementsError) throw statementsError;
        setStatements(statementsData || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredStatements = statements.filter(statement => {
    if (accountFilter !== "all") {
      const account = accounts.find(acc => acc.id === statement.account_id);
      if (!account || account.account_type.toLowerCase() !== accountFilter) {
        return false;
      }
    }
    return true;
  });

  const generateStatement = async (accountId: string) => {
    setGenerating(true);
    try {
      const currentDate = new Date();
      const { data, error } = await supabase
        .rpc('generate_monthly_statement', {
          p_account_id: accountId,
          p_year: currentDate.getFullYear(),
          p_month: currentDate.getMonth() + 1
        });

      if (error) throw error;

      toast({
        title: "Statement Generated",
        description: "Statement has been generated successfully.",
      });

      fetchAccountsAndStatements();
    } catch (error) {
      console.error('Error generating statement:', error);
      toast({
        title: "Generation Failed",
        description: "Unable to generate statement. Please try again.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = (statement: Statement) => {
    const account = accounts.find(acc => acc.id === statement.account_id);
    const startDate = new Date(statement.statement_period_start).toLocaleDateString();
    const endDate = new Date(statement.statement_period_end).toLocaleDateString();
    
    let content = `STARBANK ACCOUNT STATEMENT\n`;
    content += `Account: ${account?.account_type} - ${account?.account_number}\n`;
    content += `Statement Period: ${startDate} - ${endDate}\n`;
    content += `\n`;
    content += `SUMMARY:\n`;
    content += `Opening Balance: $${formatAmount(statement.opening_balance)}\n`;
    content += `Total Deposits: $${formatAmount(statement.total_deposits)}\n`;
    content += `Total Withdrawals: $${formatAmount(statement.total_withdrawals)}\n`;
    content += `Closing Balance: $${formatAmount(statement.closing_balance)}\n`;
    content += `Total Transactions: ${statement.transaction_count}\n`;
    content += `\n`;
    content += `Generated on: ${new Date().toLocaleDateString()}\n`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `statement-${account?.account_number}-${startDate.replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);

    toast({
      title: "Download Started",
      description: "Your statement is being downloaded.",
    });
  };

  const handleView = async (statement: Statement) => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('account_id', statement.account_id)
        .gte('created_at', statement.statement_period_start)
        .lte('created_at', statement.statement_period_end)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setTransactions(data || []);
      setSelectedStatement(statement);
      setViewDialogOpen(true);
    } catch (error) {
      console.error('Error fetching statement transactions:', error);
      toast({
        title: "Error",
        description: "Unable to load statement details.",
        variant: "destructive",
      });
    }
  };


  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">Account Statements</h1>
        <p className="text-muted-foreground">View and download your account statements</p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filter Statements
          </CardTitle>
          <CardDescription>
            Filter statements by account type and date range
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Account Type</label>
              <Select value={accountFilter} onValueChange={setAccountFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Select account type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Accounts</SelectItem>
                  {Array.from(new Set(accounts.map(acc => acc.account_type.toLowerCase()))).map(type => (
                    <SelectItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Date Range</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Actions</label>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1">
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
                <Button 
                  onClick={() => accountFilter !== "all" ? generateStatement(accounts.find(acc => acc.account_type.toLowerCase() === accountFilter)?.id || '') : null}
                  disabled={accountFilter === "all" || generating}
                  className="flex-1"
                >
                  {generating ? "Generating..." : "Generate"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statements List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Available Statements ({filteredStatements.length})
          </CardTitle>
          <CardDescription>
            Your account statements are available for download
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredStatements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2" />
              <p>No statements available</p>
              <p className="text-sm mt-2">Generate your first statement using the button above.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStatements.map((statement) => {
                const account = accounts.find(acc => acc.id === statement.account_id);
                const startDate = new Date(statement.statement_period_start).toLocaleDateString();
                const endDate = new Date(statement.statement_period_end).toLocaleDateString();
                
                return (
                  <div
                    key={statement.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium">Statement: {startDate} - {endDate}</h3>
                          <Badge variant="outline">{account?.account_type}</Badge>
                          <Badge className="bg-green-100 text-green-800">Available</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>
                            {statement.transaction_count} transactions
                          </span>
                          <span>•</span>
                          <span>Ending balance: ${formatAmount(statement.closing_balance)}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleView(statement)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(statement)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Statements</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statements.length}</div>
            <p className="text-xs text-muted-foreground">
              Across all accounts
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Downloads</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {statements.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Ready for download
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              0
            </div>
            <p className="text-xs text-muted-foreground">
              Being generated
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Help Section */}
      <Card>
        <CardHeader>
          <CardTitle>Statement Information</CardTitle>
          <CardDescription>
            Important details about your account statements
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="font-medium">Statement Schedule</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Monthly statements are generated on the 1st of each month</li>
                <li>• Statements are available for download within 3-5 business days</li>
                <li>• Statements include all transactions from the previous month</li>
                <li>• You can download statements for up to 7 years</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium">Need Help?</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Missing a statement? Contact our support team</li>
                <li>• Need a custom date range? Use the generate feature</li>
                <li>• Statements are available in PDF format</li>
                <li>• All downloads are secure and encrypted</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statement View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Statement Details</DialogTitle>
          </DialogHeader>
          {selectedStatement && (
            <div className="space-y-6">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h3 className="font-semibold mb-3">Statement Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Period</p>
                    <p className="font-medium">
                      {new Date(selectedStatement.statement_period_start).toLocaleDateString()} - 
                      {new Date(selectedStatement.statement_period_end).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Opening Balance</p>
                    <p className="font-medium">${formatAmount(selectedStatement.opening_balance)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Closing Balance</p>
                    <p className="font-medium">${formatAmount(selectedStatement.closing_balance)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Transactions</p>
                    <p className="font-medium">{selectedStatement.transaction_count}</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-3">Transaction History</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {transactions.map((transaction) => (
                    <div key={transaction.id} className="flex justify-between items-center p-3 border rounded">
                      <div>
                        <p className="font-medium">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(transaction.created_at).toLocaleDateString()} • {transaction.transaction_type}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${transaction.transaction_type === 'deposit' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.transaction_type === 'deposit' ? '+' : '-'}${formatAmount(Math.abs(transaction.amount))}
                        </p>
                        <Badge variant={transaction.status === 'completed' ? 'default' : 'secondary'} className="text-xs">
                          {transaction.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};