import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  FileText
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
      <Header />
      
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

          {/* System Status Alert */}
          <Alert className="mb-8 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700">
              All StarBank systems are operational. Last security scan completed 2 minutes ago.
            </AlertDescription>
          </Alert>

          {/* System Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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