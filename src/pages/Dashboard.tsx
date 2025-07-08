import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Vault, 
  CreditCard, 
  TrendingUp, 
  Shield, 
  LogOut, 
  User,
  Bell,
  Settings,
  DollarSign
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface UserData {
  email: string;
  name: string;
}

const Dashboard = () => {
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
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
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Dashboard Content */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {/* Welcome Header */}
          <div className="mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <Avatar className="h-16 w-16 bg-primary">
                  <AvatarFallback className="text-white text-lg font-semibold">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-3xl font-bold text-primary">
                    Welcome back, {user.name.split(' ')[0]}!
                  </h1>
                  <p className="text-muted-foreground">{user.email}</p>
                  <Badge variant="secondary" className="mt-1">
                    <Shield className="w-3 h-3 mr-1" />
                    Verified Account
                  </Badge>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Bell className="h-4 w-4 mr-2" />
                  Notifications
                </Button>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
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

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
                <div className="grid grid-cols-2 gap-4">
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <User className="h-6 w-6 mb-2" />
                    Transfer Money
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <CreditCard className="h-6 w-6 mb-2" />
                    Pay Bills
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <Vault className="h-6 w-6 mb-2" />
                    View Statements
                  </Button>
                  <Button variant="outline" className="h-20 flex-col hover-lift">
                    <Settings className="h-6 w-6 mb-2" />
                    Account Settings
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

          {/* Footer Info */}
          <div className="mt-12 text-center">
            <p className="text-sm text-muted-foreground">
              This is a demonstration dashboard for the StarBank school project. 
              All data shown is mock/sample data for educational purposes.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Dashboard;