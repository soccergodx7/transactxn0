import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Vault, Shield, Lock, AlertCircle, KeyRound } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import securityImage from "@/assets/security-lock.jpg";

// Mock admin data for school project demonstration  
// NO REAL AUTHENTICATION - FOR EDUCATIONAL PURPOSES ONLY
const MOCK_ADMIN = {
  email: "admin@starbank.com",
  password: "AdminSecure123!",
  otp: "654321",
  name: "System Administrator",
  role: "Admin"
};

// Educational note: This data is stored in localStorage, not a real database
console.log("🎓 StarBank Demo: Using mock admin authentication for school project");

const AdminAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    otp: ""
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    // Check if admin is already logged in
    const loggedInAdmin = localStorage.getItem("starbank_admin");
    if (loggedInAdmin) {
      navigate("/admin-dashboard");
    }
    
    // Check for logout message
    const logoutMessage = localStorage.getItem("starbank_admin_logout_message");
    if (logoutMessage) {
      setSuccessMessage(logoutMessage);
      localStorage.removeItem("starbank_admin_logout_message");
      setTimeout(() => setSuccessMessage(""), 5000);
    }
  }, [navigate]);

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
    
    // OTP validation
    if (!formData.otp) {
      newErrors.push("OTP is required");
    } else if (formData.otp.length < 6 || formData.otp.length > 10) {
      newErrors.push("OTP must be 6-10 digits");
    } else if (!/^\d+$/.test(formData.otp)) {
      newErrors.push("OTP must contain only numbers");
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
    
    // Simulate API call with longer delay for security
    setTimeout(() => {
      setIsLoading(false);
      
      // Check credentials against mock admin data
      if (
        formData.email === MOCK_ADMIN.email &&
        formData.password === MOCK_ADMIN.password &&
        formData.otp === MOCK_ADMIN.otp
      ) {
        // Store admin in localStorage
        localStorage.setItem("starbank_admin", JSON.stringify({
          email: MOCK_ADMIN.email,
          name: MOCK_ADMIN.name,
          role: MOCK_ADMIN.role
        }));
        
        // Redirect to admin dashboard
        navigate("/admin-dashboard");
      } else {
        setErrors(["Invalid credentials. Access denied."]);
      }
    }, 2500);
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
                          aria-describedby="admin-email-hint"
                        />
                        <p id="admin-email-hint" className="text-xs text-muted-foreground">
                          Demo: admin@starbank.com
                        </p>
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
                          aria-describedby="admin-password-hint"
                        />
                        <p id="admin-password-hint" className="text-xs text-muted-foreground">
                          Demo: AdminSecure123! (minimum 8 characters)
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="admin-otp">Administrative OTP (6-10 digits)</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={formData.otp}
                            onChange={(value) => handleInputChange("otp", value)}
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
                        <p className="text-xs text-muted-foreground text-center">
                          Demo OTP: 654321
                        </p>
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