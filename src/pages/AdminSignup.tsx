import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Vault, AlertCircle, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const AdminSignup = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
    confirmPassword: ""
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    // Redirect if already logged in
    if (user) {
      navigate("/admin-dashboard");
    }
  }, [user, navigate]);

  const validateForm = () => {
    const newErrors: string[] = [];

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.push("Email is required");
    } else if (!emailRegex.test(formData.email)) {
      newErrors.push("Please enter a valid email address");
    }

    // Password validation
    if (!formData.password) {
      newErrors.push("Password is required");
    } else if (formData.password.length < 8) {
      newErrors.push("Password must be at least 8 characters");
    }

    // Full name validation
    if (!formData.fullName) {
      newErrors.push("Full name is required");
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.push("Please confirm your password");
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.push("Passwords do not match");
    }

    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setSuccessMessage("");
    
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    try {
      // Sign up the user
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/admin-dashboard`,
          data: {
            full_name: formData.fullName
          }
        }
      });

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          setErrors(["An account with this email already exists."]);
        } else {
          setErrors([signUpError.message]);
        }
        return;
      }

      // Update the user's role to admin in user_roles table
      if (data.user) {
        const { error: updateError } = await (supabase as any)
          .from('user_roles')
          .update({ role: 'admin' })
          .eq('user_id', data.user.id);

        if (updateError) {
          console.error('Error updating user role:', updateError);
        }
      }

      setSuccessMessage("Admin account created successfully! Please check your email to verify your account.");
      setFormData({
        email: "",
        password: "",
        fullName: "",
        confirmPassword: ""
      });
    } catch (error) {
      console.error('Admin signup error:', error);
      setErrors(["An unexpected error occurred. Please try again."]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="container mx-auto px-4 max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center">
              <Vault className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-primary mb-4">Admin Signup</h1>
          <p className="text-xl text-muted-foreground">
            Create an administrator account for StarBank
          </p>
        </div>

        <Card className="shadow-banking">
          <CardHeader className="text-center">
            <CardTitle className="text-primary text-2xl">
              Create Admin Account
            </CardTitle>
            <CardDescription>
              This is a temporary signup form for administrators
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Success Message */}
            {successMessage && (
              <Alert className="mb-4 border-green-200 bg-green-50">
                <AlertCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-700">
                  {successMessage}
                </AlertDescription>
              </Alert>
            )}

            {/* Error Messages */}
            {errors.length > 0 && (
              <Alert className="mb-4 border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  <ul className="list-disc pl-4 space-y-1">
                    {errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input 
                  id="fullName" 
                  type="text" 
                  value={formData.fullName} 
                  onChange={e => handleInputChange("fullName", e.target.value)} 
                  placeholder="Administrator Name" 
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" 
                  autoComplete="name" 
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={formData.email} 
                  onChange={e => handleInputChange("email", e.target.value)} 
                  placeholder="admin@starbank.com" 
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" 
                  autoComplete="email" 
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input 
                  id="password" 
                  type="password" 
                  value={formData.password} 
                  onChange={e => handleInputChange("password", e.target.value)} 
                  placeholder="Create a secure password" 
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" 
                  autoComplete="new-password" 
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  value={formData.confirmPassword} 
                  onChange={e => handleInputChange("confirmPassword", e.target.value)} 
                  placeholder="Confirm your password" 
                  className="transition-all duration-200 focus:ring-2 focus:ring-primary/20" 
                  autoComplete="new-password" 
                />
              </div>
              
              <Button type="submit" variant="banking" className="w-full hover-lift" disabled={isLoading}>
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating Account...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <UserPlus className="h-4 w-4" />
                    <span>Create Admin Account</span>
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminSignup;