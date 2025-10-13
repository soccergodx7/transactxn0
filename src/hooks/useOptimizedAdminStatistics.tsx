import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AdminStats {
  totalUsers: number;
  userGrowth: string;
  transactionsToday: number;
  totalBalance: number;
  openTickets: number;
  isLoading: boolean;
}

export const useOptimizedAdminStatistics = (): AdminStats => {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    userGrowth: "+0%",
    transactionsToday: 0,
    totalBalance: 0,
    openTickets: 0,
    isLoading: true,
  });

  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        // Use materialized view for fast statistics
        const { data: statsData } = await (supabase as any)
          .from('admin_stats_view')
          .select('*')
          .single();

        if (statsData) {
          // Calculate growth percentage
          const growth = (statsData as any).new_users_today > 0 ? 
            Math.round(((statsData as any).new_users_today / Math.max((statsData as any).total_users - (statsData as any).new_users_today, 1)) * 100) : 0;
          const userGrowth = growth > 0 ? `+${growth}%` : `${growth}%`;

          setStats({
            totalUsers: (statsData as any).total_users || 0,
            userGrowth,
            transactionsToday: (statsData as any).transactions_today || 0,
            totalBalance: (statsData as any).total_balance || 0,
            openTickets: (statsData as any).open_tickets || 0,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error('Error fetching admin statistics:', error);
        // Fallback to refresh materialized view and retry
        try {
          await (supabase as any).rpc('refresh_admin_stats');
          const { data: statsData } = await (supabase as any)
            .from('admin_stats_view')
            .select('*')
            .single();

          if (statsData) {
            const growth = (statsData as any).new_users_today > 0 ? 
              Math.round(((statsData as any).new_users_today / Math.max((statsData as any).total_users - (statsData as any).new_users_today, 1)) * 100) : 0;
            const userGrowth = growth > 0 ? `+${growth}%` : `${growth}%`;

            setStats({
              totalUsers: (statsData as any).total_users || 0,
              userGrowth,
              transactionsToday: (statsData as any).transactions_today || 0,
              totalBalance: (statsData as any).total_balance || 0,
              openTickets: (statsData as any).open_tickets || 0,
              isLoading: false,
            });
          }
        } catch (fallbackError) {
          console.error('Fallback error:', fallbackError);
          setStats(prev => ({ ...prev, isLoading: false }));
        }
      }
    };

    fetchStatistics();

    // Set up periodic refresh every 5 minutes for real-time updates
    const interval = setInterval(() => {
      (supabase as any).rpc('refresh_admin_stats').then(fetchStatistics);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return stats;
};