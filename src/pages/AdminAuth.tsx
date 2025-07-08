import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Vault, Lock, CreditCard } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import securityImage from "@/assets/security-lock.jpg";

const AdminAuth = () => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      // TODO: Implement actual admin authentication
      alert("Admin authentication feature will be implemented in the next phase");
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Admin Auth Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 gradient-gold rounded-full flex items-center justify-center">
                  <Vault className="h-8 w-8 text-primary" />
                </div>
              </div>
              <h1 className="text-4xl font-bold text-primary mb-4">Administrator Portal</h1>
              <p className="text-xl text-muted-foreground">
                Secure access for authorized StarBank administrators
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Security Features */}
              <div className="order-2 lg:order-1">
                <div 
                  className="w-full h-64 lg:h-80 rounded-lg bg-cover bg-center shadow-gold"
                  style={{ backgroundImage: `url(${securityImage})` }}
                />
                  <div className="mt-6 space-y-4">
                  <h3 className="text-lg font-semibold text-primary mb-4">Enhanced Security Features</h3>
                  <div className="flex items-center space-x-3">
                    <Lock className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Advanced encryption protocols</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Vault className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Biometric authentication</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <CreditCard className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Hardware security modules</span>
                  </div>
                  <div className="mt-6 p-4 bg-warning/10 border border-warning/20 rounded-lg">
                    <p className="text-sm text-warning-foreground">
                      <strong>Note:</strong> Admin access is restricted to authorized personnel only. 
                      All login attempts are monitored and logged.
                    </p>
                  </div>
                </div>
              </div>

              {/* Admin Login Form */}
              <div className="order-1 lg:order-2">
                <Card className="shadow-gold border-gold/20">
                  <CardHeader>
                    <CardTitle className="text-primary text-2xl">Administrator Access</CardTitle>
                    <CardDescription>
                      Enter your administrator credentials to access the system
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="adminId">Administrator ID</Label>
                        <Input 
                          id="adminId" 
                          type="text" 
                          placeholder="Enter your administrator ID"
                          required 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="password">Secure Password</Label>
                        <Input 
                          id="password" 
                          type="password" 
                          placeholder="Enter your secure password"
                          required 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="mfa">Multi-Factor Code</Label>
                        <Input 
                          id="mfa" 
                          type="text" 
                          placeholder="Enter 6-digit MFA code"
                          maxLength={6}
                          required 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <select 
                          id="department" 
                          className="w-full px-3 py-2 border border-input rounded-md bg-background"
                          required
                        >
                          <option value="">Select your department</option>
                          <option value="operations">Operations</option>
                          <option value="security">Security</option>
                          <option value="compliance">Compliance</option>
                          <option value="it">Information Technology</option>
                          <option value="risk">Risk Management</option>
                        </select>
                      </div>
                      
                      <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                        <p className="text-sm text-destructive-foreground">
                          <strong>Security Notice:</strong> This is a secure system. Unauthorized access 
                          attempts will be reported to security personnel and may result in legal action.
                        </p>
                      </div>
                      
                      <Button 
                        type="submit" 
                        variant="gold" 
                        className="w-full"
                        disabled={isLoading}
                      >
                        {isLoading ? "Authenticating..." : "Secure Admin Login"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
                
                <div className="mt-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Having trouble accessing your account?{" "}
                    <Link to="/contact" className="text-primary hover:text-primary-dark">
                      Contact IT Support
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AdminAuth;