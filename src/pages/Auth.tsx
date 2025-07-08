import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Vault, Lock, CreditCard, AlertCircle } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import securityImage from "@/assets/security-lock.jpg";

// Mock user data for school project demonstration
// NO REAL AUTHENTICATION - FOR EDUCATIONAL PURPOSES ONLY
const MOCK_USER = {
  email: "john.doe@starbank.com",
  password: "Secure123!",
  otp: "123456",
  name: "John Doe"
};

// Educational note: This data is stored in localStorage, not a real database
console.log("🎓 StarBank Demo: Using mock authentication for school project");

const Auth = () => {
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
    // Check if user is already logged in
    const loggedInUser = localStorage.getItem("starbank_user");
    if (loggedInUser) {
      navigate("/dashboard");
    }
    
    // Check for logout message
    const logoutMessage = localStorage.getItem("starbank_logout_message");
    if (logoutMessage) {
      setSuccessMessage(logoutMessage);
      localStorage.removeItem("starbank_logout_message");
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
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      
      // Check credentials against mock data
      if (
        formData.email === MOCK_USER.email &&
        formData.password === MOCK_USER.password &&
        formData.otp === MOCK_USER.otp
      ) {
        // Store user in localStorage
        localStorage.setItem("starbank_user", JSON.stringify({
          email: MOCK_USER.email,
          name: MOCK_USER.name
        }));
        
        // Redirect to dashboard
        navigate("/dashboard");
      } else {
        setErrors(["Invalid email, password, or OTP. Please try again."]);
      }
    }, 2000);
  };

  const handleForgotPassword = () => {
    setSuccessMessage("Reset link sent to your email address");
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

                    <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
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
                          aria-describedby="email-hint"
                        />
                        <p id="email-hint" className="text-xs text-muted-foreground">
                          Demo: john.doe@starbank.com
                        </p>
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
                          aria-describedby="password-hint"
                        />
                        <p id="password-hint" className="text-xs text-muted-foreground">
                          Demo: Secure123! (minimum 8 characters)
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="otp">Security OTP (6-10 digits)</Label>
                        <div className="flex justify-center">
                          <InputOTP 
                            maxLength={10}
                            value={formData.otp}
                            onChange={(value) => handleInputChange("otp", value)}
                            className="gap-2"
                          >
                            <InputOTPGroup className="gap-2">
                              <InputOTPSlot index={0} className="w-10 h-10" />
                              <InputOTPSlot index={1} className="w-10 h-10" />
                              <InputOTPSlot index={2} className="w-10 h-10" />
                              <InputOTPSlot index={3} className="w-10 h-10" />
                              <InputOTPSlot index={4} className="w-10 h-10" />
                              <InputOTPSlot index={5} className="w-10 h-10" />
                            </InputOTPGroup>
                          </InputOTP>
                        </div>
                        <p className="text-xs text-muted-foreground text-center">
                          Demo OTP: 123456
                        </p>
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
                        aria-describedby="login-button-desc"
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
                      <p id="login-button-desc" className="sr-only">
                        Click to sign in to your StarBank account
                      </p>
                    </form>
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