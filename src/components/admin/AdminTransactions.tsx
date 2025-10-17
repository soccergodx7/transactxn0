import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatAmount } from "@/lib/utils";
import { AdminCreatedTransactions } from "./AdminCreatedTransactions";

interface Transaction {
  id: string;
  account_id?: string;
  transaction_type: string;
  amount: number;
  description: string;
  created_at: string;
  status: string;
  type?: string;
  user_name?: string;
  user_email?: string;
  account_number?: string;
  account_type?: string;
}

export const AdminTransactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setIsLoading(true);
        
        // Fetch regular transactions
        const { data: transactionsData, error: transactionsError } = await supabase
          .from('transactions')
          .select(`
            *,
            accounts(
              account_number, 
              account_type, 
              user_id,
              profiles(full_name, email)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(25);

        if (transactionsError) throw transactionsError;

        // Fetch foreign remittances
        const { data: remittancesData, error: remittancesError } = await supabase
          .from('foreign_remittances')
          .select(`
            *,
            profiles(full_name, email)
          `)
          .order('created_at', { ascending: false })
          .limit(25);

        if (remittancesError) throw remittancesError;

        // Fetch check deposits
        const { data: checkDepositsData, error: checkDepositsError } = await supabase
          .from('check_deposits')
          .select(`
            *,
            accounts(
              account_number,
              account_type,
              user_id,
              profiles(full_name, email)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(25);

        if (checkDepositsError) throw checkDepositsError;

        // Fetch crypto deposits
        const { data: cryptoDepositsData, error: cryptoDepositsError } = await supabase
          .from('crypto_deposits')
          .select(`
            *,
            accounts(
              account_number,
              account_type,
              user_id,
              profiles(full_name, email)
            )
          `)
          .order('created_at', { ascending: false })
          .limit(25);

        if (cryptoDepositsError) throw cryptoDepositsError;

        // Format regular transactions
        const regularTransactions: Transaction[] = await Promise.all((transactionsData || []).map(async t => {
          const accounts = t.accounts as any;
          let userName = 'Unknown';
          let userEmail = '';
          
          if (accounts?.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, email')
              .eq('id', accounts.user_id)
              .single();
            
            if (profile) {
              userName = profile.full_name;
              userEmail = profile.email;
            }
          }
          
          return {
            id: t.id,
            account_id: t.account_id,
            transaction_type: t.transaction_type || 'transaction',
            amount: t.amount,
            description: t.description,
            created_at: t.created_at,
            status: t.status,
            type: t.transaction_type || 'transaction',
            user_name: userName,
            user_email: userEmail,
            account_number: accounts?.account_number,
            account_type: accounts?.account_type
          };
        }));

        // Format remittance transactions
        const remittanceTransactions: Transaction[] = await Promise.all((remittancesData || []).map(async r => {
          const profiles = r.profiles as any;
          let userName = 'Unknown';
          let userEmail = '';
          
          if (r.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, email')
              .eq('id', r.user_id)
              .single();
            
            if (profile) {
              userName = profile.full_name;
              userEmail = profile.email;
            }
          }
          
          return {
            id: r.id,
            account_id: r.account_id,
            transaction_type: 'international_transfer',
            amount: r.amount,
            description: `International Transfer to ${r.recipient_name}`,
            created_at: r.created_at,
            status: r.status,
            type: 'international_transfer',
            user_name: userName,
            user_email: userEmail,
            account_number: 'N/A',
            account_type: 'International'
          };
        }));

        // Format check deposit transactions
        const checkDepositTransactions: Transaction[] = await Promise.all((checkDepositsData || []).map(async cd => {
          const accounts = cd.accounts as any;
          let userName = 'Unknown';
          let userEmail = '';
          
          if (accounts?.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, email')
              .eq('id', accounts.user_id)
              .single();
            
            if (profile) {
              userName = profile.full_name;
              userEmail = profile.email;
            }
          }
          
          return {
            id: cd.id,
            account_id: cd.account_id,
            transaction_type: 'deposit',
            amount: cd.amount,
            description: `Check Deposit #${cd.check_number}`,
            created_at: cd.created_at,
            status: cd.status,
            type: 'deposit',
            user_name: userName,
            user_email: userEmail,
            account_number: accounts?.account_number,
            account_type: accounts?.account_type
          };
        }));

        // Format crypto deposit transactions
        const cryptoDepositTransactions: Transaction[] = await Promise.all((cryptoDepositsData || []).map(async cd => {
          const accounts = cd.accounts as any;
          let userName = 'Unknown';
          let userEmail = '';
          
          if (accounts?.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('full_name, email')
              .eq('id', accounts.user_id)
              .single();
            
            if (profile) {
              userName = profile.full_name;
              userEmail = profile.email;
            }
          }
          
          return {
            id: cd.id,
            account_id: cd.account_id,
            transaction_type: 'deposit',
            amount: cd.amount,
            description: `${cd.crypto_type} Crypto Deposit`,
            created_at: cd.created_at,
            status: cd.status,
            type: 'deposit',
            user_name: userName,
            user_email: userEmail,
            account_number: accounts?.account_number,
            account_type: accounts?.account_type
          };
        }));

        const allTransactions = [
          ...regularTransactions, 
          ...remittanceTransactions,
          ...checkDepositTransactions,
          ...cryptoDepositTransactions
        ]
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
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case 'deposit': return 'bg-green-100 text-green-800';
      case 'withdrawal': return 'bg-red-100 text-red-800';
      case 'transfer': return 'bg-blue-100 text-blue-800';
      case 'international_transfer': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="all" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            All Transactions
          </TabsTrigger>
          <TabsTrigger value="admin" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Admin Transactions
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="all" className="space-y-4">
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
                <div className="flex items-center justify-center py-8">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">Date</th>
                        <th className="text-left p-3 font-medium">User</th>
                        <th className="text-left p-3 font-medium">Account</th>
                        <th className="text-left p-3 font-medium">Type</th>
                        <th className="text-left p-3 font-medium">Description</th>
                        <th className="text-right p-3 font-medium">Amount</th>
                        <th className="text-center p-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id} className="border-b hover:bg-gray-50">
                          <td className="p-3 text-sm">
                            {new Date(transaction.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-3">
                            <div>
                              <p className="font-medium text-sm">{transaction.user_name || 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground">{transaction.user_email}</p>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <p className="font-medium text-sm capitalize">{transaction.account_type}</p>
                              <p className="text-xs text-muted-foreground">{transaction.account_number}</p>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge className={getTypeColor(transaction.type || transaction.transaction_type)}>
                              {(transaction.type || transaction.transaction_type)?.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </td>
                          <td className="p-3 text-sm max-w-xs truncate">
                            {transaction.description}
                          </td>
                          <td className="p-3 text-right font-semibold">
                            ${formatAmount(transaction.amount || 0)}
                          </td>
                          <td className="p-3 text-center">
                            <Badge className={getStatusColor(transaction.status)}>
                              {transaction.status?.toUpperCase()}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {transactions.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No transactions found
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="admin" className="space-y-4">
          <AdminCreatedTransactions />
        </TabsContent>
      </Tabs>
    </div>
  );
};