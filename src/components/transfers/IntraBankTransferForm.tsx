import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Building, Send, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { parseDecimalAmount, formatCurrencyAmount, capitalizeAccountType, getCurrencySymbol } from "@/lib/utils";
import { TransferReviewModal } from "./TransferReviewModal";
import { TransferProgressModal } from "./TransferProgressModal";
import { TransferConfirmation } from "./TransferConfirmation";
import { AccountBlockedModal } from "./AccountBlockedModal";
import { ExchangeRateModal, getExchangeRate, convertAmount } from "./ExchangeRateModal";
interface Account {
  id: string;
  account_type: string;
  account_number: string;
  balance: number;
  status: string;
  currency: string;
  transfers_blocked?: boolean;
  transfers_blocked_message?: string | null;
  hidden?: boolean;
}
interface IntraBankTransferFormProps {
  accounts: Account[];
  onTransferComplete: () => void;
}
export const IntraBankTransferForm = ({ accounts, onTransferComplete }: IntraBankTransferFormProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [transferStep, setTransferStep] = useState<"form" | "review" | "exchange" | "progress" | "confirmation">(
    "form",
  );
  const [transferResult, setTransferResult] = useState<any>(null);
  const [hasProcessed, setHasProcessed] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    fromAccount: "",
    recipientAccountNumber: "",
    amount: "",
    description: "",
  });

  // Recipient validation state
  const [recipientName, setRecipientName] = useState<string | null>(null);
  const [recipientAccountId, setRecipientAccountId] = useState<string | null>(null);
  const [recipientCurrency, setRecipientCurrency] = useState<string | null>(null);
  const [validatingRecipient, setValidatingRecipient] = useState(false);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    [key: string]: string;
  }>({});

  // Account blocked state
  const [accountBlockedModalOpen, setAccountBlockedModalOpen] = useState(false);
  const [blockedAccountMessage, setBlockedAccountMessage] = useState("");

  // Exchange rate state
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [exchangeData, setExchangeData] = useState<{
    fromCurrency: string;
    toCurrency: string;
    fromAmount: number;
    toAmount: number;
    exchangeRate: number;
  } | null>(null);

  // Validate recipient account when account number changes
  useEffect(() => {
    const validateRecipientAccount = async () => {
      if (!formData.recipientAccountNumber || formData.recipientAccountNumber.length < 5) {
        setRecipientName(null);
        setRecipientAccountId(null);
        setRecipientCurrency(null);
        setRecipientError(null);
        return;
      }
      setValidatingRecipient(true);
      setRecipientError(null);
      try {
        // Look up account by account number within this bank
        const { data, error } = await supabase
          .from("accounts")
          .select("id, user_id, currency")
          .eq("account_number", formData.recipientAccountNumber)
          .eq("status", "active")
          .maybeSingle();
        if (error) throw error;
        if (!data) {
          setRecipientName(null);
          setRecipientAccountId(null);
          setRecipientCurrency(null);
          setRecipientError("Account not found");
          return;
        }

        // Check if it's the user's own account
        if (data.user_id === user?.id) {
          setRecipientName(null);
          setRecipientAccountId(null);
          setRecipientCurrency(null);
          setRecipientError("Cannot transfer to your own account. Use 'Between My Accounts' instead.");
          return;
        }

        // Get the recipient's name from profiles
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", data.user_id)
          .single();
        if (profileError) throw profileError;
        setRecipientName(profileData.full_name);
        setRecipientAccountId(data.id);
        setRecipientCurrency(data.currency || "USD");
        setRecipientError(null);
      } catch (error) {
        console.error("Error validating recipient:", error);
        setRecipientName(null);
        setRecipientAccountId(null);
        setRecipientCurrency(null);
        setRecipientError("Error validating account");
      } finally {
        setValidatingRecipient(false);
      }
    };
    const debounceTimer = setTimeout(validateRecipientAccount, 500);
    return () => clearTimeout(debounceTimer);
  }, [formData.recipientAccountNumber, user?.id]);
  const validateForm = () => {
    const errors: {
      [key: string]: string;
    } = {};
    if (!formData.fromAccount) errors.fromAccount = "Please select a source account";
    if (!formData.recipientAccountNumber) errors.recipientAccountNumber = "Please enter recipient account number";
    if (!recipientName) errors.recipientAccountNumber = recipientError || "Invalid account number";
    if (!formData.amount) errors.amount = "Please enter an amount";
    const amount = parseFloat(formData.amount);
    if (formData.amount && (isNaN(amount) || amount <= 0)) {
      errors.amount = "Please enter a valid amount greater than 0";
    }
    const selectedAccount = accounts.find((acc) => acc.id === formData.fromAccount);
    if (selectedAccount && amount > selectedAccount.balance) {
      errors.amount = "Your account balance is insufficient for this transfer";
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    const fromAccount = accounts.find((acc) => acc.id === formData.fromAccount);
    if (fromAccount?.transfers_blocked) {
      setBlockedAccountMessage(
        fromAccount.transfers_blocked_message || "This account has been blocked for transfers. Please contact support.",
      );
      setAccountBlockedModalOpen(true);
      return;
    }
    setTransferStep("review");
  };
  const handleReviewConfirm = () => {
    const fromAccount = accounts.find((acc) => acc.id === formData.fromAccount);
    const fromCurrency = fromAccount?.currency || "USD";
    const toCurrency = recipientCurrency || "USD";

    // Check if currencies are different
    if (fromCurrency !== toCurrency) {
      const amount = parseDecimalAmount(formData.amount);
      const exchangeRate = getExchangeRate(fromCurrency, toCurrency);
      const convertedAmount = convertAmount(amount, fromCurrency, toCurrency);
      setExchangeData({
        fromCurrency,
        toCurrency,
        fromAmount: amount,
        toAmount: convertedAmount,
        exchangeRate,
      });
      setTransferStep("exchange");
      setShowExchangeModal(true);
    } else {
      setTransferStep("progress");
    }
  };
  const handleExchangeConfirm = () => {
    setShowExchangeModal(false);
    setTransferStep("progress");
  };
  const processTransfer = async () => {
    setLoading(true);
    try {
      const amount = parseDecimalAmount(formData.amount);
      const fromAccount = accounts.find((acc) => acc.id === formData.fromAccount);
      const fromCurrency = fromAccount?.currency || "USD";
      const toCurrency = recipientCurrency || "USD";

      // Calculate converted amount if currencies differ
      const finalAmount = fromCurrency !== toCurrency ? convertAmount(amount, fromCurrency, toCurrency) : amount;

      // Use intra-bank transfer RPC - transfers are immediate within same bank
      const { data, error } = await (supabase as any).rpc("process_intrabank_transfer", {
        p_from_account_id: formData.fromAccount,
        p_to_account_id: recipientAccountId,
        p_amount: amount,
        p_converted_amount: finalAmount,
        p_from_currency: fromCurrency,
        p_to_currency: toCurrency,
        p_description: formData.description || `Transfer to ${recipientName}`,
      });
      if (error) throw error;
      if (!data.success) {
        toast({
          title: "Transfer Failed",
          description: data.error,
          variant: "destructive",
        });
        setTransferStep("form");
        return;
      }
      setTransferResult({
        referenceNumber: data.reference_number || `CIB-${Date.now()}`,
        amount: amount,
        convertedAmount: fromCurrency !== toCurrency ? finalAmount : undefined,
        fromCurrency,
        toCurrency: fromCurrency !== toCurrency ? toCurrency : undefined,
        fromAccount: `${capitalizeAccountType(fromAccount?.account_type || "")} - ${fromAccount?.account_number}`,
        recipientName: recipientName,
        recipientAccount: formData.recipientAccountNumber,
        timestamp: new Date().toLocaleString(),
        status: "completed",
        description: formData.description || undefined,
      });
      toast({
        title: "Transfer Successful",
        description: `Transfer to ${recipientName} completed successfully.`,
      });
    } catch (error) {
      console.error("Error processing transfer:", error);
      toast({
        title: "Transfer Failed",
        description: "Unable to process transfer. Please try again.",
        variant: "destructive",
      });
      setTransferStep("form");
    } finally {
      setLoading(false);
    }
  };
  const handleProgressComplete = async () => {
    if (hasProcessed) return;
    setHasProcessed(true);
    await processTransfer();
    setTransferStep("confirmation");
  };
  const handleProgressCancel = () => {
    setTransferStep("form");
    setHasProcessed(false);
  };
  const resetForm = () => {
    setFormData({
      fromAccount: "",
      recipientAccountNumber: "",
      amount: "",
      description: "",
    });
    setRecipientName(null);
    setRecipientAccountId(null);
    setRecipientCurrency(null);
    setRecipientError(null);
    setValidationErrors({});
    setTransferStep("form");
    setTransferResult(null);
    setHasProcessed(false);
    setExchangeData(null);
    onTransferComplete();
  };
  const getReviewData = () => {
    const fromAccount = accounts.find((acc) => acc.id === formData.fromAccount);
    return {
      type: "internal" as const,
      fromAccount,
      amount: parseDecimalAmount(formData.amount),
      description: formData.description,
      recipientName: recipientName || undefined,
      recipientAccount: formData.recipientAccountNumber,
    };
  };

  // Show confirmation page
  if (transferStep === "confirmation" && transferResult) {
    return (
      <TransferConfirmation
        transferType="internal"
        transferData={transferResult}
        onReturnToTransfers={resetForm}
        onReturnToDashboard={resetForm}
      />
    );
  }
  const fromAccount = accounts.find((acc) => acc.id === formData.fromAccount);
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Same Bank Transfer</CardTitle>
          <CardDescription>Transfer money to another Capital Investment Bank customer instantly</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fromAccountCIB">From Account</Label>
              <Select
                value={formData.fromAccount}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    fromAccount: value,
                  })
                }
              >
                <SelectTrigger className={validationErrors.fromAccount ? "border-red-500" : ""}>
                  <SelectValue placeholder="Select source account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts
                    .filter((acc) => !acc.hidden)
                    .map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {capitalizeAccountType(account.account_type)} - {account.account_number} (
                        {formatCurrencyAmount(account.balance, account.currency || "USD")})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {validationErrors.fromAccount && <p className="text-sm text-red-500">{validationErrors.fromAccount}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="recipientAccountNumber">Recipient Account Number</Label>
                <div className="relative">
                  <Input
                    id="recipientAccountNumber"
                    placeholder="Enter account number"
                    value={formData.recipientAccountNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recipientAccountNumber: e.target.value,
                      })
                    }
                    className={
                      validationErrors.recipientAccountNumber || recipientError
                        ? "border-red-500 pr-10"
                        : recipientName
                          ? "border-green-500 pr-10"
                          : ""
                    }
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {validatingRecipient && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                    {!validatingRecipient && recipientName && <CheckCircle className="h-4 w-4 text-green-500" />}
                    {!validatingRecipient && recipientError && <XCircle className="h-4 w-4 text-red-500" />}
                  </div>
                </div>
                {validationErrors.recipientAccountNumber && (
                  <p className="text-sm text-red-500">{validationErrors.recipientAccountNumber}</p>
                )}
                {recipientError && !validationErrors.recipientAccountNumber && (
                  <p className="text-sm text-red-500">{recipientError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="recipientName">Account Holder Name</Label>
                <Input
                  id="recipientName"
                  value={recipientName || ""}
                  disabled
                  placeholder="Will be auto-populated"
                  className="bg-muted"
                />
                {recipientName && recipientCurrency && fromAccount && recipientCurrency !== fromAccount.currency && (
                  <p className="text-sm text-amber-600">
                    Currency conversion will apply ({fromAccount.currency} → {recipientCurrency})
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="amountCIB">Amount ({getCurrencySymbol(fromAccount?.currency || "USD")})</Label>
              <Input
                id="amountCIB"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amount: e.target.value,
                  })
                }
                className={validationErrors.amount ? "border-red-500" : ""}
              />
              {validationErrors.amount && <p className="text-sm text-red-500">{validationErrors.amount}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="descriptionCIB">Reference Note (Optional)</Label>
              <Textarea
                id="descriptionCIB"
                placeholder="What's this transfer for?"
                value={formData.description}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    description: e.target.value,
                  })
                }
              />
            </div>

            <Button type="submit" disabled={loading || validatingRecipient || !recipientName} className="w-full">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Review Transfer
              </div>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Review Modal */}
      <TransferReviewModal
        open={transferStep === "review"}
        onOpenChange={(open) => !open && setTransferStep("form")}
        reviewData={getReviewData()}
        onEdit={() => setTransferStep("form")}
        onConfirm={handleReviewConfirm}
        loading={loading}
      />

      {/* Exchange Rate Modal */}
      {exchangeData && (
        <ExchangeRateModal
          open={showExchangeModal}
          onOpenChange={setShowExchangeModal}
          fromCurrency={exchangeData.fromCurrency}
          toCurrency={exchangeData.toCurrency}
          fromAmount={exchangeData.fromAmount}
          toAmount={exchangeData.toAmount}
          exchangeRate={exchangeData.exchangeRate}
          onConfirm={handleExchangeConfirm}
          onCancel={() => {
            setShowExchangeModal(false);
            setTransferStep("review");
          }}
          loading={loading}
        />
      )}

      {/* Progress Modal */}
      <TransferProgressModal
        open={transferStep === "progress"}
        onComplete={handleProgressComplete}
        onCancel={handleProgressCancel}
        transferType="internal"
        transferData={{
          amount: parseDecimalAmount(formData.amount),
          recipientName: recipientName || undefined,
        }}
      />

      {/* Account Blocked Modal */}
      <AccountBlockedModal
        isOpen={accountBlockedModalOpen}
        onClose={() => setAccountBlockedModalOpen(false)}
        message={blockedAccountMessage}
      />
    </>
  );
};
