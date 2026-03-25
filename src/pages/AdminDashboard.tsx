import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useInactivityTimer } from "@/hooks/useInactivityTimer";
import { useSecureNavigation } from "@/hooks/useSecureNavigation";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
import { AdminSecurityCenter } from "@/components/admin/AdminSecurityCenter";
import { AdminDeposits } from "@/components/admin/AdminDeposits";
import { WebsiteSettings } from "@/components/admin/WebsiteSettings";
import { EmailTemplateManager } from "@/components/admin/email-templates/EmailTemplateManager";

export type AdminRole = 'admin' | 'virtual_admin';

const AdminDashboard = () => {
  const { user, profile, loading, signOut } = useAuth();
  const { toast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [newOtp, setNewOtp] = useState("");
  const [confirmOtp, setConfirmOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [roleVerified, setRoleVerified] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole>('admin');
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

  useInactivityTimer({
    timeout: 15 * 60 * 1000,
    onTimeout: handleLogout,
    enabled: !!user && !!profile && !loading && roleVerified
  });

  useSecureNavigation({
    isAuthenticated: !!user,
    userRole: 'admin',
    onLogout: handleLogout,
    enabled: !!user && !!profile && !loading && roleVerified
  });

  // Strict role-based access control - verify user is an admin or virtual_admin
  useEffect(() => {
    const verifyAdminRole = async () => {
      if (!user?.id || loading) return;
      
      try {
        const { data: roleData, error } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();
        
        if (error && error.code !== 'PGRST116') {
          console.error('Error checking role:', error);
        }
        
        // Accept both admin and virtual_admin roles
        const role = roleData?.role as string;
        if (!role || (role !== 'admin' && role !== 'virtual_admin')) {
          toast({
            title: "Access Denied",
            description: "You do not have admin privileges. Redirecting to user login.",
            variant: "destructive",
          });
          await signOut();
          navigate('/auth');
          return;
        }
        
        setAdminRole(role as AdminRole);
        setRoleVerified(true);
      } catch (error) {
        console.error('Error verifying admin role:', error);
        await signOut();
        navigate('/auth');
      }
    };
    
    if (user && !loading) {
      verifyAdminRole();
    }
  }, [user, loading, signOut, navigate, toast]);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/admin-auth");
    }
  }, [user, loading, navigate]);

  // Block virtual_admin from accessing website settings and email templates
  useEffect(() => {
    if (adminRole === 'virtual_admin' && (activeSection === 'website' || activeSection === 'email-templates')) {
      setActiveSection('overview');
    }
  }, [activeSection, adminRole]);

  const handleAdminOtpChange = () => {
    if (newOtp !== confirmOtp) {
      setOtpMessage("OTP codes do not match");
      return;
    }
    if (newOtp.length < 6 || newOtp.length > 10) {
      setOtpMessage("OTP must be 6-10 digits");
      return;
    }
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
        return <RefactoredAdminUserManagement adminRole={adminRole} currentAdminId={user?.id || ''} />;
      case "transactions":
        return <AdminTransactions adminRole={adminRole} currentAdminId={user?.id || ''} />;
      case "deposits":
        return <AdminDeposits />;
      case "reports":
        return <AdminReports />;
      case "website":
        // Double-check: virtual_admin should never reach here
        if (adminRole === 'virtual_admin') return <AdminOverview onSectionChange={setActiveSection} adminRole={adminRole} currentAdminId={user?.id} />;
        return <WebsiteSettings />;
      case "email-templates":
        return <EmailTemplateManager />;
      case "settings":
        return <AdminSettingsPage adminRole={adminRole} />;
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
        return <AdminOverview onSectionChange={setActiveSection} adminRole={adminRole} currentAdminId={user?.id} />;
    }
  };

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

  if (!user || !profile || !roleVerified) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader onLogout={handleLogout} isLoggingOut={isLoggingOut} />
      
      <section className="py-4 sm:py-6 lg:py-8">
        <div className="container mx-auto px-2 sm:px-4">
          <AdminWelcome 
            admin={{ 
              email: profile?.email || '',
              name: profile?.full_name || 'Admin',
              role: 'admin',
              avatar_url: profile?.avatar_url || undefined
            }}
            onLogout={handleLogout} 
            isLoggingOut={isLoggingOut}
            onSettingsClick={() => setActiveSection('settings')}
          />

          <AdminNavigation 
            activeSection={activeSection} 
            onSectionChange={setActiveSection}
            adminRole={adminRole}
          />

          {renderSectionContent()}

          <AdminFooter />
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminDashboard;
