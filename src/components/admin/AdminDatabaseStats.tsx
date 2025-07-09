import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Database, Table, Users, Activity } from "lucide-react";

interface TableStats {
  tableName: string;
  rowCount: number;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

export const AdminDatabaseStats = () => {
  const [tableStats, setTableStats] = useState<TableStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDatabaseStats = async () => {
      try {
        const tables = [
          { name: 'profiles', description: 'User profiles', icon: Users },
          { name: 'accounts', description: 'Bank accounts', icon: Database },
          { name: 'transactions', description: 'Transaction records', icon: Activity },
          { name: 'support_tickets', description: 'Support tickets', icon: Table },
          { name: 'kyc_documents', description: 'KYC documents', icon: Table },
          { name: 'loan_applications', description: 'Loan applications', icon: Table },
          { name: 'loans', description: 'Active loans', icon: Table },
          { name: 'transfers', description: 'Transfer records', icon: Table },
          { name: 'bill_payments', description: 'Bill payments', icon: Table },
          { name: 'payees', description: 'Saved payees', icon: Table },
        ];

        const stats: TableStats[] = [];

        for (const table of tables) {
          try {
            // Use a type assertion since we know these are valid table names
            const { count, error } = await supabase
              .from(table.name as any)
              .select('*', { count: 'exact', head: true });

            if (!error) {
              stats.push({
                tableName: table.name,
                rowCount: count || 0,
                icon: table.icon,
                description: table.description,
              });
            }
          } catch (err) {
            console.error(`Error fetching stats for ${table.name}:`, err);
            stats.push({
              tableName: table.name,
              rowCount: 0,
              icon: table.icon,
              description: table.description,
            });
          }
        }

        setTableStats(stats);
      } catch (error) {
        console.error('Error fetching database stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDatabaseStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const totalRecords = tableStats.reduce((sum, table) => sum + table.rowCount, 0);

  return (
    <div className="space-y-6">
      {/* Database Overview */}
      <Card className="shadow-banking">
        <CardHeader>
          <CardTitle className="text-primary flex items-center space-x-2">
            <Database className="h-5 w-5" />
            <span>Database Overview</span>
          </CardTitle>
          <CardDescription>
            Current database statistics and table information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg">
              <div className="text-2xl font-bold text-primary">{tableStats.length}</div>
              <div className="text-sm text-muted-foreground">Active Tables</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-r from-green-500/10 to-green-500/5 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{totalRecords}</div>
              <div className="text-sm text-muted-foreground">Total Records</div>
            </div>
            <div className="text-center p-4 bg-gradient-to-r from-blue-500/10 to-blue-500/5 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                <Badge className="bg-green-100 text-green-800">Healthy</Badge>
              </div>
              <div className="text-sm text-muted-foreground">Database Status</div>
            </div>
          </div>

          {/* Table Statistics */}
          <div className="space-y-3">
            <h4 className="font-semibold text-primary">Table Statistics</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tableStats.map((table) => (
                <div 
                  key={table.tableName}
                  className="flex items-center justify-between p-3 bg-card rounded-lg border hover:border-primary/20 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <table.icon className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">{table.tableName}</div>
                      <div className="text-sm text-muted-foreground">{table.description}</div>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono">
                    {table.rowCount.toLocaleString()}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};