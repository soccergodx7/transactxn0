import { lazy, Suspense } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

// Lazy load heavy admin components
const AdminTransactions = lazy(() => import('./AdminTransactions').then(m => ({ default: m.AdminTransactions })));
const AdminReports = lazy(() => import('./AdminReports').then(m => ({ default: m.AdminReports })));
const AdminAuditLogs = lazy(() => import('./AdminAuditLogs').then(m => ({ default: m.AdminAuditLogs })));
const AdminDatabaseStats = lazy(() => import('./AdminDatabaseStats').then(m => ({ default: m.AdminDatabaseStats })));
const AdminSecurityCenter = lazy(() => import('./AdminSecurityCenter').then(m => ({ default: m.AdminSecurityCenter })));
const AdminSettingsPage = lazy(() => import('./AdminSettingsPage').then(m => ({ default: m.AdminSettingsPage })));

const LoadingSkeleton = () => (
  <Card>
    <CardContent className="p-6">
      <div className="animate-pulse space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      </div>
    </CardContent>
  </Card>
);

interface LazyAdminSectionProps {
  section: string;
}

export const LazyAdminSection = ({ section }: LazyAdminSectionProps) => {
  const renderSection = () => {
    switch (section) {
      case 'transactions':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminTransactions />
          </Suspense>
        );
      case 'reports':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminReports />
          </Suspense>
        );
      case 'audit':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminAuditLogs />
          </Suspense>
        );
      case 'database':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminDatabaseStats />
          </Suspense>
        );
      case 'security':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminSecurityCenter />
          </Suspense>
        );
      case 'settings':
        return (
          <Suspense fallback={<LoadingSkeleton />}>
            <AdminSettingsPage />
          </Suspense>
        );
      default:
        return <LoadingSkeleton />;
    }
  };

  return renderSection();
};