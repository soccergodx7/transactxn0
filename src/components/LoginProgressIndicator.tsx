import { useState, useEffect } from "react";
import { CheckCircle2, Mail, Shield, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface LoginProgressIndicatorProps {
  currentStep: 'email' | 'security' | 'complete';
  className?: string;
}

const steps = [
  { key: 'email', label: 'Authentication', icon: Mail },
  { key: 'security', label: 'Security Verification', icon: Shield },
  { key: 'complete', label: 'Access Granted', icon: User },
];

export const LoginProgressIndicator = ({ currentStep, className }: LoginProgressIndicatorProps) => {
  const [animatedSteps, setAnimatedSteps] = useState<string[]>([]);

  useEffect(() => {
    const stepIndex = steps.findIndex(step => step.key === currentStep);
    const completedSteps = steps.slice(0, stepIndex + 1).map(step => step.key);
    
    // Animate steps one by one with delay
    completedSteps.forEach((step, index) => {
      setTimeout(() => {
        setAnimatedSteps(prev => [...prev.filter(s => s !== step), step]);
      }, index * 300);
    });
  }, [currentStep]);

  const getStepStatus = (stepKey: string) => {
    const stepIndex = steps.findIndex(step => step.key === stepKey);
    const currentIndex = steps.findIndex(step => step.key === currentStep);
    
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'pending';
  };

  return (
    <div className={cn("w-full max-w-md mx-auto", className)}>
      <div className="relative">
        {/* Progress Line */}
        <div className="absolute top-6 left-0 right-0 h-0.5 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-primary via-primary-light to-gold transition-all duration-1000 ease-out shadow-glow animate-shimmer"
            style={{ 
              width: currentStep === 'email' ? '0%' : currentStep === 'security' ? '50%' : '100%',
              background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--primary-light)), hsl(var(--gold)))'
            }}
          />
        </div>

        {/* Steps */}
        <div className="relative flex justify-between">
          {steps.map((step, index) => {
            const status = getStepStatus(step.key);
            const isAnimated = animatedSteps.includes(step.key);
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex flex-col items-center space-y-2">
                {/* Step Circle */}
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 relative",
                  "before:absolute before:inset-0 before:rounded-full before:transition-all before:duration-500",
                  status === 'completed' && [
                    "bg-gradient-to-br from-success to-success/80 text-white shadow-success",
                    "before:animate-pulse-glow before:bg-success/30",
                    isAnimated && "animate-bounce-gentle"
                  ],
                  status === 'active' && [
                    "bg-gradient-to-br from-primary to-primary-light text-white shadow-banking",
                    "before:animate-pulse-glow before:bg-primary/30 animate-pulse-gentle"
                  ],
                  status === 'pending' && [
                    "bg-muted text-muted-foreground border-2 border-muted-foreground/20"
                  ]
                )}>
                  {status === 'completed' ? (
                    <CheckCircle2 className="h-6 w-6 animate-scale-in" />
                  ) : (
                    <Icon className={cn(
                      "h-5 w-5 transition-all duration-300",
                      status === 'active' && "animate-pulse"
                    )} />
                  )}
                </div>

                {/* Step Label */}
                <div className={cn(
                  "text-xs font-medium text-center transition-all duration-300",
                  status === 'completed' && "text-success",
                  status === 'active' && "text-primary font-semibold",
                  status === 'pending' && "text-muted-foreground"
                )}>
                  {step.label}
                </div>

                {/* Sparkle Effect for Active Step */}
                {status === 'active' && (
                  <div className="absolute -top-2 -left-2 w-16 h-16 pointer-events-none">
                    <div className="absolute inset-0 animate-spin-slow">
                      <div className="w-2 h-2 bg-gold rounded-full absolute top-0 left-1/2 transform -translate-x-1/2 animate-pulse" />
                      <div className="w-1.5 h-1.5 bg-primary rounded-full absolute top-1/2 right-0 transform -translate-y-1/2 animate-pulse [animation-delay:0.3s]" />
                      <div className="w-1 h-1 bg-primary-light rounded-full absolute bottom-0 left-1/4 animate-pulse [animation-delay:0.6s]" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Status Message */}
      <div className="mt-6 text-center">
        <div className={cn(
          "text-sm transition-all duration-500 animate-fade-in",
          currentStep === 'email' && "text-primary",
          currentStep === 'security' && "text-primary font-medium",
          currentStep === 'complete' && "text-success font-semibold"
        )}>
          {currentStep === 'email' && "Please enter your login credentials"}
          {currentStep === 'security' && "🔐 Verifying your security code..."}
          {currentStep === 'complete' && "✨ Welcome back! Redirecting to dashboard..."}
        </div>
      </div>
    </div>
  );
};