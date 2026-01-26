import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CheckCircle, XCircle, ExternalLink, User, Building, Shield, DollarSign, FileText, Users, Download, Eye } from "lucide-react";

interface ApplicationDetailsDialogProps {
  application: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export const ApplicationDetailsDialog = ({
  application,
  open,
  onOpenChange,
  onUpdate,
}: ApplicationDetailsDialogProps) => {
  const [adminNotes, setAdminNotes] = useState(application.admin_notes || "");
  const [rejectionReason, setRejectionReason] = useState("");
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const { toast } = useToast();

  const handleApprove = async () => {
    try {
      setProcessing(true);
      
      // Use the new edge function that creates user account automatically
      const { data, error } = await supabase.functions.invoke('approve-account-application', {
        body: {
          application_id: application.id,
          admin_notes: adminNotes || null,
        }
      });

      if (error) throw error;
      
      if (!data?.success) {
        throw new Error(data?.error || 'Failed to approve application');
      }

      // Send approval email notification with account details
      try {
        await supabase.functions.invoke('send-application-decision', {
          body: {
            application_id: application.id,
            decision: 'approved',
            account_number: data.account_number,
            account_type: application.account_type,
            username: application.desired_username,
            temporary_password: data.temporary_password,
            admin_notes: adminNotes,
          }
        });
      } catch (emailError) {
        console.error('Error sending approval email:', emailError);
        // Don't fail the approval if email fails
      }

      toast({
        title: "Success",
        description: `Application approved! Account ${data.account_number} created. User can login with their email.`,
      });

      onUpdate();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error approving application:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to approve application",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
      setShowApproveDialog(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a rejection reason",
        variant: "destructive",
      });
      return;
    }

    try {
      setProcessing(true);
      const { data, error } = await supabase.rpc('reject_account_application', {
        p_application_id: application.id,
        p_rejection_reason: rejectionReason,
        p_admin_notes: adminNotes || null,
      });

      if (error) throw error;

      // Send rejection email notification
      try {
        await supabase.functions.invoke('send-application-decision', {
          body: {
            application_id: application.id,
            decision: 'rejected',
            rejection_reason: rejectionReason,
            admin_notes: adminNotes,
          }
        });
      } catch (emailError) {
        console.error('Error sending rejection email:', emailError);
        // Don't fail the rejection if email fails
      }

      toast({
        title: "Success",
        description: "Application rejected and notification sent",
      });

      onUpdate();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error rejecting application:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to reject application",
        variant: "destructive",
      });
    } finally {
      setProcessing(false);
      setShowRejectDialog(false);
    }
  };

  const InfoRow = ({ label, value }: { label: string; value: string | null | undefined }) => (
    <div className="grid grid-cols-3 gap-4 py-2 border-b last:border-b-0">
      <div className="text-sm font-medium text-muted-foreground">{label}</div>
      <div className="col-span-2 text-sm">{value || "N/A"}</div>
    </div>
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800 border-red-200">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-2xl">Application Details</DialogTitle>
                <DialogDescription>
                  Reference: {application.reference_number}
                </DialogDescription>
              </div>
              {getStatusBadge(application.status)}
            </div>
          </DialogHeader>

          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="personal">Personal</TabsTrigger>
              <TabsTrigger value="account">Account</TabsTrigger>
              <TabsTrigger value="identity">Identity</TabsTrigger>
              <TabsTrigger value="financial">Financial</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="consents">Consents</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Personal Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <InfoRow label="Title" value={application.title} />
                  <InfoRow label="First Name" value={application.first_name} />
                  <InfoRow label="Middle Name" value={application.middle_name} />
                  <InfoRow label="Last Name" value={application.last_name} />
                  <InfoRow label="Date of Birth" value={application.date_of_birth} />
                  <InfoRow label="Email" value={application.email} />
                  <InfoRow label="Phone" value={application.phone_number} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Address</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <InfoRow label="Street Address" value={application.street_address} />
                  <InfoRow label="Apartment/Unit" value={application.apartment} />
                  <InfoRow label="City" value={application.city} />
                  <InfoRow label="State/Province" value={application.state} />
                  <InfoRow label="Postal Code" value={application.postal_code} />
                  <InfoRow label="Country" value={application.country} />
                </CardContent>
              </Card>

              {application.joint_applicant_data && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Joint Applicant
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <InfoRow label="Name" value={`${application.joint_applicant_data.firstName} ${application.joint_applicant_data.lastName}`} />
                    <InfoRow label="Date of Birth" value={application.joint_applicant_data.dateOfBirth} />
                    <InfoRow label="Email" value={application.joint_applicant_data.email} />
                    <InfoRow label="Phone" value={application.joint_applicant_data.phone} />
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="account" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Account Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <InfoRow label="Account Ownership" value={application.account_ownership} />
                  <InfoRow label="Account Type" value={application.account_type} />
                  <InfoRow label="Account Name" value={application.account_name} />
                  {application.account_ownership === 'corporate' && (
                    <>
                      <InfoRow label="Company Name" value={application.company_name} />
                      <InfoRow label="Registration Number" value={application.business_registration_number} />
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="identity" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Identity Verification
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <InfoRow label="ID Type" value={application.id_type} />
                  <InfoRow label="ID Number" value={application.id_number} />
                  <InfoRow label="Full Name on ID" value={application.id_full_name} />
                  
                  {/* ID Document Preview */}
                  <div className="py-3 border-b">
                    <div className="text-sm font-medium text-muted-foreground mb-3">ID Document</div>
                    {application.id_document_url ? (
                      <div className="space-y-3">
                        {/* Image Preview */}
                        <div className="relative w-full max-w-sm bg-muted rounded-lg overflow-hidden border">
                          <img
                            src={application.id_document_url}
                            alt="ID Document"
                            className="w-full h-40 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => window.open(application.id_document_url, '_blank')}
                            onError={(e) => {
                              // If image fails to load, show placeholder
                              (e.target as HTMLImageElement).style.display = 'none';
                              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                          <div className="hidden w-full h-40 flex items-center justify-center text-muted-foreground text-sm">
                            Preview not available
                          </div>
                          <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                            Click to view
                          </div>
                        </div>
                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(application.id_document_url, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Full Size
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = application.id_document_url;
                              link.download = `id-document-${application.reference_number}`;
                              link.target = '_blank';
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">Not uploaded</span>
                    )}
                  </div>

                  <InfoRow label="Proof of Address Type" value={application.proof_of_address_type} />
                  <InfoRow label="Proof of Address Date" value={application.proof_of_address_date} />
                  
                  {/* Proof of Address Preview */}
                  <div className="py-3">
                    <div className="text-sm font-medium text-muted-foreground mb-3">Proof of Address</div>
                    {application.proof_of_address_url ? (
                      <div className="space-y-3">
                        {/* Image Preview */}
                        <div className="relative w-full max-w-sm bg-muted rounded-lg overflow-hidden border">
                          <img
                            src={application.proof_of_address_url}
                            alt="Proof of Address"
                            className="w-full h-40 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                            onClick={() => window.open(application.proof_of_address_url, '_blank')}
                            onError={(e) => {
                              // If image fails to load, show placeholder
                              (e.target as HTMLImageElement).style.display = 'none';
                              (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                          <div className="hidden w-full h-40 flex items-center justify-center text-muted-foreground text-sm">
                            Preview not available
                          </div>
                          <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                            Click to view
                          </div>
                        </div>
                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(application.proof_of_address_url, '_blank')}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Full Size
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = application.proof_of_address_url;
                              link.download = `proof-of-address-${application.reference_number}`;
                              link.target = '_blank';
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">Not uploaded</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="financial" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    Financial & Tax Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <InfoRow label="Employment Status" value={application.employment_status} />
                  <InfoRow label="Source of Funds" value={application.source_of_funds} />
                  <InfoRow label="Tax Country" value={application.tax_country} />
                  <InfoRow label="Tax ID Number" value={application.tax_identification_number} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Security & Next of Kin
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <InfoRow label="Desired Username" value={application.desired_username} />
                  <div className="pt-4 border-t">
                    <h4 className="font-semibold mb-2">Next of Kin</h4>
                    <InfoRow label="Full Name" value={application.next_of_kin_name} />
                    <InfoRow label="Relationship" value={application.next_of_kin_relationship} />
                    <InfoRow label="Email" value={application.next_of_kin_email} />
                    <InfoRow label="Phone" value={application.next_of_kin_phone} />
                    <InfoRow label="Address" value={application.next_of_kin_address} />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="consents" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Terms & Consents
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm font-medium">Terms Accepted</span>
                    {application.terms_accepted ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm font-medium">Electronic Consent</span>
                    {application.electronic_consent ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                  <div className="flex items-center justify-between py-2 border-b">
                    <span className="text-sm font-medium">Accuracy Confirmed</span>
                    {application.accuracy_confirmed ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm font-medium">Marketing Consent</span>
                    {application.marketing_consent ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Admin Actions */}
          {application.status === 'pending' && (
            <Card>
              <CardHeader>
                <CardTitle>Admin Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="admin-notes">Admin Notes (Optional)</Label>
                  <Textarea
                    id="admin-notes"
                    placeholder="Add internal notes about this application..."
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    className="mt-2"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="default"
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => setShowApproveDialog(true)}
                    disabled={processing}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve Application
                  </Button>
                  <Button
                    variant="destructive"
                    className="flex-1"
                    onClick={() => setShowRejectDialog(true)}
                    disabled={processing}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject Application
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {application.status !== 'pending' && (
            <Card>
              <CardHeader>
                <CardTitle>Review Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <InfoRow label="Reviewed At" value={application.reviewed_at ? new Date(application.reviewed_at).toLocaleString() : 'N/A'} />
                {application.rejection_reason && (
                  <InfoRow label="Rejection Reason" value={application.rejection_reason} />
                )}
                {application.admin_notes && (
                  <InfoRow label="Admin Notes" value={application.admin_notes} />
                )}
              </CardContent>
            </Card>
          )}
        </DialogContent>
      </Dialog>

      {/* Approve Confirmation Dialog */}
      <AlertDialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve Application?</AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the application as approved. The applicant will be notified and can proceed to create their account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleApprove}
              disabled={processing}
              className="bg-green-600 hover:bg-green-700"
            >
              {processing ? "Processing..." : "Approve"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Confirmation Dialog */}
      <AlertDialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Application?</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for rejection. The applicant will be notified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="rejection-reason">Rejection Reason *</Label>
            <Textarea
              id="rejection-reason"
              placeholder="Explain why the application is being rejected..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="mt-2"
              required
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              disabled={processing || !rejectionReason.trim()}
              className="bg-red-600 hover:bg-red-700"
            >
              {processing ? "Processing..." : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
