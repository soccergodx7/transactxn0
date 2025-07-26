import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { formatAmount } from "@/lib/utils";
import { Activity } from "lucide-react";

interface Transaction {
  id: string;
  transaction_type: string;
  amount: number;
  description: string;
  status: string;
  created_at: string;
  account_id: string;
  reference_number: string;
  accounts?: {
    account_number: string;
    user_id: string;
    profiles?: {
      full_name: string;
    };
  };
}

export const AdminTransactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        // Fetch regular transactions
        const { data: transactionsData } = await supabase
          .from('transactions')
          .select(`
            *,
            accounts(
              account_number,
              user_id,
              profiles(full_name)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(50);

        // Fetch international transfers (foreign remittances)
        const { data: remittancesData } = await supabase
          .from('foreign_remittances')
          .select(`
            *,
            accounts!foreign_remittances_from_account_id_fkey(
              account_number,
              user_id,
              profiles(full_name)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(50);

        // Combine and format transactions
        const regularTransactions = transactionsData || [];
        const remittanceTransactions = (remittancesData || []).map((remittance: any) => ({
          id: remittance.id,
          account_id: remittance.from_account_id,
          transaction_type: 'withdrawal',
          amount: remittance.amount,
          description: `International Transfer to ${remittance.recipient_name}`,
          reference_number: remittance.reference_number,
          status: remittance.status,
          created_at: remittance.created_at,
          recipient_name: remittance.recipient_name,
          accounts: remittance.accounts
        }));

        // Combine and sort by date
        const allTransactions = [...regularTransactions, ...remittanceTransactions]
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 50);

        setTransactions(allTransactions);
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchTransactions();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'deposit': return 'bg-green-100 text-green-800';
      case 'withdrawal': return 'bg-red-100 text-red-800';
      case 'transfer': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-banking">
        <CardHeader>
          <CardTitle className="text-primary flex items-center space-x-2">
            <Activity className="h-5 w-5" />
            <span>All Transactions</span>
          </CardTitle>
          <CardDescription>
            Complete transaction history across all accounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>User/Account</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <Badge className={getTypeColor(transaction.transaction_type)}>
                          {transaction.transaction_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        ${formatAmount(transaction.amount)}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {transaction.description || 'N/A'}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{transaction.accounts?.profiles?.full_name || 'Unknown'}</div>
                          <div className="text-sm text-muted-foreground font-mono">
                            {transaction.accounts?.account_number || 'Unknown'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(transaction.status)}>
                          {transaction.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {transaction.reference_number || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {new Date(transaction.created_at).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};