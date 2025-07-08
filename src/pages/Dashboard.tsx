import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Vault, 
  CreditCard, 
  TrendingUp, 
  Shield, 
  LogOut, 
  User,
  Bell,
  Settings,
  DollarSign,
  FileText,
  ArrowLeftRight,
  BarChart3,
  Menu,
  X,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Lock
} from "lucide-react";

interface UserData {
  email: string;
  name: string;
}

const Dashboard = () => {
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showOtpForm, setShowOtpForm] = useState(false);
  const [newOtp, setNewOtp] = useState("");
  const [confirmOtp, setConfirmOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is logged in
    const loggedInUser = localStorage.getItem("starbank_user");
    if (!loggedInUser) {
      navigate("/auth");
      return;
    }
    
    try {
      const userData = JSON.parse(loggedInUser);
      setUser(userData);
    } catch (error) {
      console.error("Error parsing user data:", error);
      navigate("/auth");
    }
  }, [navigate]);

  const handleLogout = () => {
    setIsLoggingOut(true);
    
    // Simulate logout process
    setTimeout(() => {
      localStorage.removeItem("starbank_user");
      localStorage.setItem("starbank_logout_message", "You have been logged out successfully");
      setIsLoggingOut(false);
      navigate("/auth");
    }, 1500);
  };

  const handleOtpChange = () => {
    if (newOtp !== confirmOtp) {
      setOtpMessage("OTP codes do not match");
      return;
    }
    if (newOtp.length < 6 || newOtp.length > 10) {
      setOtpMessage("OTP must be 6-10 digits");
      return;
    }
    
    // Simulate OTP update
    setOtpMessage("OTP updated successfully");
    setNewOtp("");
    setConfirmOtp("");
    setTimeout(() => {
      setShowOtpForm(false);
      setOtpMessage("");
    }, 2000);
  };

  const navigationItems = [
    { id: "overview", label: "Account Summary", icon: BarChart3 },
    { id: "transactions", label: "Transactions", icon: FileText },
    { id: "transfers", label: "Transfers", icon: ArrowLeftRight },
    { id: "statements", label: "Statements", icon: FileText },
    { id: "bio", label: "Bio Details", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "kyc", label: "KYC", icon: CheckCircle },
    { id: "support", label: "Support", icon: Bell }
  ];

  const renderSectionContent = () => {
    switch (activeSection) {
      case "security":
        return (
          <div className="space-y-6">
            <Card className="shadow-banking">
              <CardHeader>
                <CardTitle className="text-primary flex items-center space-x-2">
                  <Shield className="h-5 w-5" />
                  <span>Security Settings</span>
                </CardTitle>
                <CardDescription>Manage your account security preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button 
                    variant="outline" 
                    className="h-16 sm:h-20 flex-col hover-lift"
                    onClick={() => setShowOtpForm(true)}
                  >
                    <Lock className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                    <span className="text-sm">Change OTP Pin</span>
                  </Button>
                  <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                    <Eye className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                    <span className="text-sm">Login History</span>
                  </Button>
                  <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                    <Shield className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                    <span className="text-sm">Two-Factor Auth</span>
                  </Button>
                  <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                    <Bell className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                    <span className="text-sm">Security Alerts</span>
                  </Button>
                </div>
                
                {showOtpForm && (
                  <Card className="border-2 border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-lg">Change OTP Pin</CardTitle>
                      <CardDescription>Update your 6-10 digit security pin</CardDescription>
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
                        <Label>New OTP Pin</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={newOtp}
                            onChange={setNewOtp}
                            className="gap-1 sm:gap-2"
                          >
                            <InputOTPGroup className="gap-1 sm:gap-2">
                              <InputOTPSlot index={0} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={1} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={2} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={3} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={4} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={5} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                            </InputOTPGroup>
                          </InputOTP>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label>Confirm OTP Pin</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={confirmOtp}
                            onChange={setConfirmOtp}
                            className="gap-1 sm:gap-2"
                          >
                            <InputOTPGroup className="gap-1 sm:gap-2">
                              <InputOTPSlot index={0} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={1} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={2} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={3} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={4} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                              <InputOTPSlot index={5} className="w-8 h-8 sm:w-10 sm:h-10 text-sm" />
                            </InputOTPGroup>
                          </InputOTP>
                        </div>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                        <Button onClick={handleOtpChange} variant="banking" className="flex-1">
                          Update OTP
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
            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">$12,459.78</div>
                  <p className="text-xs text-muted-foreground">
                    +2.5% from last month
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Savings Account</CardTitle>
                  <Vault className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">$8,234.56</div>
                  <p className="text-xs text-muted-foreground">
                    Account: ****7890
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Checking Account</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">$4,225.22</div>
                  <p className="text-xs text-muted-foreground">
                    Account: ****1234
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-banking hover-lift">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Credit Score</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">785</div>
                  <p className="text-xs text-muted-foreground">
                    Excellent rating
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Main Dashboard Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Transactions */}
              <Card className="shadow-banking">
                <CardHeader>
                  <CardTitle className="text-primary">Recent Transactions</CardTitle>
                  <CardDescription>Your latest account activity</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { desc: "Online Purchase - Amazon", amount: "-$129.99", date: "Today" },
                      { desc: "Salary Deposit", amount: "+$3,500.00", date: "Yesterday" },
                      { desc: "Coffee Shop", amount: "-$4.50", date: "2 days ago" },
                      { desc: "Gas Station", amount: "-$45.00", date: "3 days ago" },
                      { desc: "ATM Withdrawal", amount: "-$100.00", date: "1 week ago" }
                    ].map((transaction, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{transaction.desc}</p>
                          <p className="text-sm text-muted-foreground">{transaction.date}</p>
                        </div>
                        <span className={`font-semibold ${
                          transaction.amount.startsWith('+') ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Separator className="my-4" />
                  <Button variant="outline" className="w-full">
                    View All Transactions
                  </Button>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="shadow-banking">
                <CardHeader>
                  <CardTitle className="text-primary">Quick Actions</CardTitle>
                  <CardDescription>Manage your banking needs</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                      <ArrowLeftRight className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                      <span className="text-sm">Transfer Money</span>
                    </Button>
                    <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                      <CreditCard className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                      <span className="text-sm">Pay Bills</span>
                    </Button>
                    <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                      <FileText className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                      <span className="text-sm">View Statements</span>
                    </Button>
                    <Button variant="outline" className="h-16 sm:h-20 flex-col hover-lift">
                      <Settings className="h-5 w-5 sm:h-6 sm:w-6 mb-2" />
                      <span className="text-sm">Account Settings</span>
                    </Button>
                  </div>
                  
                  <Separator className="my-6" />
                  
                  <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">
                      Need assistance? Our support team is here to help.
                    </p>
                    <Button variant="gold" size="sm">
                      Contact Support
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:static inset-y-0 left-0 z-50 w-full max-w-64 sm:w-64 bg-card border-r transition-transform duration-300 ease-in-out`}>
        <div className="flex flex-col h-full">
          {/* Sidebar Header */}
          <div className="p-4 sm:p-6 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                <Avatar className="h-8 w-8 sm:h-10 sm:w-10 bg-primary flex-shrink-0">
                  <AvatarFallback className="text-white text-xs sm:text-sm font-semibold">
                    {user ? getInitials(user.name) : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground text-sm sm:text-base truncate">{user?.name}</p>
                  <p className="text-xs text-muted-foreground">Personal Banking</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <div className="space-y-2">
              {navigationItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    activeSection === item.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Secure User Dashboard Header */}
        <header className="bg-white/95 backdrop-blur-md shadow-lg border-b border-white/20 sticky top-0 z-50 transition-all duration-300">
          <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-4">
            <div className="flex items-center justify-between">
              {/* Logo */}
              <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
                <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 gradient-primary rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
                  <Vault className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1">
                    <span className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">Star</span>
                    <span className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-light bg-gradient-to-r from-gold to-gold-light bg-clip-text text-transparent">Bank</span>
                  </div>
                  <span className="text-xs sm:text-sm text-muted-foreground hidden sm:block">Personal Banking</span>
                </div>
              </div>

              {/* User Info & Actions */}
              <div className="flex items-center space-x-1 sm:space-x-2 lg:space-x-4 flex-shrink-0">
                <Badge variant="secondary" className="bg-primary/10 text-primary hidden sm:flex">
                  <Shield className="w-3 h-3 mr-1" />
                  <span className="hidden md:inline">Secure Session</span>
                  <span className="md:hidden">Secure</span>
                </Badge>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="bg-white/50 backdrop-blur-sm border-primary/20 text-primary hover:bg-primary hover:text-white transition-all duration-300"
                >
                  {isLoggingOut ? (
                    <div className="flex items-center space-x-1 sm:space-x-2">
                      <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span className="hidden sm:inline">Logging out...</span>
                    </div>
                  ) : (
                    <>
                      <LogOut className="h-4 w-4 sm:mr-2" />
                      <span className="hidden sm:inline">Logout</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </header>
        
        {/* Top Bar */}
        <div className="bg-card border-b px-2 sm:px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden flex-shrink-0"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-primary truncate">
                  Welcome back, {user?.name.split(' ')[0]}!
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground truncate">{user?.email}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
              <Badge variant="secondary" className="hidden sm:flex">
                <Shield className="w-3 h-3 mr-1" />
                <span className="hidden md:inline">Verified Account</span>
                <span className="md:hidden">Verified</span>
              </Badge>
              <Button variant="outline" size="sm">
                <Bell className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Notifications</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6">
          {renderSectionContent()}
          
          {/* Footer Info */}
          <div className="mt-12 text-center">
            <p className="text-sm text-muted-foreground">
              This is a demonstration dashboard for the StarBank school project. 
              All data shown is mock/sample data for educational purposes.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;