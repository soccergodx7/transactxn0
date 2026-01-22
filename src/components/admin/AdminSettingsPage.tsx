import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Settings, User, Lock, UserPlus, Mail, Key, Camera, Upload, Trash2 } from "lucide-react";

export const AdminSettingsPage = () => {
  const { toast } = useToast();
  const { user, profile, uploadAvatar } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  
  // Change Email/Password states
  const [showChangeEmailDialog, setShowChangeEmailDialog] = useState(false);
  const [showChangePasswordDialog, setShowChangePasswordDialog] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Multi-admin password reset states
  const [adminUsers, setAdminUsers] = useState<{id: string, full_name: string, email: string}[]>([]);
  const [selectedAdminId, setSelectedAdminId] = useState<string>('');
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  
  // Add Admin states
  const [showAddAdminDialog, setShowAddAdminDialog] = useState(false);
  const [adminForm, setAdminForm] = useState({
    email: "",
    fullName: "",
    password: "",
    confirmPassword: ""
  });

  // Fetch all admin users on component mount
  useEffect(() => {
    fetchAdminUsers();
  }, []);

  const fetchAdminUsers = async () => {
    setLoadingAdmins(true);
    try {
      // First get all admin user IDs from user_roles
      const { data: adminRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'admin');
      
      if (rolesError) throw rolesError;
      
      if (adminRoles && adminRoles.length > 0) {
        const adminIds = adminRoles.map(r => r.user_id);
        
        // Fetch profiles for these admins
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', adminIds);
        
        if (profilesError) throw profilesError;
        setAdminUsers(profiles || []);
      }
    } catch (error) {
      console.error('Error fetching admin users:', error);
    } finally {
      setLoadingAdmins(false);
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: newEmail
      });

      if (error) throw error;

      // Also update the profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ email: newEmail })
        .eq('id', user?.id);

      if (profileError) throw profileError;

      toast({
        title: "Email Update Initiated",
        description: "Please check your new email address for confirmation.",
      });

      setShowChangeEmailDialog(false);
      setNewEmail("");
    } catch (error) {
      console.error('Error updating email:', error);
      toast({
        title: "Error",
        description: "Failed to update email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters long.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      if (adminUsers.length > 1) {
        // Multi-admin scenario: Use admin-reset-password edge function
        if (!selectedAdminId) {
          toast({
            title: "Error",
            description: "Please select an administrator.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.functions.invoke('admin-reset-password', {
          body: {
            user_id: selectedAdminId,
            new_password: newPassword
          }
        });

        if (error) throw error;
        if (!data?.success) throw new Error(data?.error || 'Failed to reset password');

        const selectedAdmin = adminUsers.find(a => a.id === selectedAdminId);
        toast({
          title: "Password Reset",
          description: `Password for ${selectedAdmin?.full_name || 'administrator'} has been reset successfully.`,
        });
      } else {
        // Single admin - use standard password update
        const { error } = await supabase.auth.updateUser({
          password: newPassword
        });

        if (error) throw error;

        toast({
          title: "Password Updated",
          description: "Your password has been updated successfully.",
        });
      }

      setShowChangePasswordDialog(false);
      setNewPassword("");
      setConfirmPassword("");
      setSelectedAdminId("");
    } catch (error) {
      console.error('Error updating password:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async () => {
    if (adminForm.password !== adminForm.confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match.",
        variant: "destructive",
      });
      return;
    }

    if (!adminForm.email || !adminForm.fullName || !adminForm.password) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Call the edge function to create admin user
      const { data, error } = await supabase.functions.invoke('admin-create-user', {
        body: {
          email: adminForm.email,
          password: adminForm.password,
          full_name: adminForm.fullName,
          role: 'admin'
        }
      });

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || 'Failed to create admin');
      }

      toast({
        title: "Admin Created",
        description: `Admin user ${adminForm.fullName} created successfully.`,
      });

      setShowAddAdminDialog(false);
      setAdminForm({
        email: "",
        fullName: "",
        password: "",
        confirmPassword: ""
      });
    } catch (error) {
      console.error('Error creating admin:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create admin user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a JPG, PNG, or GIF image.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 2MB.",
        variant: "destructive",
      });
      return;
    }

    setUploadingPhoto(true);
    try {
      const { error } = await uploadAvatar(file);
      
      if (error) {
        throw error;
      }

      toast({
        title: "Profile photo updated",
        description: "Your profile photo has been updated successfully.",
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Upload failed",
        description: "Failed to update profile photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeleteAvatar = async () => {
    setUploadingPhoto(true);
    try {
      // Update profile to remove avatar_url
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user?.id);

      if (error) throw error;

      toast({
        title: "Profile photo removed",
        description: "Your profile photo has been removed successfully.",
      });
    } catch (error) {
      console.error('Error removing avatar:', error);
      toast({
        title: "Error",
        description: "Failed to remove profile photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Administrator Settings
          </CardTitle>
          <CardDescription>
            Manage administrative account settings and create new admin users
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="account" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="account">My Account</TabsTrigger>
              <TabsTrigger value="admins">Admin Management</TabsTrigger>
            </TabsList>
            
            <TabsContent value="account" className="space-y-4">
              {/* Profile Photo Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Camera className="h-4 w-4" />
                    Profile Photo
                  </CardTitle>
                  <CardDescription>
                    Upload a profile picture for your administrator account
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={profile?.avatar_url || ""} alt="Profile" />
                      <AvatarFallback className="text-lg">
                        {profile?.full_name?.split(' ').map(n => n[0]).join('') || 'AD'}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Input
                          type="file"
                          accept="image/jpeg,image/png,image/gif"
                          onChange={handleAvatarUpload}
                          disabled={uploadingPhoto}
                          className="hidden"
                          id="avatar-upload"
                        />
                        <Label htmlFor="avatar-upload" className="cursor-pointer">
                          <Button
                            variant="outline"
                            disabled={uploadingPhoto}
                            className="w-full"
                            asChild
                          >
                            <div>
                              {uploadingPhoto ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                  Uploading...
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <Upload className="h-4 w-4" />
                                  Upload Photo
                                </div>
                              )}
                            </div>
                          </Button>
                        </Label>
                      </div>
                      {profile?.avatar_url && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={handleDeleteAvatar}
                          disabled={uploadingPhoto}
                          className="flex-shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      JPG, PNG or GIF. Max size 2MB.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Mail className="h-4 w-4" />
                      Email Settings
                    </CardTitle>
                    <CardDescription>
                      Current email: {profile?.email}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Dialog open={showChangeEmailDialog} onOpenChange={setShowChangeEmailDialog}>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="w-full">
                          Change Email
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Change Email Address</DialogTitle>
                          <DialogDescription>
                            Enter your new email address. You'll need to confirm it.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="newEmail">New Email Address</Label>
                            <Input
                              id="newEmail"
                              type="email"
                              value={newEmail}
                              onChange={(e) => setNewEmail(e.target.value)}
                              placeholder="Enter new email address"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button 
                            variant="outline" 
                            onClick={() => setShowChangeEmailDialog(false)}
                          >
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleChangeEmail}
                            disabled={loading || !newEmail.trim()}
                          >
                            {loading ? "Updating..." : "Update Email"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Key className="h-4 w-4" />
                      Password Settings
                    </CardTitle>
                    <CardDescription>
                      {adminUsers.length > 1 
                        ? "Reset password for an administrator account" 
                        : "Change your account password"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Dialog open={showChangePasswordDialog} onOpenChange={(open) => {
                      setShowChangePasswordDialog(open);
                      if (!open) {
                        setSelectedAdminId('');
                        setNewPassword('');
                        setConfirmPassword('');
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="w-full">
                          {adminUsers.length > 1 ? "Reset Admin Password" : "Change Password"}
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>
                            {adminUsers.length > 1 ? "Reset Administrator Password" : "Change Password"}
                          </DialogTitle>
                          <DialogDescription>
                            {adminUsers.length > 1 
                              ? "Select an administrator and enter a new password." 
                              : "Enter your new password. Make sure it's secure."}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          {/* Admin Selection - only show if multiple admins */}
                          {adminUsers.length > 1 && (
                            <div>
                              <Label htmlFor="selectAdmin">Select Administrator</Label>
                              <Select value={selectedAdminId} onValueChange={setSelectedAdminId}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Choose administrator" />
                                </SelectTrigger>
                                <SelectContent>
                                  {adminUsers.map((admin) => (
                                    <SelectItem key={admin.id} value={admin.id}>
                                      {admin.full_name} ({admin.email})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                          <div>
                            <Label htmlFor="newPassword">New Password</Label>
                            <Input
                              id="newPassword"
                              type="password"
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Enter new password"
                            />
                          </div>
                          <div>
                            <Label htmlFor="confirmPassword">Confirm New Password</Label>
                            <Input
                              id="confirmPassword"
                              type="password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Confirm new password"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button 
                            variant="outline" 
                            onClick={() => setShowChangePasswordDialog(false)}
                          >
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleChangePassword}
                            disabled={loading || !newPassword || !confirmPassword || (adminUsers.length > 1 && !selectedAdminId)}
                          >
                            {loading ? "Updating..." : (adminUsers.length > 1 ? "Reset Password" : "Update Password")}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="admins" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    Add New Administrator
                  </CardTitle>
                  <CardDescription>
                    Create a new administrator account with full system access
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Dialog open={showAddAdminDialog} onOpenChange={setShowAddAdminDialog}>
                    <DialogTrigger asChild>
                      <Button className="w-full">
                        <UserPlus className="h-4 w-4 mr-2" />
                        Add New Admin
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Administrator</DialogTitle>
                        <DialogDescription>
                          Fill in the details for the new administrator account.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="adminEmail">Email Address</Label>
                          <Input
                            id="adminEmail"
                            type="email"
                            value={adminForm.email}
                            onChange={(e) => setAdminForm(prev => ({ ...prev, email: e.target.value }))}
                            placeholder="admin@example.com"
                          />
                        </div>
                        <div>
                          <Label htmlFor="adminFullName">Full Name</Label>
                          <Input
                            id="adminFullName"
                            value={adminForm.fullName}
                            onChange={(e) => setAdminForm(prev => ({ ...prev, fullName: e.target.value }))}
                            placeholder="John Doe"
                          />
                        </div>
                        <div>
                          <Label htmlFor="adminPassword">Password</Label>
                          <Input
                            id="adminPassword"
                            type="password"
                            value={adminForm.password}
                            onChange={(e) => setAdminForm(prev => ({ ...prev, password: e.target.value }))}
                            placeholder="Enter password"
                          />
                        </div>
                        <div>
                          <Label htmlFor="adminConfirmPassword">Confirm Password</Label>
                          <Input
                            id="adminConfirmPassword"
                            type="password"
                            value={adminForm.confirmPassword}
                            onChange={(e) => setAdminForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                            placeholder="Confirm password"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => setShowAddAdminDialog(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleAddAdmin}
                          disabled={loading || !adminForm.email || !adminForm.fullName || !adminForm.password}
                        >
                          {loading ? "Creating..." : "Create Admin"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};