import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Vault, Shield, Lock, AlertCircle, KeyRound } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import securityImage from "@/assets/security-lock.jpg";

const AdminAuth = () => {
  const { signIn, user, profile } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    // Redirect if already logged in as admin
    if (user && profile?.role === 'admin') {
      navigate("/admin-dashboard");
    }
  }, [user, profile, navigate]);

  const validateForm = () => {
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
    
    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMessage("");
    
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    setIsLoading(true);
    
    try {
      const { error } = await signIn(formData.email, formData.password);
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          setErrors(["Invalid email or password. Please try again."]);
        } else {
          setErrors([error.message]);
        }
      } else {
        // Check if user has admin role after successful login
        // The auth hook will handle redirection if they're an admin
      }
    } catch (error) {
      console.error('Admin auth error:', error);
      setErrors(["An unexpected error occurred. Please try again."]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setSuccessMessage("Please contact the system administrator for password reset assistance");
    setTimeout(() => setSuccessMessage(""), 7000);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear errors when admin starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Admin Auth Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12 animate-fade-in">
              <div className="flex justify-center mb-6">
                <div className="w-20 h-20 gradient-primary rounded-full flex items-center justify-center shadow-banking">
                  <Shield className="h-10 w-10 text-white" />
                </div>
              </div>
              <h1 className="text-4xl font-bold text-primary mb-4">Admin Console</h1>
              <p className="text-xl text-muted-foreground">
                Secure administrative access to StarBank systems
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                Demo Credentials - Admin: admin@starbank.com | Password: AdminSecure123!
              </p>
              <div className="flex items-center justify-center mt-4 space-x-2">
                <Lock className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Enhanced Security Required</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Security Features */}
              <div className="order-2 lg:order-1 animate-slide-up">
                <div 
                  className="w-full h-64 lg:h-80 rounded-lg bg-cover bg-center shadow-banking mb-6"
                  style={{ backgroundImage: `url(${securityImage})` }}
                />
                <div className="space-y-4">
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border">
                    <Shield className="h-6 w-6 text-primary" />
                    <div>
                      <span className="font-medium text-foreground">Multi-Factor Authentication</span>
                      <p className="text-xs text-muted-foreground">Enhanced security protocols</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border">
                    <Vault className="h-6 w-6 text-primary" />
                    <div>
                      <span className="font-medium text-foreground">Encrypted Access</span>
                      <p className="text-xs text-muted-foreground">Bank-grade encryption</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3 p-3 bg-card rounded-lg border">
                    <KeyRound className="h-6 w-6 text-primary" />
                    <div>
                      <span className="font-medium text-foreground">Admin Privileges</span>
                      <p className="text-xs text-muted-foreground">Restricted access control</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Login Form */}
              <div className="order-1 lg:order-2 animate-fade-in">
                <Card className="shadow-banking border-2">
                  <CardHeader className="text-center">
                    <CardTitle className="text-primary text-2xl flex items-center justify-center space-x-2">
                      <Shield className="h-6 w-6" />
                      <span>Administrative Login</span>
                    </CardTitle>
                    <CardDescription>
                      Enter your administrative credentials to access the system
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

                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="admin-email">Administrator Email</Label>
                        <Input 
                          id="admin-email" 
                          type="email" 
                          value={formData.email}
                          onChange={(e) => handleInputChange("email", e.target.value)}
                          placeholder="admin@starbank.com"
                          className="transition-all duration-200 focus:ring-2 focus:ring-primary/20 border-2"
                          autoComplete="email"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="admin-password">Administrator Password</Label>
                        <Input 
                          id="admin-password" 
                          type="password" 
                          value={formData.password}
                          onChange={(e) => handleInputChange("password", e.target.value)}
                          placeholder="Enter your secure password"
                          className="transition-all duration-200 focus:ring-2 focus:ring-primary/20 border-2"
                          autoComplete="current-password"
                        />
                      </div>

                      
                      <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-input" />
                          <span className="text-muted-foreground">Secure session</span>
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
                        className="w-full hover-lift shadow-banking"
                        disabled={isLoading}
                        aria-describedby="admin-login-desc"
                      >
                        {isLoading ? (
                          <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Authenticating...</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <Shield className="h-4 w-4" />
                            <span>Access Admin Console</span>
                          </div>
                        )}
                      </Button>
                      <p id="admin-login-desc" className="sr-only">
                        Click to access the StarBank administrative console
                      </p>
                    </form>
                  </CardContent>
                </Card>
                
                <div className="mt-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Need technical support?{" "}
                    <Link to="/contact" className="text-primary hover:text-primary-dark">
                      Contact IT Support
                    </Link>
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Unauthorized access attempts are logged and monitored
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