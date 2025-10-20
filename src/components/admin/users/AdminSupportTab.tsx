
import { useState, useEffect } from "react";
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

interface TicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  message: string;
  is_admin: boolean;
  created_at: string;
}

export const AdminSupportTab = () => {
  const { toast } = useToast();
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketResponse, setTicketResponse] = useState("");
  const [ticketMessages, setTicketMessages] = useState<TicketMessage[]>([]);
  const [viewingTicket, setViewingTicket] = useState<SupportTicket | null>(null);

  const fetchSupport = async () => {
    try {
      setSupportLoading(true);
      
      const { data, error } = await supabase
        .from('support_tickets')
        .select(`
          *,
          profiles!user_id (
            full_name,
            email
          )
        `)
        .in('status', ['open', 'in_progress'])
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const tickets = (data || []).map((ticket: any) => ({
        id: ticket.id,
        user_name: ticket.profiles?.full_name || 'Unknown User',
        user_email: ticket.profiles?.email || 'No email',
        subject: ticket.subject,
        message: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        created_at: ticket.created_at,
        admin_response: ''
      }));
      
      setSupportTickets(tickets);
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

  useEffect(() => {
    fetchSupport();
  }, []);

  const fetchTicketMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase
        .from('support_ticket_messages' as any)
        .select('*')
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setTicketMessages((data || []) as any);
    } catch (error) {
      console.error('Error fetching ticket messages:', error);
      setTicketMessages([]);
    }
  };

  const handleTicketResponse = async (ticketId: string, response: string, newStatus: string = 'in_progress') => {
    try {
        const { error } = await supabase
          .from('support_ticket_messages' as any)
          .insert({
            ticket_id: ticketId,
            sender_id: (await supabase.auth.getUser()).data.user?.id,
            message: response,
            is_admin: true
          });

      if (error) throw error;

      // Update ticket status
      const { error: statusError } = await supabase
        .from('support_tickets')
        .update({
          status: newStatus as 'open' | 'in_progress' | 'resolved' | 'closed'
        })
        .eq('id', ticketId);

      if (statusError) throw statusError;

      toast({
        title: "Success",
        description: "Support ticket response sent successfully",
      });

      fetchSupport();
      if (viewingTicket?.id === ticketId) {
        await fetchTicketMessages(ticketId);
      }
      setSelectedTicket(null);
      setTicketResponse("");
  } catch (error) {
    console.error('Error updating support ticket:', error);
    toast({
      title: "Error",
      description: `Failed to update support ticket: ${error.message}`,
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
                        
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setViewingTicket(ticket);
                              fetchTicketMessages(ticket.id);
                            }}
                          >
                            <MessageSquare className="h-4 w-4 mr-1" />
                            View Messages
                          </Button>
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
                      </div>
                      
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm font-medium mb-2">Customer Message:</p>
                        <p className="text-sm">{ticket.message}</p>
                      </div>
                      
                      {/* Ticket Messages Thread */}
                      {viewingTicket?.id === ticket.id && (
                        <div className="mt-4 border-t pt-4">
                          <h4 className="font-medium mb-3">Message Thread</h4>
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {/* Original ticket message */}
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-xs font-medium text-blue-600">U</span>
                                </div>
                                <span className="text-sm font-medium">{ticket.user_name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(ticket.created_at).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm">{ticket.message}</p>
                            </div>
                            
                            {/* Conversation messages */}
                            {ticketMessages.map((message) => (
                              <div key={message.id} className={`p-3 rounded-lg border ${
                                message.is_admin 
                                  ? 'bg-green-50 border-green-200 ml-4' 
                                  : 'bg-blue-50 border-blue-200 mr-4'
                              }`}>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                    message.is_admin 
                                      ? 'bg-green-100' 
                                      : 'bg-blue-100'
                                  }`}>
                                    <span className={`text-xs font-medium ${
                                      message.is_admin 
                                        ? 'text-green-600' 
                                        : 'text-blue-600'
                                    }`}>
                                      {message.is_admin ? 'A' : 'U'}
                                    </span>
                                  </div>
                                  <span className="text-sm font-medium">
                                    {message.is_admin ? 'Support Team' : ticket.user_name}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(message.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm">{message.message}</p>
                              </div>
                            ))}
                          </div>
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
