import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Calendar, Download, FileText, Filter, Eye, CalendarIcon, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatAmount, formatAccountType } from "@/lib/utils";
import { format } from "date-fns";
import jsPDF from 'jspdf';
import 'jspdf-autotable';

declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  hidden?: boolean;
  currency?: string;
}

interface Statement {
  id: string;
  account_id: string;
  statement_period_start: string;
  statement_period_end: string;
  opening_balance: number;
  closing_balance: number;
  total_credits: number;
  total_debits: number;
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
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [statements, setStatements] = useState<Statement[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedStatement, setSelectedStatement] = useState<Statement | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    accountType: '',
    year: new Date().getFullYear().toString(),
    month: ''
  });

  // Date range state for generating statements
  const [dateRange, setDateRange] = useState<{
    startDate: Date | undefined;
    endDate: Date | undefined;
  }>({
    startDate: undefined,
    endDate: undefined
  });
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchAccountsAndStatements();
    }
  }, [user]);

  const fetchAccountsAndStatements = async () => {
    try {
      setLoading(true);
      
      const [accountsResult, statementsResult] = await Promise.all([
        supabase.from('accounts').select('*').eq('user_id', user?.id).eq('hidden', false),
        supabase.from('account_statements').select('*').eq('user_id', user?.id).order('created_at', { ascending: false })
      ]);

      if (accountsResult.error) throw accountsResult.error;
      if (statementsResult.error) throw statementsResult.error;

      setAccounts(accountsResult.data || []);
      setStatements((statementsResult.data || []) as any);
    } catch (error) {
      console.error('Error fetching accounts and statements:', error);
      toast({
        title: "Error",
        description: "Failed to load statements.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredStatements = statements.filter(statement => {
    const account = accounts.find(acc => acc.id === statement.account_id);
    if (filters.accountType && filters.accountType !== 'all' && account?.account_type !== filters.accountType) return false;
    
    const statementDate = new Date(statement.statement_period_start);
    if (filters.year && statementDate.getFullYear().toString() !== filters.year) return false;
    if (filters.month && filters.month !== 'all' && (statementDate.getMonth() + 1).toString().padStart(2, '0') !== filters.month) return false;
    
    return true;
  });

  const handlePresetChange = (preset: string) => {
    setSelectedPreset(preset);
    const today = new Date();
    let startDate = new Date();
    
    switch (preset) {
      case 'week':
        startDate.setDate(today.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(today.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(today.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(today.getMonth() - 6);
        break;
      case 'custom':
        // Don't set dates - user will pick manually
        setDateRange({ startDate: undefined, endDate: undefined });
        return;
      default:
        return;
    }
    
    setDateRange({ startDate, endDate: today });
  };

  const generateStatementWithRange = async (accountId: string) => {
    if (!dateRange.startDate || !dateRange.endDate) {
      toast({
        title: "Error",
        description: "Please select a date range or preset period.",
        variant: "destructive",
      });
      return;
    }
    
    setGeneratingFor(accountId);
    
    try {
      const { data, error } = await (supabase as any).rpc('generate_custom_statement', {
        p_account_id: accountId,
        p_start_date: dateRange.startDate.toISOString().split('T')[0],
        p_end_date: dateRange.endDate.toISOString().split('T')[0]
      });

      if (error) throw error;

      toast({
        title: "Statement Generated",
        description: `Statement for ${format(dateRange.startDate, 'PPP')} to ${format(dateRange.endDate, 'PPP')} has been generated.`,
      });

      fetchAccountsAndStatements();
    } catch (error) {
      console.error('Error generating statement:', error);
      toast({
        title: "Error",
        description: "Failed to generate statement.",
        variant: "destructive",
      });
    } finally {
      setGeneratingFor(null);
    }
  };

  const generatePDF = async (statement: Statement, account: Account, transactions: Transaction[]) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    // Header with bank logo and name
    doc.setFillColor(25, 25, 112); // Dark blue background
    doc.rect(0, 0, pageWidth, 35, 'F');
    
    // Bank name and logo area
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('Capital Investment Bank', 20, 20);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Personal Banking Services', 20, 28);
    
    // Date generated
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - 70, 25);
    
    // Customer information section
    let yPos = 50;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('ACCOUNT STATEMENT', 20, yPos);
    
    yPos += 15;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    // Customer details
    if (profile) {
      doc.text('Account Holder:', 20, yPos);
      doc.setFont('helvetica', 'bold');
      doc.text(profile.full_name || 'N/A', 70, yPos);
      doc.setFont('helvetica', 'normal');
      
      yPos += 8;
      doc.text('Email:', 20, yPos);
      doc.text(profile.email || 'N/A', 70, yPos);
      
      if (profile.phone) {
        yPos += 8;
        doc.text('Phone:', 20, yPos);
        doc.text(profile.phone, 70, yPos);
      }
      
      if (profile.address) {
        yPos += 8;
        doc.text('Address:', 20, yPos);
        const lines = doc.splitTextToSize(profile.address, 100);
        doc.text(lines, 70, yPos);
        yPos += lines.length * 4;
      }
    }
    
    // Account information
    yPos += 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ACCOUNT INFORMATION', 20, yPos);
    
    yPos += 10;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const accountInfo = [
      ['Account Type:', formatAccountType(account.account_type)],
      ['Account Number:', account.account_number],
      ['Statement Period:', `${new Date(statement.statement_period_start).toLocaleDateString()} - ${new Date(statement.statement_period_end).toLocaleDateString()}`],
      ['Opening Balance:', `$${formatAmount(statement.opening_balance)}`],
      ['Closing Balance:', `$${formatAmount(statement.closing_balance)}`],
      ['Total Credits:', `$${formatAmount(statement.total_credits || 0)}`],
      ['Total Debits:', `$${formatAmount(statement.total_debits || 0)}`],
      ['Transaction Count:', '-']
    ];
    
    accountInfo.forEach(([label, value]) => {
      doc.text(label, 20, yPos);
      doc.setFont('helvetica', 'bold');
      doc.text(value, 80, yPos);
      doc.setFont('helvetica', 'normal');
      yPos += 6;
    });
    
    // Transaction history
    yPos += 15;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TRANSACTION HISTORY', 20, yPos);
    
    yPos += 10;
    
    if (transactions.length > 0) {
      const tableData = transactions.map(transaction => [
        new Date(transaction.created_at).toLocaleDateString(),
        transaction.description || 'Transaction',
        transaction.transaction_type.toUpperCase(),
        transaction.transaction_type === 'deposit' ? `+$${formatAmount(transaction.amount)}` : `-$${formatAmount(transaction.amount)}`,
        transaction.status.toUpperCase()
      ]);
      
      doc.autoTable({
        head: [['Date', 'Description', 'Type', 'Amount', 'Status']],
        body: tableData,
        startY: yPos,
        headStyles: {
          fillColor: [25, 25, 112],
          textColor: [255, 255, 255],
          fontSize: 9,
          fontStyle: 'bold'
        },
        bodyStyles: {
          fontSize: 8,
          cellPadding: 3
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        },
        columnStyles: {
          0: { cellWidth: 25 },
          1: { cellWidth: 60 },
          2: { cellWidth: 20 },
          3: { cellWidth: 25, halign: 'right' },
          4: { cellWidth: 20, halign: 'center' }
        },
        margin: { left: 20, right: 20 }
      });
    } else {
      doc.setFontSize(10);
      doc.text('No transactions found for this period.', 20, yPos);
    }
    
    // Footer
    const footerY = pageHeight - 30;
    doc.setDrawColor(25, 25, 112);
    doc.line(20, footerY, pageWidth - 20, footerY);
    
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Capital Investment Bank - Secure. Reliable. Trusted.', 20, footerY + 8);
    doc.text('Customer Service: 046 020 6520', 20, footerY + 15);
    doc.text('Available 24/7', 20, footerY + 22);
    
    doc.text(`Page 1 of 1`, pageWidth - 40, footerY + 8);
    
    // Save the PDF
    const fileName = `statement-${account.account_number}-${new Date(statement.statement_period_start).toISOString().slice(0,7).replace('-', '')}.pdf`;
    doc.save(fileName);
  };

  const handleDownload = async (statement: Statement) => {
    try {
      const account = accounts.find(acc => acc.id === statement.account_id);
      if (!account) {
        toast({
          title: "Error",
          description: "Account information not found.",
          variant: "destructive",
        });
        return;
      }

      // Fetch transactions for the statement period
      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('account_id', statement.account_id)
        .gte('created_at', statement.statement_period_start)
        .lte('created_at', statement.statement_period_end)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Generate and download PDF
      await generatePDF(statement, account, transactions || []);
      
      toast({
        title: "PDF Downloaded",
        description: "Your statement has been downloaded as a PDF.",
      });
    } catch (error) {
      console.error('Error preparing statement download:', error);
      toast({
        title: "Error",
        description: "Unable to prepare statement for download.",
        variant: "destructive",
      });
    }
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
              <Label htmlFor="accountType">Account Type</Label>
              <Select
                value={filters.accountType}
                onValueChange={(value) => setFilters(prev => ({ ...prev, accountType: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All account types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All account types</SelectItem>
                  <SelectItem value="checking">Checking</SelectItem>
                  <SelectItem value="savings">Savings</SelectItem>
                  <SelectItem value="premium checking">Premium Checking</SelectItem>
                  <SelectItem value="premium savings">Premium Savings</SelectItem>
                  <SelectItem value="high yield savings">High Yield Savings</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Select
                value={filters.year}
                onValueChange={(value) => setFilters(prev => ({ ...prev, year: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - i).map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="month">Month</Label>
              <Select
                value={filters.month}
                onValueChange={(value) => setFilters(prev => ({ ...prev, month: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All months" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All months</SelectItem>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                    <SelectItem key={month} value={month.toString().padStart(2, '0')}>
                      {new Date(2024, month - 1).toLocaleString('default', { month: 'long' })}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Generate Statement Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Generate New Statement
          </CardTitle>
          <CardDescription>
            Select a date range or preset period, then choose an account to generate a statement
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Period Selection */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Period</Label>
              <Select value={selectedPreset} onValueChange={handlePresetChange}>
                <SelectTrigger className="w-full md:w-[280px]">
                  <SelectValue placeholder="Choose a period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="custom">Custom Date Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Custom Date Range Pickers */}
            {selectedPreset === 'custom' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange.startDate ? format(dateRange.startDate, 'PPP') : 'Pick start date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={dateRange.startDate}
                        onSelect={(date) => setDateRange(prev => ({...prev, startDate: date}))}
                        disabled={(date) => date > new Date()}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange.endDate ? format(dateRange.endDate, 'PPP') : 'Pick end date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarComponent
                        mode="single"
                        selected={dateRange.endDate}
                        onSelect={(date) => setDateRange(prev => ({...prev, endDate: date}))}
                        disabled={(date) => 
                          date > new Date() || 
                          (dateRange.startDate ? date < dateRange.startDate : false)
                        }
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}

            {/* Selected Date Range Display */}
            {dateRange.startDate && dateRange.endDate && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm">
                  <strong>Selected Period:</strong> {format(dateRange.startDate, 'PPP')} to {format(dateRange.endDate, 'PPP')}
                </p>
              </div>
            )}
          </div>

          {/* Account Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account) => (
              <div key={account.id} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium">{formatAccountType(account.account_type)}</p>
                    <p className="text-sm text-muted-foreground">{account.account_number}</p>
                  </div>
                  <Badge variant="outline">${formatAmount(account.balance)}</Badge>
                </div>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => generateStatementWithRange(account.id)}
                  disabled={!dateRange.startDate || !dateRange.endDate || generatingFor === account.id}
                >
                  {generatingFor === account.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    'Generate Statement'
                  )}
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Available Statements */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Available Statements
          </CardTitle>
          <CardDescription>
            Download or view your account statements
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredStatements.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No statements found for the selected criteria</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStatements.map((statement) => {
                const account = accounts.find(acc => acc.id === statement.account_id);
                const startDate = new Date(statement.statement_period_start).toLocaleDateString();
                const endDate = new Date(statement.statement_period_end).toLocaleDateString();
                
                return (
                  <div key={statement.id} className="flex flex-col md:flex-row md:items-center justify-between p-4 border rounded-lg gap-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <FileText className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{formatAccountType(account?.account_type || '')} - {account?.account_number}</p>
                        <p className="text-sm text-muted-foreground">
                          {startDate} - {endDate}
                        </p>
                        <div className="flex gap-4 mt-1 text-sm">
                          <span className="text-green-600">+${formatAmount(statement.total_credits || 0)}</span>
                          <span className="text-destructive">-${formatAmount(statement.total_debits || 0)}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleView(statement)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        variant="outline"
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

      {/* Statement View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Statement Details</DialogTitle>
            <DialogDescription>
              {selectedStatement && (
                <>
                  Period: {new Date(selectedStatement.statement_period_start).toLocaleDateString()} - {new Date(selectedStatement.statement_period_end).toLocaleDateString()}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          
          {selectedStatement && (
            <div className="space-y-6">
              {/* Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Opening Balance</p>
                  <p className="text-lg font-semibold">${formatAmount(selectedStatement.opening_balance)}</p>
                </div>
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Closing Balance</p>
                  <p className="text-lg font-semibold">${formatAmount(selectedStatement.closing_balance)}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Credits</p>
                  <p className="text-lg font-semibold text-green-600">${formatAmount(selectedStatement.total_credits || 0)}</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Debits</p>
                  <p className="text-lg font-semibold text-destructive">${formatAmount(selectedStatement.total_debits || 0)}</p>
                </div>
              </div>

              {/* Transactions */}
              <div>
                <h4 className="font-medium mb-3">Transactions ({transactions.length})</h4>
                {transactions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No transactions in this period.</p>
                ) : (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted">
                        <tr>
                          <th className="text-left p-3">Date</th>
                          <th className="text-left p-3">Description</th>
                          <th className="text-left p-3">Type</th>
                          <th className="text-right p-3">Amount</th>
                          <th className="text-center p-3">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {transactions.map((t) => (
                          <tr key={t.id} className="border-t">
                            <td className="p-3">{new Date(t.created_at).toLocaleDateString()}</td>
                            <td className="p-3">{t.description || '-'}</td>
                            <td className="p-3 capitalize">{t.transaction_type}</td>
                            <td className={`p-3 text-right ${t.transaction_type === 'deposit' ? 'text-green-600' : 'text-destructive'}`}>
                              {t.transaction_type === 'deposit' ? '+' : '-'}${formatAmount(t.amount)}
                            </td>
                            <td className="p-3 text-center">
                              <Badge variant={t.status === 'completed' ? 'default' : 'secondary'}>
                                {t.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Statements;
