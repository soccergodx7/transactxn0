
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shield, CheckCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface KYCDocument {
  id: string;
  user_name: string;
  user_email: string;
  document_type: string;
  verification_status: string;
  uploaded_at: string;
  admin_notes?: string;
}

export const AdminKYCTab = () => {
  const { toast } = useToast();
  const [kycDocuments, setKycDocuments] = useState<KYCDocument[]>([]);
  const [kycLoading, setKycLoading] = useState(false);

  const fetchKYC = async () => {
    try {
      setKycLoading(true);
      
      const { data, error } = await supabase
        .from('kyc_documents')
        .select(`
          id,
          document_type,
          verification_status,
          uploaded_at,
          admin_notes,
          profiles!inner(full_name, email)
        `)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;

      const processedKyc = (data || []).map(k => ({
        ...k,
        user_name: k.profiles?.full_name || 'Unknown',
        user_email: k.profiles?.email || 'Unknown'
      }));
      
      setKycDocuments(processedKyc);
    } catch (error) {
      console.error('Error fetching KYC documents:', error);
      toast({
        title: "Error",
        description: "Failed to load KYC documents.",
        variant: "destructive",
      });
    } finally {
      setKycLoading(false);
    }
  };

  const handleKycApproval = async (documentId: string, status: 'approved' | 'rejected', notes: string = '') => {
    try {
      const { error } = await supabase
        .from('kyc_documents')
        .update({
          verification_status: status,
          admin_notes: notes,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', documentId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `KYC document ${status} successfully`,
      });

      fetchKYC();
    } catch (error) {
      console.error('Error updating KYC document:', error);
      toast({
        title: "Error",
        description: "Failed to update KYC document",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
      case 'open':
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'frozen':
      case 'rejected':
      case 'failed':
      case 'closed':
        return 'bg-red-100 text-red-800';
      case 'suspended':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          KYC Document Management
        </CardTitle>
        <CardDescription>
          Review and manage Know Your Customer documents
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button 
            onClick={fetchKYC}
            disabled={kycLoading}
          >
            {kycLoading ? "Loading..." : "Load KYC Documents"}
          </Button>
          
          {kycLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {kycDocuments.map((kyc) => (
                <Card key={kyc.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-2">
                        <h3 className="font-semibold text-lg">{kyc.user_name}</h3>
                        <p className="text-sm text-muted-foreground">{kyc.user_email}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="capitalize">
                            {kyc.document_type?.replace('_', ' ')}
                          </Badge>
                          <Badge className={getStatusColor(kyc.verification_status)}>
                            {kyc.verification_status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Uploaded {new Date(kyc.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                      
                      {kyc.verification_status === 'pending' && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleKycApproval(kyc.id, 'approved')}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleKycApproval(kyc.id, 'rejected')}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                    
                    {kyc.admin_notes && (
                      <div className="mt-4 p-3 bg-muted rounded-lg">
                        <p className="text-sm font-medium text-muted-foreground mb-1">Admin Notes:</p>
                        <p className="text-sm">{kyc.admin_notes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
