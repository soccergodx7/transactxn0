import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Globe, Check, X, Eye, Clock, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { formatAmount } from "@/lib/utils";
interface ForeignRemittance {
  id: string;
  user_id: string;
  from_account_id: string;
  swift_code: string;
  iban?: string;
  correspondent_bank?: string;
  bank_name: string;
  bank_address: string;
  recipient_name: string;
  recipient_address: string;
  amount: number;
  reference_number: string;
  purpose_of_transfer: string;
  priority: string;
  status: string;
  created_at: string;
  approved_by?: string;
  approved_at?: string;
  admin_notes?: string;
  profiles?: {
    full_name: string;
    email: string;
  } | null;
}
export const AdminForeignRemittances = () => {
  const {
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const [remittances, setRemittances] = useState<ForeignRemittance[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRemittance, setSelectedRemittance] = useState<ForeignRemittance | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  useEffect(() => {
    fetchRemittances();
  }, []);
  const fetchRemittances = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('foreign_remittances').select(`
          *,
          profiles!fk_foreign_remittances_user (
            full_name,
            email
          )
        `).order('created_at', {
        ascending: false
      });
      if (error) throw error;
      setRemittances(data as any || []);
    } catch (error) {
      console.error('Error fetching foreign remittances:', error);
      toast({
        title: "Error",
        description: "Failed to fetch foreign remittances.",
        variant: "destructive"
      });
    }
  };
  const handleApproval = async (remittanceId: string, action: 'approved' | 'rejected', closeDialog = false, dialogSetter?: (open: boolean) => void) => {
    if (!adminNotes.trim() && action === 'rejected') {
      toast({
        title: "Error",
        description: "Admin notes are required for rejecting transfers.",
        variant: "destructive"
      });
      return;
    }
    setLoading(true);
    try {
      // Use the proper database function that handles refunds correctly
      const { data, error } = await supabase.rpc('approve_foreign_remittance', {
        remittance_id: remittanceId,
        approve: action === 'approved',
        notes: adminNotes.trim() || null
      });
      
      if (error) throw error;
      
      const result = data as { success: boolean; message?: string; error?: string };
      
      if (result.success) {
        toast({
          title: `Transfer ${action}`,
          description: result.message || `Foreign remittance has been ${action} successfully.`
        });
        setAdminNotes("");
        setSelectedRemittance(null);
        
        // Only close dialog if requested (from dialog buttons, not quick action buttons)
        if (closeDialog && dialogSetter) {
          dialogSetter(false);
        }
        
        fetchRemittances();
      } else {
        throw new Error(result.error || 'Unknown error occurred');
      }
    } catch (error: any) {
      console.error(`Error ${action} remittance:`, error);
      toast({
        title: "Error",
        description: `Failed to ${action} remittance: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'express':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      default:
        return <Clock className="w-4 h-4 text-green-600" />;
    }
  };
  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'Urgent';
      case 'express':
        return 'Express';
      default:
        return 'Normal';
    }
  };
  const filterRemittances = (status: string) => {
    if (status === 'all') return remittances;
    return remittances.filter(r => r.status === status);
  };
  const RemittanceCard = ({
    remittance
  }: {
    remittance: ForeignRemittance;
  }) => {
    const [detailsOpen, setDetailsOpen] = useState(false);
    
    return (
      <div className="border rounded-lg p-4 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4 text-primary" />
              <span className="font-semibold">{remittance.reference_number}</span>
              <Badge className={getStatusColor(remittance.status)}>
                {remittance.status}
              </Badge>
              <div className="flex items-center gap-1">
                {getPriorityIcon(remittance.priority)}
                <span className="text-sm">{getPriorityText(remittance.priority)}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Customer</p>
                <p className="font-medium">{remittance.profiles?.full_name}</p>
                <p className="text-sm text-muted-foreground">{remittance.profiles?.email}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Recipient</p>
                <p className="font-medium">{remittance.recipient_name}</p>
                <p className="text-sm text-muted-foreground">{remittance.bank_name}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="font-bold text-lg">${formatAmount(remittance.amount)}</p>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-sm">{new Date(remittance.created_at).toLocaleDateString()}</p>
              </div>
            </div>

            {remittance.admin_notes && (
              <div className="mt-2 p-2 bg-muted rounded">
                <p className="text-sm text-muted-foreground">Admin Notes:</p>
                <p className="text-sm">{remittance.admin_notes}</p>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setDetailsOpen(true)}
            >
              <Eye className="w-4 h-4 mr-1" />
              View Details
            </Button>

            {remittance.status === 'pending' && (
              <>
                <Button 
                  size="sm" 
                  onClick={() => {
                    setSelectedRemittance(remittance);
                    setAdminNotes("");
                    handleApproval(remittance.id, 'approved');
                  }}
                  disabled={loading}
                >
                  <Check className="w-4 h-4" />
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  onClick={() => {
                    setSelectedRemittance(remittance);
                    setAdminNotes("");
                    handleApproval(remittance.id, 'rejected');
                  }}
                  disabled={loading}
                >
                  <X className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Details Dialog */}
        <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Foreign Remittance Details</DialogTitle>
              <DialogDescription>
                Reference: {remittance.reference_number}
              </DialogDescription>
            </DialogHeader>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Customer Information</h4>
                  <p><strong>Name:</strong> {remittance.profiles?.full_name}</p>
                  <p><strong>Email:</strong> {remittance.profiles?.email}</p>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-2">Transfer Details</h4>
                  <p><strong>Amount:</strong> ${formatAmount(remittance.amount)}</p>
                  <p><strong>Priority:</strong> {getPriorityText(remittance.priority)}</p>
                  <p><strong>Purpose:</strong> {remittance.purpose_of_transfer}</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Recipient Information</h4>
                  <p><strong>Name:</strong> {remittance.recipient_name}</p>
                  <p><strong>Address:</strong> {remittance.recipient_address}</p>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-2">Banking Details</h4>
                  <p><strong>Recipient Bank Name:</strong> {remittance.bank_name}</p>
                  <p><strong>Recipient Bank Address:</strong> {remittance.bank_address}</p>
                  <p><strong>SWIFT:</strong> {remittance.swift_code}</p>
                  {remittance.iban && <p><strong>IBAN:</strong> {remittance.iban}</p>}
                  {remittance.correspondent_bank && <p><strong>Correspondent Bank:</strong> {remittance.correspondent_bank}</p>}
                </div>
              </div>
            </div>

            {remittance.status === 'pending' && (
              <div className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="dialogAdminNotes">Admin Notes</Label>
                  <Textarea 
                    id="dialogAdminNotes" 
                    placeholder="Add notes for approval/rejection..." 
                    value={adminNotes} 
                    onChange={(e) => setAdminNotes(e.target.value)} 
                  />
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    onClick={() => {
                      handleApproval(remittance.id, 'approved', true, setDetailsOpen);
                    }} 
                    disabled={loading} 
                    className="flex-1"
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Approve Transfer
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => {
                      handleApproval(remittance.id, 'rejected', true, setDetailsOpen);
                    }} 
                    disabled={loading} 
                    className="flex-1"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Reject Transfer
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    );
  };
  return <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-primary">International Transfer Management</h2>
        <p className="text-muted-foreground">Review and manage international transfer requests</p>
      </div>

      <Tabs defaultValue="pending" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="pending">
            Pending ({filterRemittances('pending').length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({filterRemittances('approved').length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({filterRemittances('rejected').length})
          </TabsTrigger>
          <TabsTrigger value="all">
            All ({remittances.length})
          </TabsTrigger>
        </TabsList>

        {(['pending', 'approved', 'rejected', 'all'] as const).map(status => <TabsContent key={status} value={status}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)} Remittances
                </CardTitle>
                <CardDescription>
                  {status === 'pending' && 'Transfers awaiting admin approval'}
                  {status === 'approved' && 'Approved transfers ready for processing'}
                  {status === 'rejected' && 'Rejected transfer requests'}
                  {status === 'all' && 'Complete list of all foreign remittance requests'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filterRemittances(status).length === 0 ? <div className="text-center py-8 text-muted-foreground">
                      No {status === 'all' ? '' : status} foreign remittances found
                    </div> : filterRemittances(status).map(remittance => <RemittanceCard key={remittance.id} remittance={remittance} />)}
                </div>
              </CardContent>
            </Card>
          </TabsContent>)}
      </Tabs>
    </div>;
};