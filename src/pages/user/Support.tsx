import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MessageCircle, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Phone,
  Mail,
  MessageSquare,
  HelpCircle,
  Send
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
  admin_response?: string;
}

interface TicketMessage {
  id: string;
  message: string;
  is_admin_message: boolean;
  created_at: string;
  profiles?: { full_name: string };
}

export const Support = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [newTicket, setNewTicket] = useState({
    subject: "",
    message: "",
    priority: "medium" as const
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketMessages, setTicketMessages] = useState<TicketMessage[]>([]);
  const [newReply, setNewReply] = useState("");

  // Fetch tickets on component mount
  useEffect(() => {
    if (user) {
      fetchTickets();
    }
  }, [user]);

  // Set up real-time subscription for ticket updates and messages
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('support_updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'support_tickets',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          setTickets(prev => prev.map(ticket => 
            ticket.id === payload.new.id ? payload.new as SupportTicket : ticket
          ));
          
          if (payload.old.admin_response === null && payload.new.admin_response) {
            toast({
              title: "Support Ticket Response",
              description: `Your ticket "${payload.new.subject}" has received a response from our support team.`,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'support_ticket_messages'
        },
        async (payload) => {
          // Check if this message is for a ticket the user has selected
          if (selectedTicket && payload.new.ticket_id === selectedTicket.id) {
            fetchTicketMessages(selectedTicket.id);
          }
          
          // Show notification for admin messages to current user's tickets only
          if (payload.new.is_admin_message && payload.new.sender_id !== user.id) {
            // Check if this message is for one of the current user's tickets
            const userTicket = tickets.find(ticket => ticket.id === payload.new.ticket_id);
            if (userTicket) {
              toast({
                title: "New Support Message",
                description: `You have received a new response for your ticket: "${userTicket.subject}"`,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, toast, selectedTicket]);

  const fetchTickets = async () => {
    try {
      const { data, error } = await supabase
        .from('support_tickets')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTickets((data || []) as any);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      toast({
        title: "Error",
        description: "Failed to load support tickets.",
        variant: "destructive",
      });
    } finally {
      setLoadingTickets(false);
    }
  };

  const fetchTicketMessages = async (ticketId: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('support_ticket_messages')
        .select(`
          *,
          profiles:sender_id (full_name)
        `)
        .eq('ticket_id', ticketId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setTicketMessages((data || []) as any);
    } catch (error) {
      console.error('Error fetching ticket messages:', error);
      setTicketMessages([]);
    }
  };

  const handleReplyToTicket = async () => {
    if (!selectedTicket || !newReply.trim()) return;

    try {
      const { error } = await supabase
        .from('support_ticket_messages')
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: user?.id,
          message: newReply,
          is_admin_message: false
        });

      if (error) throw error;

      setNewReply("");
      await fetchTicketMessages(selectedTicket.id);
      
      toast({
        title: "Success",
        description: "Reply sent successfully.",
      });
    } catch (error) {
      console.error('Error sending reply:', error);
      toast({
        title: "Error",
        description: "Failed to send reply.",
        variant: "destructive",
      });
    }
  };

  const filteredTickets = tickets.filter(ticket =>
    ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ticket.message.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <Clock className="h-4 w-4 text-blue-600" />;
      case 'in_progress': return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'resolved': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'closed': return <CheckCircle className="h-4 w-4 text-gray-600" />;
      default: return <AlertCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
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

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newTicket.subject.trim() || !newTicket.message.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in both subject and message fields.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await (supabase as any)
        .from('support_tickets')
        .insert({
          user_id: user?.id,
          subject: newTicket.subject,
          description: newTicket.message,
          priority: newTicket.priority,
          status: 'open'
        })
        .select()
        .single();

      if (error) throw error;

      setTickets(prev => [data as any, ...prev]);
      setNewTicket({ subject: "", message: "", priority: "medium" });

      toast({
        title: "Ticket Created",
        description: "Your support ticket has been submitted successfully. We'll get back to you soon!",
      });
    } catch (error) {
      console.error('Error creating ticket:', error);
      toast({
        title: "Error",
        description: "Failed to create support ticket. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const faqItems = [
    {
      question: "How do I reset my password?",
      answer: "You can reset your password by clicking 'Forgot Password' on the login page and following the instructions sent to your email."
    },
    {
      question: "What are the daily transfer limits?",
      answer: "Daily transfer limits vary by account type. Standard accounts have a $5,000 daily limit, while premium accounts have a $25,000 limit."
    },
    {
      question: "How long do transfers take?",
      answer: "Internal transfers are instant. External transfers typically take 1-3 business days depending on the receiving bank."
    },
    {
      question: "Is mobile banking secure?",
      answer: "Yes, we use bank-grade encryption and multi-factor authentication to ensure your account security."
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-primary">Support Center</h1>
        <p className="text-muted-foreground">Get help with your banking needs</p>
      </div>

      <Tabs defaultValue="tickets" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="tickets">Support Tickets</TabsTrigger>
          <TabsTrigger value="new-ticket">New Ticket</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="contact">Contact</TabsTrigger>
        </TabsList>

        <TabsContent value="tickets" className="space-y-6">
          {/* Search */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                My Support Tickets
              </CardTitle>
              <CardDescription>
                View and track your support requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tickets..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {loadingTickets ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-muted-foreground">Loading tickets...</p>
                </div>
              ) : filteredTickets.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageCircle className="h-8 w-8 mx-auto mb-2" />
                  <p>No support tickets found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{ticket.subject}</h3>
                            <Badge className={getPriorityColor(ticket.priority)}>
                              {ticket.priority}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {ticket.message}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>Ticket #{ticket.id.slice(0, 8)}</span>
                            <span>Created: {new Date(ticket.created_at).toLocaleDateString()}</span>
                            <span>Updated: {new Date(ticket.updated_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                         <div className="flex items-center gap-2">
                          {getStatusIcon(ticket.status)}
                          <Badge className={getStatusColor(ticket.status)}>
                            {ticket.status.replace('_', ' ')}
                          </Badge>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => {
                              setSelectedTicket(ticket);
                              fetchTicketMessages(ticket.id);
                            }}
                          >
                            <MessageSquare className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </div>
                      </div>
                      
                      {/* Ticket Messages Thread */}
                      {selectedTicket?.id === ticket.id && (
                        <div className="mt-4 border-t pt-4">
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {/* Original ticket message */}
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-xs font-medium text-blue-600">U</span>
                                </div>
                                <span className="text-sm font-medium">You</span>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(ticket.created_at).toLocaleString()}
                                </span>
                              </div>
                              <p className="text-sm">{ticket.message}</p>
                            </div>
                            
                            {/* Conversation messages */}
                            {ticketMessages.map((message) => (
                              <div key={message.id} className={`p-3 rounded-lg border ${
                                message.is_admin_message 
                                  ? 'bg-green-50 border-green-200 ml-4' 
                                  : 'bg-blue-50 border-blue-200 mr-4'
                              }`}>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                    message.is_admin_message 
                                      ? 'bg-green-100' 
                                      : 'bg-blue-100'
                                  }`}>
                                    <span className={`text-xs font-medium ${
                                      message.is_admin_message 
                                        ? 'text-green-600' 
                                        : 'text-blue-600'
                                    }`}>
                                      {message.is_admin_message ? 'S' : 'U'}
                                    </span>
                                  </div>
                                  <span className="text-sm font-medium">
                                    {message.is_admin_message ? 'Support Team' : 'You'}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {new Date(message.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-sm">{message.message}</p>
                              </div>
                            ))}
                          </div>
                          
                          {/* Reply form - only show if ticket is not closed or resolved */}
                          {ticket.status !== 'closed' && ticket.status !== 'resolved' ? (
                            <div className="mt-4 p-4 bg-muted/30 rounded-lg">
                              <Label htmlFor="reply">Reply to Support Team</Label>
                              <div className="flex gap-2 mt-2">
                                <Textarea
                                  id="reply"
                                  placeholder="Type your reply..."
                                  value={newReply}
                                  onChange={(e) => setNewReply(e.target.value)}
                                  className="flex-1"
                                  rows={3}
                                />
                                <Button 
                                  onClick={handleReplyToTicket}
                                  disabled={!newReply.trim()}
                                  className="self-end"
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                              <p className="text-sm text-red-700 font-medium">
                                This ticket has been {ticket.status === 'resolved' ? 'resolved' : 'closed'} by our support team.
                              </p>
                              <p className="text-sm text-red-600 mt-1">
                                To discuss a new issue, please create a new support ticket.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="new-ticket" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create Support Ticket
              </CardTitle>
              <CardDescription>
                Submit a new support request
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitTicket} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    placeholder="Brief description of your issue"
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket({...newTicket, subject: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select 
                    value={newTicket.priority} 
                    onValueChange={(value: any) => setNewTicket({...newTicket, priority: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message *</Label>
                  <Textarea
                    id="message"
                    placeholder="Please describe your issue in detail..."
                    rows={6}
                    value={newTicket.message}
                    onChange={(e) => setNewTicket({...newTicket, message: e.target.value})}
                  />
                </div>

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Creating Ticket...
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Submit Ticket
                    </div>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="faq" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                Frequently Asked Questions
              </CardTitle>
              <CardDescription>
                Find answers to common questions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {faqItems.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <h3 className="font-medium mb-2">{item.question}</h3>
                    <p className="text-sm text-muted-foreground">{item.answer}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contact" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Phone className="h-5 w-5" />
                  Phone Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-2xl font-bold text-primary">1-800-STARBANK</p>
                  <p className="text-sm text-muted-foreground">
                    Available 24/7 for urgent matters
                  </p>
                  <p className="text-sm text-muted-foreground">
                    General support: Mon-Fri 8AM-8PM
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Mail className="h-5 w-5" />
                  Email Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="font-medium">support@starbank.com</p>
                  <p className="text-sm text-muted-foreground">
                    Response within 24 hours
                  </p>
                  <p className="text-sm text-muted-foreground">
                    For non-urgent inquiries
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MessageSquare className="h-5 w-5" />
                  Live Chat
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Chat with our support team
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Available Mon-Fri 8AM-6PM
                  </p>
                  <Button variant="outline" className="w-full mt-2">
                    Start Chat
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
