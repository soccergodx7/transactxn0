import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Vault, Lock, CreditCard, AlertCircle, UserPlus } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import securityImage from "@/assets/security-lock.jpg";

const Auth = () => {
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("signin");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    confirmPassword: ""
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    // Redirect if already logged in
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);

  const validateForm = (isSignUp = false) => {
    const newErrors: string[] = [];
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.push("Email is required");
    } else if (!emailRegex.test(formData.email)) {
      newErrors.push("Please enter a valid email address");
    }
    
    // Password validation
    if (!formData.password) {
      newErrors.push("Password is required");
    } else if (formData.password.length < 8) {
      newErrors.push("Password must be at least 8 characters");
    }
    
    // Sign up specific validations
    if (isSignUp) {
      if (!formData.fullName) {
        newErrors.push("Full name is required");
      }
      
      if (!formData.confirmPassword) {
        newErrors.push("Please confirm your password");
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.push("Passwords do not match");
      }
    }
    
    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMessage("");
    
    const isSignUp = activeTab === "signup";
    const validationErrors = validateForm(isSignUp);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    setIsLoading(true);
    
    try {
      if (isSignUp) {
        const { error } = await signUp(formData.email, formData.password, formData.fullName);
        if (error) {
          if (error.message.includes('already registered')) {
            setErrors(["An account with this email already exists. Please sign in instead."]);
          } else {
            setErrors([error.message]);
          }
        } else {
          setSuccessMessage("Account created successfully! Please check your email to verify your account, then sign in.");
          setActiveTab("signin");
          setFormData({ email: formData.email, password: "", fullName: "", confirmPassword: "" });
        }
      } else {
        const { error } = await signIn(formData.email, formData.password);
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            setErrors(["Invalid email or password. Please try again."]);
          } else {
            setErrors([error.message]);
          }
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      setErrors(["An unexpected error occurred. Please try again."]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setSuccessMessage("Password reset functionality will be implemented with Supabase Auth");
    setTimeout(() => setSuccessMessage(""), 5000);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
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
              <p className="text-sm text-muted-foreground mt-2">
                Demo Credentials - User: john.doe@starbank.com | Password: Secure123!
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

              {/* Auth Form */}
              <div className="order-1 lg:order-2">
                <Card className="shadow-banking">
                  <CardHeader className="text-center">
                    <CardTitle className="text-primary text-2xl">
                      {activeTab === "signin" ? "Welcome Back" : "Create Account"}
                    </CardTitle>
                    <CardDescription>
                      {activeTab === "signin" 
                        ? "Sign in to your StarBank account" 
                        : "Join StarBank and start banking securely"
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* Success Message */}
                    {successMessage && (
                      <Alert className="mb-4 border-green-200 bg-green-50">
                        <AlertCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-700">
                          {successMessage}
                        </AlertDescription>
                      </Alert>
                    )}

                    {/* Error Messages */}
                    {errors.length > 0 && (
                      <Alert className="mb-4 border-red-200 bg-red-50">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-700">
                          <ul className="list-disc pl-4 space-y-1">
                            {errors.map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                          </ul>
                        </AlertDescription>
                      </Alert>
                    )}

                    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="signin">Sign In</TabsTrigger>
                        <TabsTrigger value="signup">Sign Up</TabsTrigger>
                      </TabsList>

                      <TabsContent value="signin">
                        <form onSubmit={handleSubmit} className="space-y-6">
                          <div className="space-y-2">
                            <Label htmlFor="email">Email Address</Label>
                            <Input 
                              id="email" 
                              type="email" 
                              value={formData.email}
                              onChange={(e) => handleInputChange("email", e.target.value)}
                              placeholder="john.doe@starbank.com"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="email"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input 
                              id="password" 
                              type="password" 
                              value={formData.password}
                              onChange={(e) => handleInputChange("password", e.target.value)}
                              placeholder="Enter your password"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="current-password"
                            />
                          </div>
                          
                          <div className="flex items-center justify-between text-sm">
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input type="checkbox" className="rounded border-input" />
                              <span className="text-muted-foreground">Remember me</span>
                            </label>
                            <button 
                              type="button"
                              onClick={handleForgotPassword}
                              className="text-primary hover:text-primary-dark hover:underline transition-colors"
                            >
                              Forgot password?
                            </button>
                          </div>
                          
                          <Button 
                            type="submit" 
                            variant="banking" 
                            className="w-full hover-lift"
                            disabled={isLoading}
                          >
                            {isLoading ? (
                              <div className="flex items-center space-x-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Signing In...</span>
                              </div>
                            ) : (
                              "Sign In Securely"
                            )}
                          </Button>
                        </form>
                      </TabsContent>

                      <TabsContent value="signup">
                        <form onSubmit={handleSubmit} className="space-y-6">
                          <div className="space-y-2">
                            <Label htmlFor="fullName">Full Name</Label>
                            <Input 
                              id="fullName" 
                              type="text" 
                              value={formData.fullName}
                              onChange={(e) => handleInputChange("fullName", e.target.value)}
                              placeholder="John Doe"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="name"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="signup-email">Email Address</Label>
                            <Input 
                              id="signup-email" 
                              type="email" 
                              value={formData.email}
                              onChange={(e) => handleInputChange("email", e.target.value)}
                              placeholder="john.doe@starbank.com"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="email"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <Label htmlFor="signup-password">Password</Label>
                            <Input 
                              id="signup-password" 
                              type="password" 
                              value={formData.password}
                              onChange={(e) => handleInputChange("password", e.target.value)}
                              placeholder="Create a secure password"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="new-password"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm Password</Label>
                            <Input 
                              id="confirmPassword" 
                              type="password" 
                              value={formData.confirmPassword}
                              onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                              placeholder="Confirm your password"
                              className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                              autoComplete="new-password"
                            />
                          </div>
                          
                          <Button 
                            type="submit" 
                            variant="banking" 
                            className="w-full hover-lift"
                            disabled={isLoading}
                          >
                            {isLoading ? (
                              <div className="flex items-center space-x-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Creating Account...</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <UserPlus className="h-4 w-4" />
                                <span>Create Account</span>
                              </div>
                            )}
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