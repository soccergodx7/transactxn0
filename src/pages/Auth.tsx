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
import { Vault, Lock, CreditCard, AlertCircle, UserPlus, Ban, Smartphone, Shield } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AnimatedBackground from "@/components/AnimatedBackground";
import { useAuth } from "@/hooks/useAuth";
import { useSecurityCode } from "@/hooks/useSecurityCode";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";
import { supabase } from "@/integrations/supabase/client";
const bankingProfessional = "/lovable-uploads/security-professional-new.png";
const Auth = () => {
  const {
    signIn,
    signUp,
    user
  } = useAuth();
  const {
    settings
  } = useWebsiteSettings();
  const {
    verifySecurityCode
  } = useSecurityCode();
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
  const [isAccountLocked, setIsAccountLocked] = useState(false);

  // Security Code states
  const [requiresSecurityCode, setRequiresSecurityCode] = useState(false);
  const [securityCode, setSecurityCode] = useState("");
  const [tempUserId, setTempUserId] = useState<string | null>(null);
  const [securityCodeAttempts, setSecurityCodeAttempts] = useState(0);
  const [validatedCredentials, setValidatedCredentials] = useState<{
    email: string;
    password: string;
  } | null>(null);
  useEffect(() => {
    console.log('Auth useEffect triggered:', {
      user: !!user,
      requiresSecurityCode,
      isAccountLocked,
      userEmail: user?.email
    });
    // Only redirect if already logged in AND not in security code flow AND account is not locked
    if (user && !requiresSecurityCode && !isAccountLocked) {
      console.log('Redirecting to dashboard');
      navigate("/dashboard");
    }
  }, [user, navigate, requiresSecurityCode, isAccountLocked]);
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
      console.log('Checking account status before login...');
      
      // Step 1: Check if account is locked BEFORE attempting sign-in
      const { data: statusData, error: statusError } = await supabase.functions.invoke(
        'check-account-status',
        {
          body: { email: formData.email }
        }
      );

      if (statusError) {
        console.error('Failed to check account status:', statusError);
        setErrors(['Failed to verify account status. Please try again.']);
        return;
      }

      console.log('Account status check result:', statusData);

      // Step 2: If account is locked, show dialog and don't attempt sign-in
      if (statusData?.locked) {
        console.log('Account is locked, showing dialog without signing in');
        setIsAccountLocked(true);
        setShowFrozenAccountDialog(true);
        return;
      }

      console.log('Account not locked, proceeding with authentication');
      
      // Step 3: Attempt to sign in only if account is not locked
      const { error: signInError } = await signIn(formData.email, formData.password);
      
      if (signInError) {
        console.error('Sign in error:', signInError);
        if (signInError.message.includes('Invalid login credentials')) {
          setErrors(['Invalid email or password']);
        } else if (signInError.message.includes('Email not confirmed')) {
          setErrors(['Please confirm your email address before logging in']);
        } else {
          setErrors([signInError.message]);
        }
        return;
      }

      console.log('Sign in successful, getting session...');
      
      // Step 4: Get the current session to access user ID
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.user) {
        setErrors(["Authentication failed. Please try again."]);
        return;
      }

      console.log('Session retrieved, fetching profile for security code check...');

      // Step 5: Check user profile for security code requirements
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, transfer_code_1_enabled')
        .eq('id', session.user.id)
        .single();

      if (profileError) {
        console.error('Profile fetch error:', profileError);
        setErrors(["An error occurred. Please try again."]);
        await supabase.auth.signOut();
        return;
      }

      // Step 6: Check if security code is required
      if (profile.transfer_code_1_enabled) {
        console.log('Security code required, signing out temporarily');
        // Security code required - sign out temporarily and prompt for it
        await supabase.auth.signOut();
        setValidatedCredentials({
          email: formData.email,
          password: formData.password
        });
        setTempUserId(profile.id);
        setRequiresSecurityCode(true);
        return;
      }

      console.log('No security code required, authentication complete');
      // Step 7: No security code required - user is already signed in, will redirect via useEffect
    } catch (error) {
      console.error('Auth error:', error);
      setErrors(["An unexpected error occurred. Please try again."]);
    } finally {
      setIsLoading(false);
    }
  };
  const handleSecurityCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempUserId || securityCode.length !== 10 || !validatedCredentials) {
      setErrors(["Please enter a 10-digit security code."]);
      return;
    }
    setIsLoading(true);
    setErrors([]);
    try {
      const result = await verifySecurityCode(tempUserId, securityCode);
      const typedResult = result as {
        success: boolean;
        error?: string;
        type?: string;
      };
      if (typedResult.success) {
        // Security code verified - now sign in the user
        const {
          error: signInError
        } = await signIn(validatedCredentials.email, validatedCredentials.password);
        if (!signInError) {
          // Clear all security states
          setRequiresSecurityCode(false);
          setSecurityCode("");
          setTempUserId(null);
          setSecurityCodeAttempts(0);
          setValidatedCredentials(null);
          // Navigation will happen automatically via useAuth
        } else {
          setErrors([signInError.message]);
        }
      } else {
        setSecurityCodeAttempts(prev => prev + 1);
        setSecurityCode(""); // Clear the code

        if (securityCodeAttempts >= 4) {
          setErrors(["Too many failed attempts. Please try signing in again."]);
          setRequiresSecurityCode(false);
          setTempUserId(null);
          setSecurityCodeAttempts(0);
          setValidatedCredentials(null);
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
    setValidatedCredentials(null);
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
  return <div className="min-h-screen bg-background relative">
      <AnimatedBackground />
      <Header />
      
      {/* Auth Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12 relative">
                {/* Background accent */}
                <div className="absolute inset-0 -top-8 -bottom-8 bg-gradient-to-br from-primary/5 via-transparent to-gold/5 rounded-3xl"></div>
                
                {/* Enhanced title */}
                <div className="relative z-10">
                  <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-primary via-primary-dark to-gold bg-clip-text text-transparent mb-6 animate-slide-in-up [animation-delay:200ms] opacity-0 [animation-fill-mode:forwards]">
                    Customer Portal
                  </h1>
                  <div className="flex items-center justify-center gap-2 mb-4 animate-slide-in-up [animation-delay:300ms] opacity-0 [animation-fill-mode:forwards]">
                    <div className="h-px bg-gradient-to-r from-transparent via-primary to-transparent flex-1 max-w-16"></div>
                    <Shield className="h-4 w-4 text-gold" />
                    <div className="h-px bg-gradient-to-r from-transparent via-primary to-transparent flex-1 max-w-16"></div>
                  </div>
                  <p className="text-xl lg:text-2xl text-muted-foreground font-medium animate-slide-in-up [animation-delay:400ms] opacity-0 [animation-fill-mode:forwards]">
                    Secure access to your <span className="text-primary font-semibold">{settings?.bankName || 'StarBank'}</span> account
                  </p>
                  
                  {/* Trust indicators */}
                  <div className="flex items-center justify-center gap-6 mt-6 animate-slide-in-up [animation-delay:500ms] opacity-0 [animation-fill-mode:forwards]">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-success rounded-full"></div>
                      <span>256-bit Encryption</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-success rounded-full"></div>
                      <span>FDIC Insured</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-success rounded-full"></div>
                      <span>24/7 Monitoring</span>
                    </div>
                  </div>
                </div>
              </div>


            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Security Image */}
              <div className="order-2 lg:order-1 animate-slide-in-up [animation-delay:200ms] opacity-0 [animation-fill-mode:forwards]">
                <div className="w-full h-64 lg:h-80 rounded-lg bg-cover bg-center shadow-banking transition-transform duration-500 hover:scale-105" style={{
                backgroundImage: `url(${bankingProfessional})`
              }} />
                <div className="mt-6 space-y-4">
                  <div className="flex items-center space-x-3 animate-slide-in-up [animation-delay:400ms] opacity-0 [animation-fill-mode:forwards] transition-all duration-300 hover:translate-x-2">
                    <Lock className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Secure Customer Support System</span>
                  </div>
                  <div className="flex items-center space-x-3 animate-slide-in-up [animation-delay:500ms] opacity-0 [animation-fill-mode:forwards] transition-all duration-300 hover:translate-x-2">
                    <Vault className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Convenient Bank Transfers

                  </span>
                  </div>
                  <div className="flex items-center space-x-3 animate-slide-in-up [animation-delay:600ms] opacity-0 [animation-fill-mode:forwards] transition-all duration-300 hover:translate-x-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    <span className="text-sm text-muted-foreground">Fast and Efficient Deposit Options</span>
                  </div>
                </div>
              </div>

              {/* Auth Form */}
              <div className="order-1 lg:order-2 animate-slide-in-right [animation-delay:100ms] opacity-0 [animation-fill-mode:forwards]">
                <Card className="shadow-banking transition-all duration-500 hover:shadow-2xl hover:-translate-y-1">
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

                    {!requiresSecurityCode ? <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2 animate-slide-in-up [animation-delay:300ms] opacity-0 [animation-fill-mode:forwards]">
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" type="email" value={formData.email} onChange={e => handleInputChange("email", e.target.value)} placeholder="Enter your email address" className="transition-all duration-300 focus:ring-2 focus:ring-primary/20 focus:scale-105" autoComplete="email" />
                      </div>
                      
                      <div className="space-y-2 animate-slide-in-up [animation-delay:400ms] opacity-0 [animation-fill-mode:forwards]">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" value={formData.password} onChange={e => handleInputChange("password", e.target.value)} placeholder="Enter your password" className="transition-all duration-300 focus:ring-2 focus:ring-primary/20 focus:scale-105" autoComplete="current-password" />
                      </div>
                      
                      <div className="flex items-center justify-between text-sm animate-slide-in-up [animation-delay:500ms] opacity-0 [animation-fill-mode:forwards]">
                        <label className="flex items-center space-x-2 cursor-pointer transition-all duration-200 hover:text-primary">
                          <input type="checkbox" className="rounded border-input transition-all duration-200" />
                          <span className="text-muted-foreground">Remember me</span>
                        </label>
                        <button type="button" onClick={handleForgotPassword} className="text-primary hover:text-primary-dark hover:underline transition-all duration-200 hover:scale-105">
                          Forgot password?
                        </button>
                      </div>
                      
                      <Button type="submit" variant="banking" className="w-full hover-lift animate-slide-in-up [animation-delay:600ms] opacity-0 [animation-fill-mode:forwards] transition-all duration-300 hover:scale-105 active:scale-95" disabled={isLoading}>
                        {isLoading ? <div className="flex items-center space-x-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Signing In...</span>
                          </div> : "Sign In Securely"}
                      </Button>
                    </form> : <form onSubmit={handleSecurityCodeSubmit} className="space-y-6">
                        <div className="text-center space-y-2 animate-scale-in">
                          <div className="animate-pulse-glow">
                            <Smartphone className="h-8 w-8 text-primary mx-auto" />
                          </div>
                          <h3 className="text-lg font-medium animate-slide-in-up [animation-delay:100ms] opacity-0 [animation-fill-mode:forwards]">Enter Security Code</h3>
                          <p className="text-sm text-muted-foreground animate-slide-in-up [animation-delay:200ms] opacity-0 [animation-fill-mode:forwards]">
                            Please enter your 10-digit security code to complete sign in
                          </p>
                        </div>

                        <div className="space-y-2 animate-slide-in-up [animation-delay:300ms] opacity-0 [animation-fill-mode:forwards]">
                          <Label htmlFor="securityCode">Security Code</Label>
                          <div className="flex justify-center">
                            <InputOTP maxLength={10} value={securityCode} onChange={value => setSecurityCode(value)} className="transition-all duration-300 hover:scale-105">
                              <InputOTPGroup>
                                {Array.from({
                              length: 10
                            }).map((_, index) => <InputOTPSlot key={index} index={index} className="transition-all duration-200 hover:border-primary focus:ring-2 focus:ring-primary/20" />)}
                              </InputOTPGroup>
                            </InputOTP>
                          </div>
                          <p className="text-xs text-muted-foreground text-center">
                            You can also use a backup code if you have one
                          </p>
                        </div>

                        <div className="space-y-3 animate-slide-in-up [animation-delay:400ms] opacity-0 [animation-fill-mode:forwards]">
                          <Button type="submit" variant="banking" className="w-full transition-all duration-300 hover:scale-105 active:scale-95" disabled={isLoading || securityCode.length !== 10}>
                            {isLoading ? <div className="flex items-center space-x-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                <span>Verifying...</span>
                              </div> : "Verify Security Code"}
                          </Button>
                          
                          <Button type="button" variant="outline" className="w-full transition-all duration-300 hover:scale-105 active:scale-95" onClick={handleBackToLogin} disabled={isLoading}>
                            Back to Login
                          </Button>
                        </div>
                      </form>}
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
      <Dialog open={showFrozenAccountDialog} onOpenChange={() => {}} modal={true}>
        <DialogContent 
          className="max-w-md"
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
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
            <Button onClick={() => {
              setShowFrozenAccountDialog(false);
              setIsAccountLocked(false);
            }} className="w-full" variant="outline">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>;
};
export default Auth;