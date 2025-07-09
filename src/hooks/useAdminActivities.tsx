import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Activity {
  id: string;
  action: string;
  user: string;
  time: string;
  status: 'success' | 'warning' | 'info';
}

export const useAdminActivities = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        // Get recent user registrations
        const { data: newUsers } = await supabase
          .from('profiles')
          .select('email, created_at')
          .order('created_at', { ascending: false })
          .limit(2);

        // Get recent transactions
        const { data: recentTransactions } = await supabase
          .from('transactions')
          .select('transaction_type, amount, created_at, account_id')
          .order('created_at', { ascending: false })
          .limit(2);

        // Get recent support tickets
        const { data: recentTickets } = await supabase
          .from('support_tickets')
          .select('subject, created_at, status, user_id')
          .order('created_at', { ascending: false })
          .limit(2);

        // Get recent KYC documents
        const { data: recentKyc } = await supabase
          .from('kyc_documents')
          .select('document_type, uploaded_at, verification_status, user_id')
          .order('uploaded_at', { ascending: false })
          .limit(1);

        // Get recent loan applications
        const { data: recentLoans } = await supabase
          .from('loan_applications')
          .select('loan_type, requested_amount, created_at, status, user_id')
          .order('created_at', { ascending: false })
          .limit(1);

        const allActivities: Activity[] = [];

        // Process new users
        newUsers?.forEach(user => {
          allActivities.push({
            id: `user-${user.email}`,
            action: "New user registration",
            user: user.email,
            time: getTimeAgo(user.created_at!),
            status: 'success'
          });
        });

        // Process transactions
        recentTransactions?.forEach((transaction, index) => {
          allActivities.push({
            id: `transaction-${index}`,
            action: `${transaction.transaction_type} transaction processed`,
            user: `Account: ${transaction.account_id?.substring(0, 8)}...`,
            time: getTimeAgo(transaction.created_at!),
            status: 'success'
          });
        });

        // Process support tickets
        recentTickets?.forEach((ticket, index) => {
          allActivities.push({
            id: `ticket-${index}`,
            action: `Support ticket: ${ticket.subject}`,
            user: `User: ${ticket.user_id?.substring(0, 8)}...`,
            time: getTimeAgo(ticket.created_at!),
            status: ticket.status === 'open' ? 'warning' : 'info'
          });
        });

        // Process KYC documents
        recentKyc?.forEach((doc, index) => {
          allActivities.push({
            id: `kyc-${index}`,
            action: `KYC document uploaded: ${doc.document_type}`,
            user: `User: ${doc.user_id?.substring(0, 8)}...`,
            time: getTimeAgo(doc.uploaded_at!),
            status: doc.verification_status === 'approved' ? 'success' : 'info'
          });
        });

        // Process loan applications
        recentLoans?.forEach((loan, index) => {
          allActivities.push({
            id: `loan-${index}`,
            action: `${loan.loan_type} loan application`,
            user: `User: ${loan.user_id?.substring(0, 8)}...`,
            time: getTimeAgo(loan.created_at),
            status: loan.status === 'approved' ? 'success' : 'info'
          });
        });

        // Sort all activities by time and take the 5 most recent
        allActivities.sort((a, b) => {
          const timeA = parseTimeAgo(a.time);
          const timeB = parseTimeAgo(b.time);
          return timeA - timeB;
        });

        setActivities(allActivities.slice(0, 5));
        setIsLoading(false);

      } catch (error) {
        console.error('Error fetching admin activities:', error);
        setIsLoading(false);
      }
    };

    fetchActivities();
  }, []);

  return { activities, isLoading };
};

function getTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

  if (diffInMinutes < 1) return "Just now";
  if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
}

function parseTimeAgo(timeString: string): number {
  if (timeString === "Just now") return 0;
  
  const match = timeString.match(/(\d+)\s+(minute|hour|day)/);
  if (!match) return 0;
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  switch (unit) {
    case 'minute': return value;
    case 'hour': return value * 60;
    case 'day': return value * 60 * 24;
    default: return 0;
  }
}