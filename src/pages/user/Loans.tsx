import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, Calendar, TrendingUp, FileText, Plus, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatAmount } from "@/lib/utils";

export const Loans = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loans, setLoans] = useState<any[]>([]);
  const [loanApplications, setLoanApplications] = useState<any[]>([]);
  const [loanPayments, setLoanPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [applicationForm, setApplicationForm] = useState({
    requested_amount: '',
    loan_type: 'personal',
    loan_purpose: '',
    employment_status: 'employed',
    monthly_income: ''
  });

  useEffect(() => {
    if (user) {
      fetchLoansData();
    }
  }, [user]);

  const fetchLoansData = async () => {
    try {
      const [loansResult, applicationsResult, paymentsResult] = await Promise.all([
        supabase.from('loans').select('*').eq('user_id', user?.id),
        supabase.from('loan_applications').select('*').eq('user_id', user?.id).order('created_at', { ascending: false }),
        supabase
          .from('loan_payments')
          .select('*, loans!inner(user_id)')
          .eq('loans.user_id', user?.id)
          .order('payment_date', { ascending: false })
      ]);

      if (loansResult.error) throw loansResult.error;
      if (applicationsResult.error) throw applicationsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      setLoans(loansResult.data || []);
      setLoanApplications(applicationsResult.data || []);
      setLoanPayments(paymentsResult.data || []);
    } catch (error) {
      console.error('Error fetching loans data:', error);
      toast({
        title: "Error",
        description: "Failed to load loans data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const { error } = await supabase
        .from('loan_applications')
        .insert([{
          user_id: user?.id,
          requested_amount: parseFloat(applicationForm.requested_amount),
          loan_type: applicationForm.loan_type,
          loan_purpose: applicationForm.loan_purpose,
          employment_status: applicationForm.employment_status,
          monthly_income: parseFloat(applicationForm.monthly_income)
        }]);

      if (error) throw error;

      toast({
        title: "Application Submitted",
        description: "Your loan application has been submitted for review",
      });

      setShowApplicationForm(false);
      setApplicationForm({
        requested_amount: '',
        loan_type: 'personal',
        loan_purpose: '',
        employment_status: 'employed',
        monthly_income: ''
      });
      fetchLoansData();
    } catch (error) {
      console.error('Error submitting application:', error);
      toast({
        title: "Error",
        description: "Failed to submit loan application",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: "secondary" as const, icon: Clock, label: "Pending" },
      approved: { variant: "default" as const, icon: CheckCircle, label: "Approved" },
      denied: { variant: "destructive" as const, icon: AlertCircle, label: "Denied" },
      active: { variant: "default" as const, icon: TrendingUp, label: "Active" },
      completed: { variant: "secondary" as const, icon: CheckCircle, label: "Completed" },
      defaulted: { variant: "destructive" as const, icon: AlertCircle, label: "Defaulted" }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">My Loans</h1>
          <p className="text-muted-foreground">Manage your loans and applications</p>
        </div>
        <Dialog open={showApplicationForm} onOpenChange={setShowApplicationForm}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Apply for Loan
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Apply for a Loan</DialogTitle>
              <DialogDescription>
                Fill out the application form below to apply for a loan.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleApplicationSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">Requested Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    placeholder="50000"
                    value={applicationForm.requested_amount}
                    onChange={(e) => setApplicationForm(prev => ({ ...prev, requested_amount: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="loan-type">Loan Type</Label>
                  <Select value={applicationForm.loan_type} onValueChange={(value) => setApplicationForm(prev => ({ ...prev, loan_type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="personal">Personal</SelectItem>
                      <SelectItem value="auto">Auto</SelectItem>
                      <SelectItem value="mortgage">Mortgage</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="purpose">Loan Purpose</Label>
                <Textarea
                  id="purpose"
                  placeholder="Describe the purpose of this loan..."
                  value={applicationForm.loan_purpose}
                  onChange={(e) => setApplicationForm(prev => ({ ...prev, loan_purpose: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="employment">Employment Status</Label>
                  <Select value={applicationForm.employment_status} onValueChange={(value) => setApplicationForm(prev => ({ ...prev, employment_status: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employed">Employed</SelectItem>
                      <SelectItem value="self-employed">Self Employed</SelectItem>
                      <SelectItem value="unemployed">Unemployed</SelectItem>
                      <SelectItem value="retired">Retired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="income">Monthly Income</Label>
                  <Input
                    id="income"
                    type="number"
                    step="0.01"
                    placeholder="5000"
                    value={applicationForm.monthly_income}
                    onChange={(e) => setApplicationForm(prev => ({ ...prev, monthly_income: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowApplicationForm(false)}>
                  Cancel
                </Button>
                <Button type="submit">Submit Application</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Active Loans Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{loans.filter(l => l.status === 'active').length}</div>
                <p className="text-xs text-muted-foreground">
                  Total outstanding balance: ${formatAmount(loans.reduce((sum, loan) => sum + (loan.remaining_balance || 0), 0))}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Payment</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${formatAmount(loans.reduce((sum, loan) => sum + (loan.monthly_payment || 0), 0))}</div>
                <p className="text-xs text-muted-foreground">
                  Total monthly obligation
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Payment Score</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">Good</div>
                <p className="text-xs text-muted-foreground">
                  On-time payment history
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Active Loans List */}
          <Card>
            <CardHeader>
              <CardTitle>Active Loans</CardTitle>
              <CardDescription>Your current loan accounts</CardDescription>
            </CardHeader>
            <CardContent>
              {loans.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No active loans found</p>
                  <p className="text-sm text-muted-foreground">Apply for a loan to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {loans.map((loan) => (
                    <div key={loan.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold capitalize">{loan.loan_type} Loan</h3>
                          <p className="text-sm text-muted-foreground">
                            ${formatAmount(loan.principal_amount || 0)} at {loan.interest_rate}% APR
                          </p>
                        </div>
                        {getStatusBadge(loan.status)}
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Remaining Balance</p>
                          <p className="font-semibold">${formatAmount(loan.remaining_balance || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Monthly Payment</p>
                          <p className="font-semibold">${formatAmount(loan.monthly_payment || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Term</p>
                          <p className="font-semibold">{loan.term_months} months</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Maturity Date</p>
                          <p className="font-semibold">
                            {loan.maturity_date ? new Date(loan.maturity_date).toLocaleDateString() : 'N/A'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="applications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Loan Applications</CardTitle>
              <CardDescription>Track your loan application status</CardDescription>
            </CardHeader>
            <CardContent>
              {loanApplications.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No loan applications found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {loanApplications.map((application) => (
                    <div key={application.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold capitalize">{application.loan_type} Loan Application</h3>
                          <p className="text-sm text-muted-foreground">
                            ${formatAmount(application.requested_amount || 0)} requested
                          </p>
                        </div>
                        {getStatusBadge(application.status)}
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Applied Date</p>
                          <p className="font-semibold">
                            {new Date(application.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Purpose</p>
                          <p className="font-semibold">{application.loan_purpose || 'Not specified'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Employment</p>
                          <p className="font-semibold capitalize">{application.employment_status}</p>
                        </div>
                      </div>
                      
                      {application.admin_notes && (
                        <>
                          <Separator className="my-3" />
                          <div>
                            <p className="text-xs text-muted-foreground">Admin Notes</p>
                            <p className="text-sm">{application.admin_notes}</p>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>Your loan payment transaction history</CardDescription>
            </CardHeader>
            <CardContent>
              {loanPayments.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No payment history found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {loanPayments.map((payment) => (
                    <div key={payment.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold">Payment #{payment.reference_number}</h3>
                          <p className="text-sm text-muted-foreground">
                            Payment Date: {new Date(payment.payment_date).toLocaleDateString()}
                          </p>
                        </div>
                        {getStatusBadge(payment.status)}
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Total Payment</p>
                          <p className="font-semibold">${formatAmount(payment.payment_amount || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Principal</p>
                          <p className="font-semibold">${formatAmount(payment.principal_amount || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Interest</p>
                          <p className="font-semibold">${formatAmount(payment.interest_amount || 0)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Remaining Balance</p>
                          <p className="font-semibold">${formatAmount(payment.remaining_balance || 0)}</p>
                        </div>
                      </div>
                    </div>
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