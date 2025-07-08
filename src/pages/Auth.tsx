import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Vault, Lock, CreditCard } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import securityImage from "@/assets/security-lock.jpg";

const Auth = () => {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      // TODO: Implement actual authentication
      alert("Authentication feature will be implemented in the next phase");
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Auth Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center">
                  <Vault className="h-8 w-8 text-white" />
                </div>
              </div>
              <h1 className="text-4xl font-bold text-primary mb-4">Customer Portal</h1>
              <p className="text-xl text-muted-foreground">
                Secure access to your StarBank account
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Security Image */}
              <div className="order-2 lg:order-1">
                <div 
                  className="w-full h-64 lg:h-80 rounded-lg bg-cover bg-center shadow-banking"
                  style={{ backgroundImage: `url(${securityImage})` }}
                />
                <div className="mt-6 space-y-4">
                  <div className="flex items-center space-x-3">
                    <Lock className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">256-bit SSL encryption</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Vault className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Multi-factor authentication</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <CreditCard className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">PCI DSS compliant</span>
                  </div>
                </div>
              </div>

              {/* Login Form */}
              <div className="order-1 lg:order-2">
                <Card className="shadow-banking">
                  <CardHeader>
                    <CardTitle className="text-primary text-2xl">Welcome Back</CardTitle>
                    <CardDescription>
                      Sign in to your account or create a new one to get started
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="signin" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="signin">Sign In</TabsTrigger>
                        <TabsTrigger value="signup">Sign Up</TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="signin" className="space-y-4">
                        <form onSubmit={handleSubmit} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email or Account Number</Label>
                            <Input 
                              id="email" 
                              type="text" 
                              placeholder="Enter your email or account number"
                              required 
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input 
                              id="password" 
                              type="password" 
                              placeholder="Enter your password"
                              required 
                            />
                          </div>
                          
                          <div className="flex items-center justify-between text-sm">
                            <label className="flex items-center space-x-2">
                              <input type="checkbox" className="rounded" />
                              <span className="text-muted-foreground">Remember me</span>
                            </label>
                            <Link to="#" className="text-primary hover:text-primary-dark">
                              Forgot password?
                            </Link>
                          </div>
                          
                          <Button 
                            type="submit" 
                            variant="banking" 
                            className="w-full"
                            disabled={isLoading}
                          >
                            {isLoading ? "Signing In..." : "Sign In Securely"}
                          </Button>
                        </form>
                      </TabsContent>
                      
                      <TabsContent value="signup" className="space-y-4">
                        <form onSubmit={handleSubmit} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="firstName">First Name</Label>
                              <Input id="firstName" placeholder="John" required />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="lastName">Last Name</Label>
                              <Input id="lastName" placeholder="Doe" required />
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="signupEmail">Email Address</Label>
                            <Input 
                              id="signupEmail" 
                              type="email" 
                              placeholder="john.doe@example.com"
                              required 
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                            <Input 
                              id="phone" 
                              type="tel" 
                              placeholder="(555) 123-4567"
                              required 
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="signupPassword">Password</Label>
                            <Input 
                              id="signupPassword" 
                              type="password" 
                              placeholder="Create a strong password"
                              required 
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm Password</Label>
                            <Input 
                              id="confirmPassword" 
                              type="password" 
                              placeholder="Confirm your password"
                              required 
                            />
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input type="checkbox" className="rounded" required />
                            <span className="text-sm text-muted-foreground">
                              I agree to the{" "}
                              <Link to="#" className="text-primary hover:text-primary-dark">
                                Terms of Service
                              </Link>{" "}
                              and{" "}
                              <Link to="#" className="text-primary hover:text-primary-dark">
                                Privacy Policy
                              </Link>
                            </span>
                          </div>
                          
                          <Button 
                            type="submit" 
                            variant="gold" 
                            className="w-full"
                            disabled={isLoading}
                          >
                            {isLoading ? "Creating Account..." : "Create Account"}
                          </Button>
                        </form>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
                
                <div className="mt-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Need help? Contact our{" "}
                    <Link to="/contact" className="text-primary hover:text-primary-dark">
                      customer support team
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

export default Auth;