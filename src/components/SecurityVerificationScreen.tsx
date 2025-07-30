import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Smartphone, AlertCircle } from "lucide-react";
import { useSecurityCode } from "@/hooks/useSecurityCode";
import { useAuth } from "@/hooks/useAuth";
import { LoginProgressIndicator } from "@/components/LoginProgressIndicator";

interface SecurityVerificationScreenProps {
  userId: string;
  onVerified: () => void;
  onBack: () => void;
}

export const SecurityVerificationScreen = ({ 
  userId, 
  onVerified, 
  onBack 
}: SecurityVerificationScreenProps) => {
  const [securityCode, setSecurityCode] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { verifySecurityCode } = useSecurityCode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (securityCode.length !== 10) {
      setErrors(["Please enter a 10-digit security code."]);
      return;
    }

    setIsLoading(true);
    setErrors([]);

    try {
      const result = await verifySecurityCode(userId, securityCode);
      const typedResult = result as { success: boolean; error?: string; type?: string };
      
      if (typedResult.success) {
        onVerified();
      } else {
        setAttempts(prev => prev + 1);
        setSecurityCode(""); // Clear the code
        
        if (attempts >= 4) {
          setErrors(["Too many failed attempts. Please try signing in again."]);
          setTimeout(() => onBack(), 2000);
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

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      {/* Progress Indicator */}
      <div className="relative z-10 mb-8 animate-slide-in-up [animation-delay:200ms] opacity-0 [animation-fill-mode:forwards]">
        <LoginProgressIndicator currentStep="security" />
      </div>
      
      <Card className="w-full max-w-md shadow-banking animate-scale-in transition-all duration-500 hover:shadow-2xl">
        <CardHeader className="text-center">
          <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse-glow">
            <Smartphone className="h-8 w-8 text-white" />
          </div>
          <CardTitle className="text-2xl text-primary animate-slide-in-up [animation-delay:100ms] opacity-0 [animation-fill-mode:forwards]">Security Verification</CardTitle>
          <CardDescription className="animate-slide-in-up [animation-delay:200ms] opacity-0 [animation-fill-mode:forwards]">
            Please enter your 10-digit security code to access your dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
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
            <div className="space-y-2 animate-slide-in-up [animation-delay:300ms] opacity-0 [animation-fill-mode:forwards]">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={10}
                  value={securityCode}
                  onChange={(value) => setSecurityCode(value)}
                  className="transition-all duration-300 hover:scale-105"
                >
                  <InputOTPGroup>
                    {Array.from({ length: 10 }).map((_, index) => (
                      <InputOTPSlot key={index} index={index} className="transition-all duration-200 hover:border-primary focus:ring-2 focus:ring-primary/20" />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                You can also use a backup code if you have one
              </p>
            </div>

            <div className="space-y-3 animate-slide-in-up [animation-delay:400ms] opacity-0 [animation-fill-mode:forwards]">
              <Button 
                type="submit" 
                variant="banking" 
                className="w-full transition-all duration-300 hover:scale-105 active:scale-95" 
                disabled={isLoading || securityCode.length !== 10}
              >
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
                className="w-full transition-all duration-300 hover:scale-105 active:scale-95" 
                onClick={onBack}
                disabled={isLoading}
              >
                Back to Login
              </Button>
            </div>
          </form>

          <div className="mt-6 text-center animate-fade-in [animation-delay:500ms] opacity-0 [animation-fill-mode:forwards]">
            <p className="text-sm text-muted-foreground">
              Attempts remaining: <span className="font-medium">{5 - attempts}</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};