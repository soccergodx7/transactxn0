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
import { User, Contact, Users, Save, X, DollarSign, AlertCircle, Shield } from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface UserData {
  id: string;
  email: string;
  full_name: string;
  middle_name?: string;
  role: string;
  phone?: string;
  date_of_birth?: string;
  address?: string;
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
    address: "",
    account_locked: false,
  });

  const [nextOfKinData, setNextOfKinData] = useState<NextOfKinData>({
    full_name: "",
    relationship: "",
    phone_number: "",
    email: "",
  });
  const [loanApplicationsAllowed, setLoanApplicationsAllowed] = useState(true);
  
  // Transfer codes state
  const [transferCodesData, setTransferCodesData] = useState({
    code1Enabled: false,
    code1Name: "",
    code1Value: "",
    code2Enabled: false,
    code2Name: "",
    code2Value: "",
    code3Enabled: false,
    code3Name: "",
    code3Value: "",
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
        address: user.address || "",
        account_locked: user.account_locked || false,
      });
      
      // Fetch loan applications allowed status
      fetchUserProfile(user.id);
      
      // Fetch next of kin data
      fetchNextOfKin(user.id);
    }
  }, [user, open]);

  const fetchUserProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          loan_applications_allowed,
          transfer_code_1_enabled,
          transfer_code_1_name,
          transfer_code_1_value,
          transfer_code_2_enabled,
          transfer_code_2_name,
          transfer_code_2_value,
          transfer_code_3_enabled,
          transfer_code_3_name,
          transfer_code_3_value
        `)
        .eq('id', userId)
        .single();

      if (error) throw error;
      
      setLoanApplicationsAllowed(data.loan_applications_allowed ?? true);
      
      // Set transfer codes data
      setTransferCodesData({
        code1Enabled: data.transfer_code_1_enabled ?? false,
        code1Name: data.transfer_code_1_name ?? "",
        code1Value: data.transfer_code_1_value ?? "",
        code2Enabled: data.transfer_code_2_enabled ?? false,
        code2Name: data.transfer_code_2_name ?? "",
        code2Value: data.transfer_code_2_value ?? "",
        code3Enabled: data.transfer_code_3_enabled ?? false,
        code3Name: data.transfer_code_3_name ?? "",
        code3Value: data.transfer_code_3_value ?? "",
      });
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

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

  const handleTransferCodeUpdate = (field: keyof typeof transferCodesData, value: string | boolean) => {
    setTransferCodesData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Update profile including transfer codes
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          email: formData.email,
          full_name: formData.full_name,
          middle_name: formData.middle_name || null,
          role: formData.role,
          phone: formData.phone || null,
          date_of_birth: formData.date_of_birth || null,
          address: formData.address || null,
          account_locked: formData.account_locked,
          loan_applications_allowed: loanApplicationsAllowed,
          transfer_code_1_enabled: transferCodesData.code1Enabled,
          transfer_code_1_name: transferCodesData.code1Enabled ? transferCodesData.code1Name : null,
          transfer_code_1_value: transferCodesData.code1Enabled ? transferCodesData.code1Value : null,
          transfer_code_2_enabled: transferCodesData.code2Enabled,
          transfer_code_2_name: transferCodesData.code2Enabled ? transferCodesData.code2Name : null,
          transfer_code_2_value: transferCodesData.code2Enabled ? transferCodesData.code2Value : null,
          transfer_code_3_enabled: transferCodesData.code3Enabled,
          transfer_code_3_name: transferCodesData.code3Enabled ? transferCodesData.code3Name : null,
          transfer_code_3_value: transferCodesData.code3Enabled ? transferCodesData.code3Value : null,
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
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            User Profile Settings - {user?.full_name}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0">
          <Tabs defaultValue="personal" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-5 flex-shrink-0">
              <TabsTrigger value="personal">Personal Information</TabsTrigger>
              <TabsTrigger value="contact">Contact Information</TabsTrigger>
              <TabsTrigger value="nextofkin">Next of Kin</TabsTrigger>
              <TabsTrigger value="loansettings">Loan Settings</TabsTrigger>
              <TabsTrigger value="transfercodes">Transfer Codes</TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto space-y-4 mt-4 pr-2">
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
                    <div>
                      <Label htmlFor="full_name">Full Name *</Label>
                      <Input
                        id="full_name"
                        value={formData.full_name}
                        onChange={(e) => handlePersonalInfoUpdate('full_name', e.target.value)}
                        placeholder="John Doe"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="date_of_birth">Date of Birth</Label>
                        <Input
                          id="date_of_birth"
                          type="date"
                          value={formData.date_of_birth}
                          onChange={(e) => handlePersonalInfoUpdate('date_of_birth', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="email">Email Address *</Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) => handlePersonalInfoUpdate('email', e.target.value)}
                          placeholder="user@example.com"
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
                      <Label htmlFor="phone">Phone Number (International Format)</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handlePersonalInfoUpdate('phone', e.target.value)}
                        placeholder="+1 (555) 123-4567"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Please include country code (e.g., +1 for US, +44 for UK).
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="address">Billing Address</Label>
                      <Input
                        id="address"
                        value={formData.address}
                        onChange={(e) => handlePersonalInfoUpdate('address', e.target.value)}
                        placeholder="123 Main St, City, State 12345, Country"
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

              <TabsContent value="loansettings" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      Loan Settings
                    </CardTitle>
                    <CardDescription>
                      Configure loan application eligibility for this user
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="loan-applications-toggle">Allow Loan Applications</Label>
                        <p className="text-sm text-muted-foreground">
                          When enabled, this user can apply for loans. When disabled, they will see a message directing them to contact support.
                        </p>
                      </div>
                      <Switch 
                        id="loan-applications-toggle"
                        checked={loanApplicationsAllowed}
                        onCheckedChange={setLoanApplicationsAllowed}
                      />
                    </div>
                    
                    {!loanApplicationsAllowed && (
                      <Card className="bg-muted/50 border-muted">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                            <div className="space-y-1">
                              <p className="text-sm font-medium">Loan applications disabled</p>
                              <p className="text-sm text-muted-foreground">
                                This user will see: "You are not qualified for a loan at this time. Please contact loans@guybank.com for more details."
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </CardContent>
                </Card>

              </TabsContent>

              <TabsContent value="transfercodes" className="space-y-4 mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Transfer Codes
                    </CardTitle>
                    <CardDescription>
                      Configure transfer verification codes for international transfers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Code 1 */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="code1-toggle">Code 1</Label>
                          <p className="text-sm text-muted-foreground">
                            Enable first verification code for international transfers
                          </p>
                        </div>
                        <Switch 
                          id="code1-toggle"
                          checked={transferCodesData.code1Enabled}
                          onCheckedChange={(checked) => handleTransferCodeUpdate('code1Enabled', checked)}
                        />
                      </div>
                      
                      {transferCodesData.code1Enabled && (
                        <div className="grid grid-cols-2 gap-4 pl-4 border-l-2 border-primary/20">
                          <div>
                            <Label htmlFor="code1-name">Code Name (max 100 characters)</Label>
                            <Input
                              id="code1-name"
                              value={transferCodesData.code1Name}
                              onChange={(e) => handleTransferCodeUpdate('code1Name', e.target.value.slice(0, 100))}
                              placeholder="e.g., Transfer Security PIN"
                              maxLength={100}
                            />
                          </div>
                          <div>
                            <Label htmlFor="code1-value">Code Value (10 alphanumeric characters)</Label>
                            <Input
                              id="code1-value"
                              value={transferCodesData.code1Value}
                              onChange={(e) => handleTransferCodeUpdate('code1Value', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                              placeholder="ABC1234567"
                              maxLength={10}
                              className="font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Code 2 */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="code2-toggle">Code 2</Label>
                          <p className="text-sm text-muted-foreground">
                            Enable second verification code for international transfers
                          </p>
                        </div>
                        <Switch 
                          id="code2-toggle"
                          checked={transferCodesData.code2Enabled}
                          onCheckedChange={(checked) => handleTransferCodeUpdate('code2Enabled', checked)}
                        />
                      </div>
                      
                      {transferCodesData.code2Enabled && (
                        <div className="grid grid-cols-2 gap-4 pl-4 border-l-2 border-primary/20">
                          <div>
                            <Label htmlFor="code2-name">Code Name (max 100 characters)</Label>
                            <Input
                              id="code2-name"
                              value={transferCodesData.code2Name}
                              onChange={(e) => handleTransferCodeUpdate('code2Name', e.target.value.slice(0, 100))}
                              placeholder="e.g., Anti-Fraud Code"
                              maxLength={100}
                            />
                          </div>
                          <div>
                            <Label htmlFor="code2-value">Code Value (10 alphanumeric characters)</Label>
                            <Input
                              id="code2-value"
                              value={transferCodesData.code2Value}
                              onChange={(e) => handleTransferCodeUpdate('code2Value', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                              placeholder="XYZ9876543"
                              maxLength={10}
                              className="font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Code 3 */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="code3-toggle">Code 3</Label>
                          <p className="text-sm text-muted-foreground">
                            Enable third verification code for international transfers
                          </p>
                        </div>
                        <Switch 
                          id="code3-toggle"
                          checked={transferCodesData.code3Enabled}
                          onCheckedChange={(checked) => handleTransferCodeUpdate('code3Enabled', checked)}
                        />
                      </div>
                      
                      {transferCodesData.code3Enabled && (
                        <div className="grid grid-cols-2 gap-4 pl-4 border-l-2 border-primary/20">
                          <div>
                            <Label htmlFor="code3-name">Code Name (max 100 characters)</Label>
                            <Input
                              id="code3-name"
                              value={transferCodesData.code3Name}
                              onChange={(e) => handleTransferCodeUpdate('code3Name', e.target.value.slice(0, 100))}
                              placeholder="e.g., Authorization Code"
                              maxLength={100}
                            />
                          </div>
                          <div>
                            <Label htmlFor="code3-value">Code Value (10 alphanumeric characters)</Label>
                            <Input
                              id="code3-value"
                              value={transferCodesData.code3Value}
                              onChange={(e) => handleTransferCodeUpdate('code3Value', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                              placeholder="DEF1122334"
                              maxLength={10}
                              className="font-mono"
                            />
                          </div>
                        </div>
                      )}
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