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
        const { data: statsData } = await supabase
          .from('admin_stats_view')
          .select('*')
          .single();

        if (statsData) {
          // Calculate growth percentage
          const growth = statsData.new_users_today > 0 ? 
            Math.round((statsData.new_users_today / Math.max(statsData.total_users - statsData.new_users_today, 1)) * 100) : 0;
          const userGrowth = growth > 0 ? `+${growth}%` : `${growth}%`;

          setStats({
            totalUsers: statsData.total_users || 0,
            userGrowth,
            transactionsToday: statsData.transactions_today || 0,
            totalBalance: statsData.total_balance || 0,
            openTickets: statsData.open_tickets || 0,
            isLoading: false,
          });
        }
      } catch (error) {
        console.error('Error fetching admin statistics:', error);
        // Fallback to refresh materialized view and retry
        try {
          await supabase.rpc('refresh_admin_stats');
          const { data: statsData } = await supabase
            .from('admin_stats_view')
            .select('*')
            .single();

          if (statsData) {
            const growth = statsData.new_users_today > 0 ? 
              Math.round((statsData.new_users_today / Math.max(statsData.total_users - statsData.new_users_today, 1)) * 100) : 0;
            const userGrowth = growth > 0 ? `+${growth}%` : `${growth}%`;

            setStats({
              totalUsers: statsData.total_users || 0,
              userGrowth,
              transactionsToday: statsData.transactions_today || 0,
              totalBalance: statsData.total_balance || 0,
              openTickets: statsData.open_tickets || 0,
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
      supabase.rpc('refresh_admin_stats').then(fetchStatistics);
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  return stats;
};