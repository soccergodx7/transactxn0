
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatAmount } from "@/lib/utils";
import { DollarSign, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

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

export const AdminLoansTab = () => {
  const { toast } = useToast();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loanApplications, setLoanApplications] = useState<LoanApplication[]>([]);
  const [loansLoading, setLoansLoading] = useState(false);
  const [selectedLoanApplication, setSelectedLoanApplication] = useState<LoanApplication | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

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

  return (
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
  );
};
