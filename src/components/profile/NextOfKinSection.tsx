import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { UserPlus, Edit, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

interface NextOfKin {
  id: string;
  full_name: string;
  phone_number: string;
  email: string;
  relationship: string;
}

export const NextOfKinSection = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [nextOfKin, setNextOfKin] = useState<NextOfKin[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingKin, setEditingKin] = useState<NextOfKin | null>(null);
  const [formData, setFormData] = useState({
    full_name: "",
    phone_number: "",
    email: "",
    relationship: ""
  });

  useEffect(() => {
    if (user) {
      fetchNextOfKin();
    }
  }, [user]);

  const fetchNextOfKin = async () => {
    try {
      const { data, error } = await supabase
        .from('next_of_kin')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNextOfKin(data || []);
    } catch (error) {
      console.error('Error fetching next of kin:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.full_name || !formData.relationship) {
      toast({
        title: "Error",
        description: "Full name and relationship are required.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingKin) {
        // Update existing
        const { error } = await supabase
          .from('next_of_kin')
          .update({
            full_name: formData.full_name,
            phone_number: formData.phone_number,
            email: formData.email,
            relationship: formData.relationship
          })
          .eq('id', editingKin.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Next of kin updated successfully.",
        });
      } else {
        // Create new
        const { error } = await supabase
          .from('next_of_kin')
          .insert({
            user_id: user?.id,
            full_name: formData.full_name,
            phone_number: formData.phone_number,
            email: formData.email,
            relationship: formData.relationship
          });

        if (error) throw error;

        toast({
          title: "Success",
          description: "Next of kin added successfully.",
        });
      }

      resetForm();
      setDialogOpen(false);
      fetchNextOfKin();
    } catch (error) {
      console.error('Error saving next of kin:', error);
      toast({
        title: "Error",
        description: "Unable to save next of kin details.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (kin: NextOfKin) => {
    setEditingKin(kin);
    setFormData({
      full_name: kin.full_name,
      phone_number: kin.phone_number || "",
      email: kin.email || "",
      relationship: kin.relationship
    });
    setDialogOpen(true);
  };

  const handleDelete = async (kinId: string) => {
    if (!confirm("Are you sure you want to delete this next of kin record?")) {
      return;
    }

    try {
      const { error } = await supabase
        .from('next_of_kin')
        .delete()
        .eq('id', kinId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Next of kin deleted successfully.",
      });

      fetchNextOfKin();
    } catch (error) {
      console.error('Error deleting next of kin:', error);
      toast({
        title: "Error",
        description: "Unable to delete next of kin record.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: "",
      phone_number: "",
      email: "",
      relationship: ""
    });
    setEditingKin(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Next-Of-Kin Details</CardTitle>
            <CardDescription>Manage your emergency contact information</CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <UserPlus className="h-4 w-4 mr-2" />
                Add Next of Kin
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingKin ? 'Edit' : 'Add'} Next of Kin</DialogTitle>
                <DialogDescription>
                  {editingKin ? 'Update' : 'Add'} emergency contact information.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="relationship">Relationship *</Label>
                  <Select 
                    value={formData.relationship} 
                    onValueChange={(value) => setFormData({...formData, relationship: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select relationship" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="spouse">Spouse</SelectItem>
                      <SelectItem value="parent">Parent</SelectItem>
                      <SelectItem value="child">Child</SelectItem>
                      <SelectItem value="sibling">Sibling</SelectItem>
                      <SelectItem value="friend">Friend</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    value={formData.phone_number}
                    onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    placeholder="Enter email address"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingKin ? 'Update' : 'Add'} Next of Kin
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {nextOfKin.length === 0 ? (
          <div className="text-center py-8">
            <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No next of kin contacts added yet.</p>
            <p className="text-sm text-muted-foreground mt-2">Add emergency contact information for your account.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {nextOfKin.map((kin) => (
              <div key={kin.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <h4 className="font-medium">{kin.full_name}</h4>
                  <p className="text-sm text-muted-foreground capitalize">{kin.relationship}</p>
                  {kin.phone_number && (
                    <p className="text-sm text-muted-foreground">{kin.phone_number}</p>
                  )}
                  {kin.email && (
                    <p className="text-sm text-muted-foreground">{kin.email}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleEdit(kin)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleDelete(kin.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};