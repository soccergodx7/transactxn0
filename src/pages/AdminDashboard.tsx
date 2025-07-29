
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useInactivityTimer } from "@/hooks/useInactivityTimer";
import { useSecureNavigation } from "@/hooks/useSecureNavigation";
import Footer from "@/components/Footer";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminWelcome } from "@/components/admin/AdminWelcome";
import { AdminNavigation } from "@/components/admin/AdminNavigation";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { AdminSettingsPage } from "@/components/admin/AdminSettingsPage";
import { AdminFooter } from "@/components/admin/AdminFooter";
import { RefactoredAdminUserManagement } from "@/components/admin/users/RefactoredAdminUserManagement";
import { AdminTransactions } from "@/components/admin/AdminTransactions";
import { AdminReports } from "@/components/admin/AdminReports";
import { AdminAuditLogs } from "@/components/admin/AdminAuditLogs";
import { AdminDatabaseStats } from "@/components/admin/AdminDatabaseStats";
import { AdminSecurityCenter } from "@/components/admin/AdminSecurityCenter";
import { AdminDeposits } from "@/components/admin/AdminDeposits";
import { WebsiteSettings } from "@/components/admin/WebsiteSettings";
import { EmailTemplateManager } from "@/components/admin/email-templates/EmailTemplateManager";

const AdminDashboard = () => {
  const { user, profile, loading, signOut } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [newOtp, setNewOtp] = useState("");
  const [confirmOtp, setConfirmOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const navigate = useNavigate();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut();
      navigate("/admin-auth");
    } catch (error) {
      console.error("Logout error:", error);
      navigate("/admin-auth");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Auto-logout functionality - only enable after profile is loaded
  useInactivityTimer({
    timeout: 15 * 60 * 1000, // 15 minutes (increased from 5)
    onTimeout: handleLogout,
    enabled: !!user && !!profile && !loading
  });

  // Secure navigation monitoring - only enable after profile is loaded
  useSecureNavigation({
    isAuthenticated: !!user,
    userRole: profile?.role || 'admin',
    onLogout: handleLogout,
    enabled: !!user && !!profile && !loading
  });

  useEffect(() => {
    // Only redirect if loading is complete and user is not an admin
    if (!loading && (!user || profile?.role !== 'admin')) {
      navigate("/admin-auth");
    }
  }, [user, profile, loading, navigate]);


  const handleAdminOtpChange = () => {
    if (newOtp !== confirmOtp) {
      setOtpMessage("OTP codes do not match");
      return;
    }
    if (newOtp.length < 6 || newOtp.length > 10) {
      setOtpMessage("OTP must be 6-10 digits");
      return;
    }
    
    // Simulate OTP update
    setOtpMessage("Admin OTP updated successfully");
    setNewOtp("");
    setConfirmOtp("");
    setTimeout(() => {
      setShowOtpForm(false);
      setOtpMessage("");
    }, 2000);
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case "users":
        return <RefactoredAdminUserManagement />;
      case "transactions":
        return <AdminTransactions />;
      case "deposits":
        return <AdminDeposits />;
      case "reports":
        return <AdminReports />;
      case "audit":
        return <AdminAuditLogs />;
      case "database":
        return <AdminDatabaseStats />;
      case "security":
        return <AdminSecurityCenter />;
      case "website":
        return <WebsiteSettings />;
      case "email-templates":
        return <EmailTemplateManager />;
      case "settings":
        return <AdminSettingsPage />;
      case "system-settings":
        return (
          <AdminSettings
            showOtpForm={showOtpForm}
            newOtp={newOtp}
            confirmOtp={confirmOtp}
            otpMessage={otpMessage}
            onShowOtpForm={() => setShowOtpForm(true)}
            onNewOtpChange={setNewOtp}
            onConfirmOtpChange={setConfirmOtp}
            onOtpSubmit={handleAdminOtpChange}
            onCancelOtp={() => setShowOtpForm(false)}
          />
        );
      default:
        return <AdminOverview onSectionChange={setActiveSection} />;
    }
  };

  // Show loading spinner while auth is loading
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading admin console...</p>
        </div>
      </div>
    );
  }

  // Don't render anything if not an admin (will redirect via useEffect)
  if (!user || profile?.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader onLogout={handleLogout} isLoggingOut={isLoggingOut} />
      
      {/* Admin Dashboard Content */}
      <section className="py-4 sm:py-6 lg:py-8">
        <div className="container mx-auto px-2 sm:px-4">
          <AdminWelcome 
            admin={{ 
              email: profile?.email || '',
              name: profile?.full_name || 'Admin',
              role: profile?.role || 'admin',
              avatar_url: profile?.avatar_url || undefined
            }}
            onLogout={handleLogout} 
            isLoggingOut={isLoggingOut}
            onSettingsClick={() => setActiveSection('settings')}
          />

          <AdminNavigation 
            activeSection={activeSection} 
            onSectionChange={setActiveSection} 
          />

          {/* Page Content */}
          {renderSectionContent()}

          <AdminFooter />
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminDashboard;
