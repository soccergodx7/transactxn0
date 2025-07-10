import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { User, Contact, Users, Save, X } from "lucide-react";

interface UserData {
  id: string;
  email: string;
  full_name: string;
  middle_name?: string;
  role: string;
  phone?: string;
  date_of_birth?: string;
  street_address?: string;
  apt_suite?: string;
  city?: string;
  state_region?: string;
  zip_code?: string;
  country?: string;
  account_locked?: boolean;
}

interface NextOfKinData {
  id?: string;
  full_name: string;
  relationship?: string;
  phone_number?: string;
  email?: string;
}

interface UserEditModalProps {
  user: UserData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUserUpdated: () => void;
}

export const UserEditModal = ({ user, open, onOpenChange, onUserUpdated }: UserEditModalProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<UserData>({
    id: "",
    email: "",
    full_name: "",
    middle_name: "",
    role: "user",
    phone: "",
    date_of_birth: "",
    street_address: "",
    apt_suite: "",
    city: "",
    state_region: "",
    zip_code: "",
    country: "",
    account_locked: false,
  });

  const [nextOfKinData, setNextOfKinData] = useState<NextOfKinData>({
    full_name: "",
    relationship: "",
    phone_number: "",
    email: "",
  });

  useEffect(() => {
    if (user && open) {
      setFormData({
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        middle_name: user.middle_name || "",
        role: user.role,
        phone: user.phone || "",
        date_of_birth: user.date_of_birth || "",
        street_address: user.street_address || "",
        apt_suite: user.apt_suite || "",
        city: user.city || "",
        state_region: user.state_region || "",
        zip_code: user.zip_code || "",
        country: user.country || "",
        account_locked: user.account_locked || false,
      });
      
      // Fetch next of kin data
      fetchNextOfKin(user.id);
    }
  }, [user, open]);

  const fetchNextOfKin = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('next_of_kin')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setNextOfKinData({
          id: data.id,
          full_name: data.full_name || "",
          relationship: data.relationship || "",
          phone_number: data.phone_number || "",
          email: data.email || "",
        });
      } else {
        // Reset to empty if no next of kin exists
        setNextOfKinData({
          full_name: "",
          relationship: "",
          phone_number: "",
          email: "",
        });
      }
    } catch (error) {
      console.error('Error fetching next of kin:', error);
    }
  };

  const handlePersonalInfoUpdate = (field: keyof UserData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNextOfKinUpdate = (field: keyof NextOfKinData, value: string) => {
    setNextOfKinData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          middle_name: formData.middle_name || null,
          role: formData.role,
          phone: formData.phone || null,
          date_of_birth: formData.date_of_birth || null,
          street_address: formData.street_address || null,
          apt_suite: formData.apt_suite || null,
          city: formData.city || null,
          state_region: formData.state_region || null,
          zip_code: formData.zip_code || null,
          country: formData.country || null,
          account_locked: formData.account_locked,
        })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // Handle next of kin update/insert
      if (nextOfKinData.full_name.trim()) {
        if (nextOfKinData.id) {
          // Update existing next of kin
          const { error: nokUpdateError } = await supabase
            .from('next_of_kin')
            .update({
              full_name: nextOfKinData.full_name,
              relationship: nextOfKinData.relationship || null,
              phone_number: nextOfKinData.phone_number || null,
              email: nextOfKinData.email || null,
            })
            .eq('id', nextOfKinData.id);

          if (nokUpdateError) throw nokUpdateError;
        } else {
          // Insert new next of kin
          const { error: nokInsertError } = await supabase
            .from('next_of_kin')
            .insert({
              user_id: user.id,
              full_name: nextOfKinData.full_name,
              relationship: nextOfKinData.relationship || null,
              phone_number: nextOfKinData.phone_number || null,
              email: nextOfKinData.email || null,
            });

          if (nokInsertError) throw nokInsertError;
        }
      } else if (nextOfKinData.id) {
        // Delete next of kin if name is empty but record exists
        const { error: nokDeleteError } = await supabase
          .from('next_of_kin')
          .delete()
          .eq('id', nextOfKinData.id);

        if (nokDeleteError) throw nokDeleteError;
      }

      toast({
        title: "User Updated",
        description: "User information has been updated successfully.",
      });

      onUserUpdated();
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating user:', error);
      toast({
        title: "Error",
        description: "Failed to update user information. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Edit User - {user?.full_name}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs defaultValue="personal" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="personal">Personal Information</TabsTrigger>
              <TabsTrigger value="contact">Contact Information</TabsTrigger>
              <TabsTrigger value="nextofkin">Next of Kin</TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto space-y-4 mt-4">
              <TabsContent value="personal" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Personal Details
                    </CardTitle>
                    <CardDescription>
                      Basic personal information and account settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="full_name">Full Name *</Label>
                        <Input
                          id="full_name"
                          value={formData.full_name}
                          onChange={(e) => handlePersonalInfoUpdate('full_name', e.target.value)}
                          placeholder="John Doe"
                        />
                      </div>
                      <div>
                        <Label htmlFor="middle_name">Middle Name</Label>
                        <Input
                          id="middle_name"
                          value={formData.middle_name}
                          onChange={(e) => handlePersonalInfoUpdate('middle_name', e.target.value)}
                          placeholder="Middle Name"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="email">Email Address *</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          disabled
                          className="bg-muted"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Email cannot be changed from this interface
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="date_of_birth">Date of Birth</Label>
                        <Input
                          id="date_of_birth"
                          type="date"
                          value={formData.date_of_birth}
                          onChange={(e) => handlePersonalInfoUpdate('date_of_birth', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="role">Role</Label>
                        <Select 
                          value={formData.role} 
                          onValueChange={(value) => handlePersonalInfoUpdate('role', value)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="account_status">Account Status</Label>
                        <Select 
                          value={formData.account_locked ? "locked" : "active"} 
                          onValueChange={(value) => handlePersonalInfoUpdate('account_locked', value === "locked")}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="locked">Locked</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="contact" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Contact className="h-4 w-4" />
                      Contact Information
                    </CardTitle>
                    <CardDescription>
                      Phone number and address details
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={formData.phone}
                        onChange={(e) => handlePersonalInfoUpdate('phone', e.target.value)}
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="street_address">Street Address</Label>
                        <Input
                          id="street_address"
                          value={formData.street_address}
                          onChange={(e) => handlePersonalInfoUpdate('street_address', e.target.value)}
                          placeholder="123 Main Street"
                        />
                      </div>
                      <div>
                        <Label htmlFor="apt_suite">Apt/Suite</Label>
                        <Input
                          id="apt_suite"
                          value={formData.apt_suite}
                          onChange={(e) => handlePersonalInfoUpdate('apt_suite', e.target.value)}
                          placeholder="Apt 4B"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          value={formData.city}
                          onChange={(e) => handlePersonalInfoUpdate('city', e.target.value)}
                          placeholder="New York"
                        />
                      </div>
                      <div>
                        <Label htmlFor="state_region">State/Region</Label>
                        <Input
                          id="state_region"
                          value={formData.state_region}
                          onChange={(e) => handlePersonalInfoUpdate('state_region', e.target.value)}
                          placeholder="NY"
                        />
                      </div>
                      <div>
                        <Label htmlFor="zip_code">ZIP Code</Label>
                        <Input
                          id="zip_code"
                          value={formData.zip_code}
                          onChange={(e) => handlePersonalInfoUpdate('zip_code', e.target.value)}
                          placeholder="10001"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        value={formData.country}
                        onChange={(e) => handlePersonalInfoUpdate('country', e.target.value)}
                        placeholder="United States"
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="nextofkin" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Next of Kin
                    </CardTitle>
                    <CardDescription>
                      Emergency contact information
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="nok_full_name">Full Name</Label>
                        <Input
                          id="nok_full_name"
                          value={nextOfKinData.full_name}
                          onChange={(e) => handleNextOfKinUpdate('full_name', e.target.value)}
                          placeholder="Emergency contact name"
                        />
                      </div>
                      <div>
                        <Label htmlFor="nok_relationship">Relationship</Label>
                        <Select 
                          value={nextOfKinData.relationship || ""} 
                          onValueChange={(value) => handleNextOfKinUpdate('relationship', value)}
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
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="nok_phone">Phone Number</Label>
                        <Input
                          id="nok_phone"
                          value={nextOfKinData.phone_number}
                          onChange={(e) => handleNextOfKinUpdate('phone_number', e.target.value)}
                          placeholder="+1 (555) 123-4567"
                        />
                      </div>
                      <div>
                        <Label htmlFor="nok_email">Email Address</Label>
                        <Input
                          id="nok_email"
                          type="email"
                          value={nextOfKinData.email}
                          onChange={(e) => handleNextOfKinUpdate('email', e.target.value)}
                          placeholder="contact@example.com"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            <Save className="h-4 w-4 mr-2" />
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};