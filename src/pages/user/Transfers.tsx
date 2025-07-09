import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { InternationalTransfer } from "@/components/transfers/InternationalTransfer";
import { InternalTransferForm } from "@/components/transfers/InternalTransferForm";
import { ExternalTransferForm } from "@/components/transfers/ExternalTransferForm";
import { TransferHistory } from "@/components/transfers/TransferHistory";
import type { Account, Transfer } from "@/components/transfers/types";

export const Transfers = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);

  useEffect(() => {
    if (user) {
      fetchAccounts();
      fetchTransfers();
    }
  }, [user]);

  const fetchAccounts = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('accounts')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'active');

      if (error) throw error;
      setAccounts(data || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const fetchTransfers = async () => {
    try {
      const { data: userAccounts } = await (supabase as any)
        .from('accounts')
        .select('id')
        .eq('user_id', user?.id);

      if (userAccounts && userAccounts.length > 0) {
        const accountIds = userAccounts.map((acc: any) => acc.id);
        
        const { data, error } = await (supabase as any)
          .from('transfers')
          .select('*')
          .or(`from_account_id.in.(${accountIds.join(',')}),to_account_id.in.(${accountIds.join(',')})`)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setTransfers(data || []);
      }
    } catch (error) {
      console.error('Error fetching transfers:', error);
    }
  };

  const handleTransferComplete = () => {
    fetchAccounts();
    fetchTransfers();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">Money Transfers</h1>
        <p className="text-muted-foreground">Send money between accounts or to external recipients</p>
      </div>

      <Tabs defaultValue="transfer" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="transfer">Domestic Transfer</TabsTrigger>
          <TabsTrigger value="foreign">International Transfer</TabsTrigger>
          <TabsTrigger value="history">Transfer History</TabsTrigger>
        </TabsList>

        <TabsContent value="transfer" className="space-y-6">
          <Tabs defaultValue="internal" className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="internal">Between My Accounts</TabsTrigger>
              <TabsTrigger value="external">To External Account</TabsTrigger>
            </TabsList>

            <TabsContent value="internal">
              <InternalTransferForm 
                accounts={accounts} 
                onTransferComplete={handleTransferComplete} 
              />
            </TabsContent>

            <TabsContent value="external">
              <ExternalTransferForm 
                accounts={accounts} 
                onTransferComplete={handleTransferComplete} 
              />
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="foreign">
          <InternationalTransfer />
        </TabsContent>

        <TabsContent value="history">
          <TransferHistory transfers={transfers} />
        </TabsContent>
      </Tabs>
    </div>
  );
};