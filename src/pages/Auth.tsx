import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Vault, Lock, CreditCard, AlertCircle, UserPlus, Ban, Smartphone } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/hooks/useAuth";
import { useSecurityCode } from "@/hooks/useSecurityCode";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";
import { supabase } from "@/integrations/supabase/client";
import securityImage from "@/assets/security-lock.jpg";
const Auth = () => {
  const {
    signIn,
    signUp,
    user
  } = useAuth();
  const { settings } = useWebsiteSettings();
  const { verifySecurityCode } = useSecurityCode();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  // Removed activeTab since we only have signin now
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [showFrozenAccountDialog, setShowFrozenAccountDialog] = useState(false);
  
  // Security Code states
  const [requiresSecurityCode, setRequiresSecurityCode] = useState(false);
  const [securityCode, setSecurityCode] = useState("");
  const [tempUserId, setTempUserId] = useState<string | null>(null);
  const [securityCodeAttempts, setSecurityCodeAttempts] = useState(0);
  const [tempSession, setTempSession] = useState<any>(null);
  useEffect(() => {
    // Redirect if already logged in
    if (user) {
      navigate("/dashboard");
    }
  }, [user, navigate]);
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
      // First step: authenticate with email/password
      const { data: signInData, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        if (error.message === 'ACCOUNT_FROZEN') {
          setShowFrozenAccountDialog(true);
        } else if (error.message === 'ADMIN_LOGIN_RESTRICTED') {
          setErrors(["Admin accounts cannot login through the customer portal. Please use the admin login page."]);
        } else if (error.message.includes('Invalid login credentials')) {
          setErrors(["Invalid email or password. Please try again."]);
        } else {
          setErrors([error.message]);
        }
        return;
      }

      if (signInData.user) {
        // Check if security code is required
        const { data: securityData, error: securityError } = await supabase
          .from('user_security')
          .select('security_code_enabled')
          .eq('user_id', signInData.user.id)
          .maybeSingle();

        if (securityError) {
          console.error('Error checking security code:', securityError);
        }

        if (securityData?.security_code_enabled) {
          // Security code required - store session temporarily and show security code form
          setTempSession(signInData.session);
          setTempUserId(signInData.user.id);
          setRequiresSecurityCode(true);
          setSecurityCodeAttempts(0);
          
          // Sign out but keep temp data for restoration
          await supabase.auth.signOut();
        } else {
          // No security code required - user is already signed in, navigation will happen automatically
          // Do nothing as the auth state change will handle navigation
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      setErrors(["An unexpected error occurred. Please try again."]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSecurityCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempUserId || securityCode.length !== 10) {
      setErrors(["Please enter a 10-digit security code."]);
      return;
    }

    setIsLoading(true);
    setErrors([]);

    try {
      const result = await verifySecurityCode(tempUserId, securityCode);
      const typedResult = result as { success: boolean; error?: string; type?: string };
      
      if (typedResult.success) {
        // Security code verified - restore the session
        if (tempSession) {
          const { error } = await supabase.auth.setSession(tempSession);
          if (error) {
            console.error('Error restoring session:', error);
            setErrors(["Failed to complete sign in. Please try again."]);
          } else {
            // Reset security code state
            setRequiresSecurityCode(false);
            setSecurityCode("");
            setTempUserId(null);
            setSecurityCodeAttempts(0);
            setTempSession(null);
            // Navigation will happen automatically via useAuth's useEffect
          }
        } else {
          // Fallback: sign in again if no session stored
          const { error } = await signIn(formData.email, formData.password);
          if (error) {
            setErrors([error.message]);
          } else {
            setRequiresSecurityCode(false);
            setSecurityCode("");
            setTempUserId(null);
            setSecurityCodeAttempts(0);
          }
        }
      } else {
        setSecurityCodeAttempts(prev => prev + 1);
        setSecurityCode(""); // Clear the code
        
        if (securityCodeAttempts >= 4) {
          setErrors(["Too many failed attempts. Please try signing in again."]);
          setRequiresSecurityCode(false);
          setTempUserId(null);
          setSecurityCodeAttempts(0);
          setTempSession(null);
        } else {
          setErrors([typedResult.error || "Invalid security code. Please try again."]);
        }
      }
    } catch (error) {
      console.error('Security code verification error:', error);
      setErrors(["An error occurred while verifying your security code."]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setRequiresSecurityCode(false);
    setSecurityCode("");
    setTempUserId(null);
    setSecurityCodeAttempts(0);
    setTempSession(null);
    setErrors([]);
  };
  const handleForgotPassword = () => {
    setSuccessMessage("Password reset functionality will be implemented with Supabase Auth");
    setTimeout(() => setSuccessMessage(""), 5000);
  };
  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
  };
  return <div className="min-h-screen bg-background">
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
                Secure access to your {settings?.bankName || 'StarBank'} account
              </p>
              
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Security Image */}
              <div className="order-2 lg:order-1">
                <div className="w-full h-64 lg:h-80 rounded-lg bg-cover bg-center shadow-banking" style={{
                backgroundImage: `url(${securityImage})`
              }} />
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
                      Welcome Back
                    </CardTitle>
                    <CardDescription>
                      Sign in to your {settings?.bankName || 'StarBank'} account
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* Success Message */}
                    {successMessage && <Alert className="mb-4 border-green-200 bg-green-50">
                        <AlertCircle className="h-4 w-4 text-green-600" />
                        <AlertDescription className="text-green-700">
                          {successMessage}
                        </AlertDescription>
                      </Alert>}

                    {/* Error Messages */}
                    {errors.length > 0 && <Alert className="mb-4 border-red-200 bg-red-50">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <AlertDescription className="text-red-700">
                          <ul className="list-disc pl-4 space-y-1">
                            {errors.map((error, index) => <li key={index}>{error}</li>)}
                          </ul>
                        </AlertDescription>
                      </Alert>}

                    {!requiresSecurityCode ? (
                      <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" type="email" value={formData.email} onChange={e => handleInputChange("email", e.target.value)} placeholder="Enter your email address" className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" autoComplete="email" />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" value={formData.password} onChange={e => handleInputChange("password", e.target.value)} placeholder="Enter your password" className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" autoComplete="current-password" />
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-input" />
                          <span className="text-muted-foreground">Remember me</span>
                        </label>
                        <button type="button" onClick={handleForgotPassword} className="text-primary hover:text-primary-dark hover:underline transition-colors">
                          Forgot password?
                        </button>
                      </div>
                      
                      <Button type="submit" variant="banking" className="w-full hover-lift" disabled={isLoading}>
                        {isLoading ? <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Signing In...</span>
                          </div> : "Sign In Securely"}
                      </Button>
                    </form>
                    ) : (
                      <form onSubmit={handleSecurityCodeSubmit} className="space-y-6">
                        <div className="text-center space-y-2">
                          <Smartphone className="h-8 w-8 text-primary mx-auto" />
                          <h3 className="text-lg font-medium">Enter Security Code</h3>
                          <p className="text-sm text-muted-foreground">
                            Please enter your 10-digit security code to complete sign in
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="securityCode">Security Code</Label>
                          <div className="flex justify-center">
                            <InputOTP
                              maxLength={10}
                              value={securityCode}
                              onChange={(value) => setSecurityCode(value)}
                            >
                              <InputOTPGroup>
                                {Array.from({ length: 10 }).map((_, index) => (
                                  <InputOTPSlot key={index} index={index} />
                                ))}
                              </InputOTPGroup>
                            </InputOTP>
                          </div>
                          <p className="text-xs text-muted-foreground text-center">
                            You can also use a backup code if you have one
                          </p>
                        </div>

                        <div className="space-y-3">
                          <Button type="submit" variant="banking" className="w-full" disabled={isLoading || securityCode.length !== 10}>
                            {isLoading ? (
                              <div className="flex items-center space-x-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Verifying...</span>
                              </div>
                            ) : (
                              "Verify Security Code"
                            )}
                          </Button>
                          
                          <Button 
                            type="button" 
                            variant="outline" 
                            className="w-full" 
                            onClick={handleBackToLogin}
                            disabled={isLoading}
                          >
                            Back to Login
                          </Button>
                        </div>
                      </form>
                    )}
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

      {/* Frozen Account Dialog */}
      <Dialog open={showFrozenAccountDialog} onOpenChange={setShowFrozenAccountDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full">
              <Ban className="w-8 h-8 text-red-600" />
            </div>
            <DialogTitle className="text-center text-xl font-bold text-red-600">
              Account Temporarily Frozen
            </DialogTitle>
            <DialogDescription className="text-center">
              Your account has been temporarily frozen for security reasons. 
              Please contact our support team for immediate assistance.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-semibold text-red-800 mb-2">Contact Support</h4>
              <div className="space-y-1 text-sm text-red-700">
                <p>📞 Phone: {settings?.bankPhone || '1-800-STARBANK'}</p>
                <p>✉️ Email: {settings?.contactEmail || 'support@starbank.com'}</p>
                <p>🕒 Available 24/7 for urgent matters</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              onClick={() => setShowFrozenAccountDialog(false)} 
              className="w-full"
              variant="outline"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>;
};
export default Auth;