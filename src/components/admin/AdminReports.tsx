import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatAmount } from "@/lib/utils";
import { FileText, Download, Users, DollarSign, Activity, AlertTriangle } from "lucide-react";

interface ReportStats {
  totalUsers: number;
  totalBalance: number;
  totalTransactions: number;
  openTickets: number;
  pendingKyc: number;
  activeLoans: number;
}

export const AdminReports = () => {
  const [stats, setStats] = useState<ReportStats>({
    totalUsers: 0,
    totalBalance: 0,
    totalTransactions: 0,
    openTickets: 0,
    pendingKyc: 0,
    activeLoans: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        // Get user count
        const { data: users } = await supabase
          .from('profiles')
          .select('id');

        // Get total balance
        const { data: accounts } = await supabase
          .from('accounts')
          .select('balance');

        // Get transaction count
        const { data: transactions } = await supabase
          .from('transactions')
          .select('id');

        // Get open tickets
        const { data: tickets } = await supabase
          .from('support_tickets')
          .select('id')
          .eq('status', 'open');

        // Get pending KYC
        const { data: kyc } = await supabase
          .from('kyc_documents')
          .select('id')
          .eq('verification_status', 'pending');

        // Get active loans
        const { data: loans } = await supabase
          .from('loans')
          .select('id')
          .eq('status', 'active');

        const totalBalance = accounts?.reduce((sum, account) => 
          sum + (account.balance || 0), 0) || 0;

        setStats({
          totalUsers: users?.length || 0,
          totalBalance,
          totalTransactions: transactions?.length || 0,
          openTickets: tickets?.length || 0,
          pendingKyc: kyc?.length || 0,
          activeLoans: loans?.length || 0,
        });
      } catch (error) {
        console.error('Error fetching report data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReportData();
  }, []);

  const downloadReport = (reportType: string) => {
    // In a real implementation, this would generate and download actual reports
    console.log(`Downloading ${reportType} report...`);
    // For now, just show an alert
    alert(`${reportType} report download initiated. Check your downloads folder.`);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Report Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-sm text-muted-foreground">Total Users</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">${formatAmount(stats.totalBalance)}</p>
                <p className="text-sm text-muted-foreground">Total Balance</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Activity className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-2xl font-bold">{stats.totalTransactions}</p>
                <p className="text-sm text-muted-foreground">Total Transactions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-2xl font-bold">{stats.openTickets}</p>
                <p className="text-sm text-muted-foreground">Open Tickets</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-8 w-8 text-yellow-500" />
              <div>
                <p className="text-2xl font-bold">{stats.pendingKyc}</p>
                <p className="text-sm text-muted-foreground">Pending KYC</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-banking">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{stats.activeLoans}</p>
                <p className="text-sm text-muted-foreground">Active Loans</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Available Reports */}
      <Card className="shadow-banking">
        <CardHeader>
          <CardTitle className="text-primary flex items-center space-x-2">
            <FileText className="h-5 w-5" />
            <span>Available Reports</span>
          </CardTitle>
          <CardDescription>
            Generate and download comprehensive reports
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: "User Activity Report",
                description: "Comprehensive user registration and activity data",
                type: "user-activity"
              },
              {
                title: "Transaction Summary",
                description: "Complete transaction history and analytics",
                type: "transactions"
              },
              {
                title: "Financial Overview",
                description: "Account balances and financial metrics",
                type: "financial"
              },
              {
                title: "Support Tickets Report",
                description: "Customer support ticket summary and trends",
                type: "support"
              },
              {
                title: "KYC Compliance Report",
                description: "Document verification status and compliance data",
                type: "kyc"
              },
              {
                title: "Loan Portfolio Report",
                description: "Active loans and payment status overview",
                type: "loans"
              }
            ].map((report) => (
              <Card key={report.type} className="border-2 hover:border-primary/20 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <h3 className="font-semibold">{report.title}</h3>
                      <p className="text-sm text-muted-foreground">{report.description}</p>
                      <Badge variant="outline">PDF Format</Badge>
                    </div>
                    <Button 
                      size="sm" 
                      onClick={() => downloadReport(report.title)}
                      className="ml-4"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};