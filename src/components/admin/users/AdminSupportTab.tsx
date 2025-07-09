
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface SupportTicket {
  id: string;
  user_name: string;
  user_email: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  created_at: string;
  admin_response?: string;
}

export const AdminSupportTab = () => {
  const { toast } = useToast();
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketResponse, setTicketResponse] = useState("");

  const fetchSupport = async () => {
    try {
      setSupportLoading(true);
      
      const { data, error } = await supabase
        .from('support_tickets')
        .select(`
          id,
          subject,
          message,
          status,
          priority,
          created_at,
          admin_response,
          profiles!inner(full_name, email)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const processedTickets = (data || []).map(t => ({
        ...t,
        user_name: t.profiles?.full_name || 'Unknown',
        user_email: t.profiles?.email || 'Unknown'
      }));
      
      setSupportTickets(processedTickets);
    } catch (error) {
      console.error('Error fetching support tickets:', error);
      toast({
        title: "Error",
        description: "Failed to load support tickets.",
        variant: "destructive",
      });
    } finally {
      setSupportLoading(false);
    }
  };

  const handleTicketResponse = async (ticketId: string, response: string, newStatus: string = 'in_progress') => {
    try {
      const { error } = await supabase
        .from('support_tickets')
        .update({
          admin_response: response,
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', ticketId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Support ticket response sent successfully",
      });

      fetchSupport();
      setSelectedTicket(null);
      setTicketResponse("");
    } catch (error) {
      console.error('Error updating support ticket:', error);
      toast({
        title: "Error",
        description: "Failed to update support ticket",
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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-blue-100 text-blue-800';
      case 'low': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Support Ticket Management
        </CardTitle>
        <CardDescription>
          Manage customer support requests and responses
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button 
            onClick={fetchSupport}
            disabled={supportLoading}
          >
            {supportLoading ? "Loading..." : "Load Support Tickets"}
          </Button>
          
          {supportLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {supportTickets.map((ticket) => (
                <Card key={ticket.id}>
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                            <Badge className={getStatusColor(ticket.status)}>
                              {ticket.status}
                            </Badge>
                            <Badge className={getPriorityColor(ticket.priority)}>
                              {ticket.priority}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {ticket.user_name} - {ticket.user_email}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Created {new Date(ticket.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        
                        {ticket.status !== 'closed' && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                onClick={() => setSelectedTicket(ticket)}
                              >
                                <MessageSquare className="h-4 w-4 mr-1" />
                                Respond
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl">
                              <DialogHeader>
                                <DialogTitle>Respond to Support Ticket</DialogTitle>
                                <DialogDescription>
                                  Ticket from {selectedTicket?.user_name}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="p-4 bg-muted rounded-lg">
                                  <p className="text-sm font-medium mb-2">Original Message:</p>
                                  <p className="text-sm">{selectedTicket?.message}</p>
                                </div>
                                <div>
                                  <Label htmlFor="ticketResponse">Your Response</Label>
                                  <Textarea
                                    id="ticketResponse"
                                    value={ticketResponse}
                                    onChange={(e) => setTicketResponse(e.target.value)}
                                    placeholder="Enter your response..."
                                    rows={4}
                                  />
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    onClick={() => selectedTicket && handleTicketResponse(selectedTicket.id, ticketResponse, 'resolved')}
                                    className="flex-1"
                                  >
                                    Send & Close Ticket
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() => selectedTicket && handleTicketResponse(selectedTicket.id, ticketResponse, 'in_progress')}
                                    className="flex-1"
                                  >
                                    Send & Keep Open
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                      
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm font-medium mb-2">Customer Message:</p>
                        <p className="text-sm">{ticket.message}</p>
                      </div>
                      
                      {ticket.admin_response && (
                        <div className="p-4 bg-primary/5 rounded-lg border-l-4 border-primary">
                          <p className="text-sm font-medium mb-2">Admin Response:</p>
                          <p className="text-sm">{ticket.admin_response}</p>
                        </div>
                      )}
                    </div>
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
