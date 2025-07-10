import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, Globe, Building, ArrowRight } from "lucide-react";

interface TransferProgressModalProps {
  open: boolean;
  onComplete: () => void;
  transferType: 'internal' | 'external' | 'international';
  transferData: {
    amount: number;
    recipientName?: string;
    bankName?: string;
    fromAccountType?: string;
    toAccountType?: string;
  };
}

const progressSteps = {
  internal: [
    { label: "Validating accounts", delay: 800 },
    { label: "Processing transfer", delay: 1200 },
    { label: "Updating balances", delay: 800 },
    { label: "Transfer completed", delay: 500 }
  ],
  external: [
    { label: "Validating recipient details", delay: 1000 },
    { label: "Processing with external bank", delay: 1500 },
    { label: "Confirming transaction", delay: 1000 },
    { label: "Transfer initiated", delay: 500 }
  ],
  international: [
    { label: "Validating SWIFT details", delay: 1200 },
    { label: "Compliance verification", delay: 1500 },
    { label: "Processing through SWIFT network", delay: 2000 },
    { label: "Transfer submitted for processing", delay: 800 }
  ]
};

export const TransferProgressModal = ({ 
  open, 
  onComplete, 
  transferType, 
  transferData 
}: TransferProgressModalProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const steps = progressSteps[transferType];
  const totalSteps = steps.length;

  useEffect(() => {
    if (!open) {
      setCurrentStep(0);
      setProgress(0);
      setIsComplete(false);
      return;
    }

    let timeouts: NodeJS.Timeout[] = [];
    let accumulatedDelay = 0;

    steps.forEach((step, index) => {
      accumulatedDelay += step.delay;
      
      const timeout = setTimeout(() => {
        setCurrentStep(index + 1);
        setProgress(((index + 1) / totalSteps) * 100);
        
        if (index === totalSteps - 1) {
          setIsComplete(true);
          // Complete after a brief pause to show final state
          setTimeout(() => {
            onComplete();
          }, 1500);
        }
      }, accumulatedDelay);
      
      timeouts.push(timeout);
    });

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [open, onComplete, steps, totalSteps]);

  const getTransferIcon = () => {
    switch (transferType) {
      case 'internal': return <ArrowRight className="h-8 w-8 text-primary" />;
      case 'external': return <Building className="h-8 w-8 text-primary" />;
      case 'international': return <Globe className="h-8 w-8 text-primary" />;
    }
  };

  const getTransferTitle = () => {
    switch (transferType) {
      case 'internal': return 'Processing Internal Transfer';
      case 'external': return 'Processing External Transfer';
      case 'international': return 'Processing International Transfer';
    }
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            {getTransferIcon()}
            {getTransferTitle()}
          </DialogTitle>
          <DialogDescription>
            Please wait while we process your transfer...
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Transfer Summary */}
          <div className="text-center p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg">
            <div className="text-2xl font-bold text-primary mb-1">
              ${transferData.amount.toFixed(2)}
            </div>
            <div className="text-sm text-muted-foreground">
              {transferType === 'internal' ? (
                `${transferData.fromAccountType} → ${transferData.toAccountType}`
              ) : (
                `To ${transferData.recipientName || 'Recipient'}`
              )}
            </div>
            {transferData.bankName && (
              <div className="text-xs text-muted-foreground mt-1">
                {transferData.bankName}
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Processing Progress</span>
              <Badge variant="outline">
                {Math.round(progress)}%
              </Badge>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Processing Steps */}
          <div className="space-y-3">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`flex items-center gap-3 p-2 rounded-lg transition-all duration-300 ${
                  index < currentStep
                    ? 'bg-green-50 text-green-700'
                    : index === currentStep - 1
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-muted-foreground'
                }`}
              >
                {index < currentStep ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : index === currentStep - 1 ? (
                  <Clock className="h-5 w-5 text-blue-600 animate-pulse" />
                ) : (
                  <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                )}
                <span className="text-sm font-medium">{step.label}</span>
              </div>
            ))}
          </div>

          {/* Completion Message */}
          {isComplete && (
            <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
              <p className="text-green-800 font-medium">
                {transferType === 'international' 
                  ? 'Transfer submitted successfully!'
                  : 'Transfer completed successfully!'
                }
              </p>
              <p className="text-green-600 text-sm mt-1">
                Redirecting to confirmation...
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};