import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { 
  Shield, 
  Users, 
  Database, 
  Activity, 
  LogOut, 
  Settings,
  Bell,
  Lock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Server,
  UserCheck,
  FileText,
  BarChart3,
  Archive,
  AlertCircle,
  ChevronDown,
  Vault
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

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

  const navigationItems = [
    { id: "overview", label: "Dashboard Overview", icon: BarChart3 },
    { id: "users", label: "User Management", icon: Users },
    { id: "transactions", label: "Transactions", icon: Activity },
    { id: "reports", label: "Reports", icon: FileText },
    { id: "audit", label: "Audit Logs", icon: Archive },
    { id: "settings", label: "System Settings", icon: Settings },
    { id: "freeze", label: "Freeze History", icon: Lock }
  ];

  const renderSectionContent = () => {
    switch (activeSection) {
      case "settings":
        return (
          <div className="space-y-6">
            <Card className="shadow-banking">
              <CardHeader>
                <CardTitle className="text-primary flex items-center space-x-2">
                  <Settings className="h-5 w-5" />
                  <span>System Settings</span>
                </CardTitle>
                <CardDescription>Administrative system configuration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-20 flex-col hover-lift"
                    onClick={() => setShowOtpForm(true)}
                  >
                    <Lock className="h-6 w-6 mb-2" />
                    Change Admin OTP
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <Database className="h-6 w-6 mb-2" />
                    Database Config
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <Shield className="h-6 w-6 mb-2" />
                    Security Policies
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <Server className="h-6 w-6 mb-2" />
                    Server Status
                  </Button>
                </div>
                
                {showOtpForm && (
                  <Card className="border-2 border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-lg">Change Admin OTP Pin</CardTitle>
                      <CardDescription>Update your administrative 6-10 digit security pin</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {otpMessage && (
                        <Alert className={otpMessage.includes("successfully") ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                          <AlertCircle className={`h-4 w-4 ${otpMessage.includes("successfully") ? "text-green-600" : "text-red-600"}`} />
                          <AlertDescription className={otpMessage.includes("successfully") ? "text-green-700" : "text-red-700"}>
                            {otpMessage}
                          </AlertDescription>
                        </Alert>
                      )}
                      
                      <div className="space-y-2">
                        <Label>New Admin OTP Pin</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={newOtp}
                            onChange={setNewOtp}
                            className="gap-2"
                          >
                            <InputOTPGroup className="gap-2">
                              <InputOTPSlot index={0} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={1} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={2} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={3} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={4} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={5} className="w-10 h-10 border-2" />
                            </InputOTPGroup>
                          </InputOTP>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Confirm Admin OTP Pin</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={confirmOtp}
                            onChange={setConfirmOtp}
                            className="gap-2"
                          >
                            <InputOTPGroup className="gap-2">
                              <InputOTPSlot index={0} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={1} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={2} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={3} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={4} className="w-10 h-10 border-2" />
                              <InputOTPSlot index={5} className="w-10 h-10 border-2" />
                            </InputOTPGroup>
                          </InputOTP>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button onClick={handleAdminOtpChange} variant="banking" className="flex-1">
                          Update Admin OTP
                        </Button>
                        <Button onClick={() => setShowOtpForm(false)} variant="outline" className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </div>
        );
      default:
        return (
          <div className="space-y-6">
            {/* System Status Alert */}
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700">
                All StarBank systems are operational. Last security scan completed 2 minutes ago.
              </AlertDescription>
            </Alert>

            {/* System Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">2,847</div>
                  <p className="text-xs text-muted-foreground">
                    +12% from yesterday
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Transactions Today</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">18,642</div>
                  <p className="text-xs text-muted-foreground">
                    Processing normally
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">System Load</CardTitle>
                  <Server className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">34%</div>
                  <p className="text-xs text-muted-foreground">
                    Optimal performance
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Security Score</CardTitle>
                  <Lock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">98%</div>
                  <p className="text-xs text-muted-foreground">
                    Excellent security
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Main Dashboard Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* System Activities */}
              <Card className="shadow-banking">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center space-x-2">
                    <Activity className="h-5 w-5" />
                    <span>Recent System Activities</span>
                  </CardTitle>
                  <CardDescription>Latest administrative actions and system events</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { 
                        action: "User account verification completed", 
                        user: "john.doe@example.com", 
                        time: "2 minutes ago",
                        status: "success"
                      },
                      { 
                        action: "Failed login attempt blocked", 
                        user: "suspicious.user@email.com", 
                        time: "5 minutes ago",
                        status: "warning"
                      },
                      { 
                        action: "Database backup completed", 
                        user: "System", 
                        time: "1 hour ago",
                        status: "success"
                      },
                      { 
                        action: "New admin user created", 
                        user: "hr@starbank.com", 
                        time: "3 hours ago",
                        status: "info"
                      },
                      { 
                        action: "Security policy updated", 
                        user: "security@starbank.com", 
                        time: "1 day ago",
                        status: "info"
                      }
                    ].map((activity, index) => (
                      <div key={index} className="flex items-start justify-between p-3 bg-card rounded-lg border">
                        <div className="flex items-start space-x-3">
                          <div className={`w-2 h-2 rounded-full mt-2 ${
                            activity.status === 'success' ? 'bg-green-500' :
                            activity.status === 'warning' ? 'bg-yellow-500' :
                            'bg-blue-500'
                          }`} />
                          <div>
                            <p className="font-medium text-sm">{activity.action}</p>
                            <p className="text-xs text-muted-foreground">{activity.user}</p>
                          </div>
                        </div>
                        <span className="text-xs text-muted-foreground">{activity.time}</span>
                      </div>
                    ))}
                  </div>
                  <Separator className="my-4" />
                  <Button variant="outline" className="w-full">
                    View Full Activity Log
                  </Button>
                </CardContent>
              </Card>

              {/* Admin Tools */}
              <Card className="shadow-banking">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center space-x-2">
                    <Settings className="h-5 w-5" />
                    <span>Administrative Tools</span>
                  </CardTitle>
                  <CardDescription>Quick access to admin functions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <Button variant="outline" className="h-20 flex-col hover-lift">
                      <Users className="h-6 w-6 mb-2" />
                      User Management
                    </Button>
                    <Button variant="outline" className="h-20 flex-col hover-lift">
                      <Database className="h-6 w-6 mb-2" />
                      Database Admin
                    </Button>
                    <Button variant="outline" className="h-20 flex-col hover-lift">
                      <Shield className="h-6 w-6 mb-2" />
                      Security Center
                    </Button>
                    <Button variant="outline" className="h-20 flex-col hover-lift">
                      <FileText className="h-6 w-6 mb-2" />
                      Reports
                    </Button>
                  </div>
                  
                  <Separator className="my-6" />
                  
                  {/* System Health */}
                  <div className="space-y-3">
                    <h4 className="font-medium text-primary">System Health</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Database Performance</span>
                        <Badge className="bg-green-100 text-green-800">Excellent</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">API Response Time</span>
                        <Badge className="bg-green-100 text-green-800">98ms avg</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm">Server Uptime</span>
                        <Badge className="bg-green-100 text-green-800">99.9%</Badge>
                      </div>
                    </div>
                  </div>
                  
                  <Separator className="my-4" />
                  
                  <Button variant="gold" size="sm" className="w-full">
                    System Diagnostics
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        );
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

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Secure Admin Header - No Public Navigation */}
      <header className="bg-background shadow-banking border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
                <Vault className="h-6 w-6 text-white" />
              </div>
              <div>
                <span className="text-2xl font-bold text-primary">Star</span>
                <span className="text-2xl font-light text-gold">Bank</span>
                <span className="text-sm text-muted-foreground ml-2">| Admin Console</span>
              </div>
            </div>

            {/* Admin Info & Logout */}
            <div className="flex items-center space-x-4">
              <Badge variant="secondary" className="bg-destructive/10 text-destructive">
                Admin Access
              </Badge>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>
      
      {/* Admin Dashboard Content */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {/* Admin Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16 bg-primary">
                  <AvatarFallback className="text-white text-lg font-semibold">
                    {getInitials(admin.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-3xl font-bold text-primary flex items-center space-x-2">
                    <Shield className="h-8 w-8" />
                    <span>Admin Console</span>
                  </h1>
                  <p className="text-muted-foreground">{admin.email}</p>
                  <Badge variant="secondary" className="mt-1">
                    <Shield className="w-3 h-3 mr-1" />
                    {admin.role}
                  </Badge>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Bell className="h-4 w-4 mr-2" />
                  Alerts
                </Button>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  System Settings
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="hover-lift"
                >
                  {isLoggingOut ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Logging out...</span>
                    </div>
                  ) : (
                    <>
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mb-8">
            <div className="border-b border-border">
              <nav className="flex space-x-8 overflow-x-auto">
                {navigationItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                      activeSection === item.id
                        ? 'border-primary text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:border-gray-300'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Page Content */}
          {renderSectionContent()}

          {/* Security Notice */}
          <div className="mt-12">
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700">
                <strong>Security Reminder:</strong> This administrative console provides access to sensitive 
                StarBank systems. Always log out when finished and report any suspicious activity immediately.
              </AlertDescription>
            </Alert>
          </div>

          {/* Footer Info */}
          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              StarBank Administrative Console v2.1.0 - This is a demonstration admin panel for the school project. 
              All data shown is mock/sample data for educational purposes.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminDashboard;