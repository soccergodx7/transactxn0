import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminWelcome } from "@/components/admin/AdminWelcome";
import { AdminNavigation } from "@/components/admin/AdminNavigation";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { AdminFooter } from "@/components/admin/AdminFooter";

interface AdminData {
  email: string;
  name: string;
  role: string;
}

const AdminDashboard = () => {
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [newOtp, setNewOtp] = useState("");
  const [confirmOtp, setConfirmOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // Check if admin is logged in
    const loggedInAdmin = localStorage.getItem("starbank_admin");
    if (!loggedInAdmin) {
      navigate("/admin-auth");
      return;
    }
    
    try {
      const adminData = JSON.parse(loggedInAdmin);
      setAdmin(adminData);
    } catch (error) {
      console.error("Error parsing admin data:", error);
      navigate("/admin-auth");
    }
  }, [navigate]);

  const handleLogout = () => {
    setIsLoggingOut(true);
    
    // Simulate logout process
    setTimeout(() => {
      localStorage.removeItem("starbank_admin");
      localStorage.setItem("starbank_admin_logout_message", "Admin logged out successfully");
      setIsLoggingOut(false);
      navigate("/admin-auth");
    }, 1500);
  };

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
      case "settings":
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
        return <AdminOverview />;
    }
  };

  if (!admin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading admin console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminHeader onLogout={handleLogout} isLoggingOut={isLoggingOut} />
      
      {/* Admin Dashboard Content */}
      <section className="py-4 sm:py-6 lg:py-8">
        <div className="container mx-auto px-2 sm:px-4">
          <AdminWelcome 
            admin={admin} 
            onLogout={handleLogout} 
            isLoggingOut={isLoggingOut} 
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