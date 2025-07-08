import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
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

interface Statement {
  id: string;
  period: string;
  startDate: string;
  endDate: string;
  accountType: string;
  status: 'available' | 'processing' | 'pending';
  transactions: number;
  balance: number;
  fileSize: string;
}

export const Statements = () => {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [accountFilter, setAccountFilter] = useState("all");
  
  const [statements] = useState<Statement[]>([
    {
      id: "1",
      period: "January 2024",
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      accountType: "Checking",
      status: "available",
      transactions: 45,
      balance: 4225.22,
      fileSize: "342 KB"
    },
    {
      id: "2",
      period: "December 2023",
      startDate: "2023-12-01", 
      endDate: "2023-12-31",
      accountType: "Checking",
      status: "available",
      transactions: 38,
      balance: 3980.15,
      fileSize: "298 KB"
    },
    {
      id: "3",
      period: "January 2024",
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      accountType: "Savings",
      status: "available",
      transactions: 12,
      balance: 8234.56,
      fileSize: "156 KB"
    },
    {
      id: "4",
      period: "December 2023",
      startDate: "2023-12-01",
      endDate: "2023-12-31",
      accountType: "Savings",
      status: "available",
      transactions: 8,
      balance: 8100.00,
      fileSize: "134 KB"
    },
    {
      id: "5",
      period: "February 2024",
      startDate: "2024-02-01",
      endDate: "2024-02-29",
      accountType: "Checking",
      status: "processing",
      transactions: 0,
      balance: 0,
      fileSize: "N/A"
    }
  ]);

  const filteredStatements = statements.filter(statement => {
    if (accountFilter !== "all" && statement.accountType.toLowerCase() !== accountFilter) {
      return false;
    }
    return true;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'processing': return 'bg-yellow-100 text-yellow-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleDownload = (statement: Statement) => {
    if (statement.status !== 'available') {
      toast({
        title: "Statement Not Available",
        description: "This statement is still being processed. Please try again later.",
        variant: "destructive",
      });
      return;
    }

    // Simulate download
    toast({
      title: "Download Started",
      description: `Downloading ${statement.period} statement for ${statement.accountType} account.`,
    });
  };

  const handleView = (statement: Statement) => {
    if (statement.status !== 'available') {
      toast({
        title: "Statement Not Available",
        description: "This statement is still being processed. Please try again later.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Statement Viewer",
      description: "Statement viewer would open in a new window.",
    });
  };

  const generateStatement = () => {
    toast({
      title: "Statement Generation",
      description: "Custom statement generation is being processed. You'll receive an email when ready.",
    });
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
                  <SelectItem value="checking">Checking</SelectItem>
                  <SelectItem value="savings">Savings</SelectItem>
                  <SelectItem value="credit">Credit</SelectItem>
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
                <Button onClick={generateStatement} className="flex-1">
                  Generate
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
          {filteredStatements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-8 w-8 mx-auto mb-2" />
              <p>No statements found matching your criteria</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredStatements.map((statement) => (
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
                        <h3 className="font-medium">{statement.period}</h3>
                        <Badge variant="outline">{statement.accountType}</Badge>
                        <Badge className={getStatusColor(statement.status)}>
                          {statement.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>
                          {format(new Date(statement.startDate), "MMM dd")} - {format(new Date(statement.endDate), "MMM dd, yyyy")}
                        </span>
                        {statement.status === 'available' && (
                          <>
                            <span>•</span>
                            <span>{statement.transactions} transactions</span>
                            <span>•</span>
                            <span>Ending balance: ${statement.balance.toFixed(2)}</span>
                            <span>•</span>
                            <span>{statement.fileSize}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleView(statement)}
                      disabled={statement.status !== 'available'}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleDownload(statement)}
                      disabled={statement.status !== 'available'}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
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
              {statements.filter(s => s.status === 'available').length}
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
              {statements.filter(s => s.status === 'processing').length}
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
    </div>
  );
};