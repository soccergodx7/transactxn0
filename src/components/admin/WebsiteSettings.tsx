import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useWebsiteSettings } from '@/hooks/useWebsiteSettings';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Upload, X, Eye } from 'lucide-react';

export const WebsiteSettings = () => {
  const { settings, updateSettings, isLoading } = useWebsiteSettings();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    bankName: '',
    bankAddress: '',
    bankPhone: '',
    contactEmail: '',
    emailAlertsEnabled: true,
    showNavigationMenu: true,
    websiteVisibility: true,
    showKycPage: true,
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [footerLogoFile, setFooterLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [footerLogoPreview, setFooterLogoPreview] = useState<string | null>(null);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const [faviconRemoved, setFaviconRemoved] = useState(false);
  const [footerLogoRemoved, setFooterLogoRemoved] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const footerLogoInputRef = useRef<HTMLInputElement>(null);

  // Initialize form data when settings load
  useEffect(() => {
    if (settings) {
      setFormData({
        bankName: settings.bankName,
        bankAddress: settings.bankAddress,
        bankPhone: settings.bankPhone,
        contactEmail: settings.contactEmail,
        emailAlertsEnabled: settings.emailAlertsEnabled,
        showNavigationMenu: settings.showNavigationMenu,
        websiteVisibility: settings.websiteVisibility,
        showKycPage: settings.showKycPage,
      });
      
      // Only set preview URLs if not explicitly removed by user and no new file selected
      if (settings.logoUrl && !logoRemoved && !logoFile) {
        setLogoPreview(settings.logoUrl);
      }
      if (settings.faviconUrl && !faviconRemoved && !faviconFile) {
        setFaviconPreview(settings.faviconUrl);
      }
      if (settings.footerLogoUrl && !footerLogoRemoved && !footerLogoFile) {
        setFooterLogoPreview(settings.footerLogoUrl);
      }
    }
  }, [settings, logoRemoved, faviconRemoved, footerLogoRemoved, logoFile, faviconFile, footerLogoFile]);

  const handleInputChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = (type: 'logo' | 'favicon' | 'footerLogo', file: File) => {
    if (type === 'logo') {
      setLogoFile(file);
      setLogoRemoved(false);
      const reader = new FileReader();
      reader.onload = (e) => setLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else if (type === 'favicon') {
      setFaviconFile(file);
      setFaviconRemoved(false);
      const reader = new FileReader();
      reader.onload = (e) => setFaviconPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    } else if (type === 'footerLogo') {
      setFooterLogoFile(file);
      setFooterLogoRemoved(false);
      const reader = new FileReader();
      reader.onload = (e) => setFooterLogoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadFile = async (file: File, bucket: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    
    console.log('Uploading file:', fileName, 'to bucket:', bucket);
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error('Storage upload error:', error);
      throw new Error(`Upload failed: ${error.message}`);
    }

    console.log('Upload successful:', data);

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    console.log('Public URL generated:', urlData.publicUrl);
    return urlData.publicUrl;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let logoUrl = settings?.logoUrl;
      let faviconUrl = settings?.faviconUrl;
      let footerLogoUrl = settings?.footerLogoUrl;

      // Handle logo: upload new file, remove if flagged, or keep existing
      if (logoFile) {
        logoUrl = await uploadFile(logoFile, 'website-assets');
      } else if (logoRemoved) {
        logoUrl = null;
      }

      // Handle favicon: upload new file, remove if flagged, or keep existing
      if (faviconFile) {
        faviconUrl = await uploadFile(faviconFile, 'website-assets');
      } else if (faviconRemoved) {
        faviconUrl = null;
      }

      // Handle footer logo: upload new file, remove if flagged, or keep existing
      if (footerLogoFile) {
        footerLogoUrl = await uploadFile(footerLogoFile, 'website-assets');
      } else if (footerLogoRemoved) {
        footerLogoUrl = null;
      }

      await updateSettings({
        bankName: formData.bankName,
        bankAddress: formData.bankAddress,
        bankPhone: formData.bankPhone,
        contactEmail: formData.contactEmail,
        logoUrl,
        faviconUrl,
        footerLogoUrl,
        emailAlertsEnabled: formData.emailAlertsEnabled,
        showNavigationMenu: formData.showNavigationMenu,
        websiteVisibility: formData.websiteVisibility,
        showKycPage: formData.showKycPage,
      });

      // Update document title
      document.title = `${formData.bankName} - Banking Portal`;

      toast({
        title: 'Settings Updated',
        description: 'Website settings have been updated successfully.',
      });

      // Clear file inputs and removal flags
      setLogoFile(null);
      setFaviconFile(null);
      setFooterLogoFile(null);
      setLogoRemoved(false);
      setFaviconRemoved(false);
      setFooterLogoRemoved(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
      if (faviconInputRef.current) faviconInputRef.current.value = '';
      if (footerLogoInputRef.current) footerLogoInputRef.current.value = '';

    } catch (error) {
      console.error('Error saving settings:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast({
        title: 'Error',
        description: `Failed to update website settings: ${errorMessage}`,
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const removeFile = (type: 'logo' | 'favicon' | 'footerLogo') => {
    if (type === 'logo') {
      setLogoFile(null);
      setLogoPreview(null);
      setLogoRemoved(true);
      if (logoInputRef.current) logoInputRef.current.value = '';
    } else if (type === 'favicon') {
      setFaviconFile(null);
      setFaviconPreview(null);
      setFaviconRemoved(true);
      if (faviconInputRef.current) faviconInputRef.current.value = '';
    } else if (type === 'footerLogo') {
      setFooterLogoFile(null);
      setFooterLogoPreview(null);
      setFooterLogoRemoved(true);
      if (footerLogoInputRef.current) footerLogoInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Website Settings</CardTitle>
          <CardDescription>
            Customize your bank's branding and contact information across the entire website.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Bank Name */}
          <div className="space-y-2">
            <Label htmlFor="bankName">Bank Name</Label>
            <Input
              id="bankName"
              value={formData.bankName}
              onChange={(e) => handleInputChange('bankName', e.target.value)}
              placeholder="Enter bank name"
            />
          </div>

          {/* Bank Address */}
          <div className="space-y-2">
            <Label htmlFor="bankAddress">Bank Address</Label>
            <Textarea
              id="bankAddress"
              value={formData.bankAddress}
              onChange={(e) => handleInputChange('bankAddress', e.target.value)}
              placeholder="Enter bank address"
              rows={3}
            />
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <Label htmlFor="bankPhone">Phone Number</Label>
            <Input
              id="bankPhone"
              value={formData.bankPhone}
              onChange={(e) => handleInputChange('bankPhone', e.target.value)}
              placeholder="Enter phone number"
            />
          </div>

          {/* Contact Email */}
          <div className="space-y-2">
            <Label htmlFor="contactEmail">Contact Email</Label>
            <Input
              id="contactEmail"
              type="email"
              value={formData.contactEmail}
              onChange={(e) => handleInputChange('contactEmail', e.target.value)}
              placeholder="Enter contact email"
            />
          </div>

          {/* Logo Upload (Header) */}
          <div className="space-y-2">
            <Label>Bank Logo (Header)</Label>
            <p className="text-sm text-muted-foreground">
              This logo will be displayed in the header navigation bar.
            </p>
            <div className="flex items-center space-x-4">
              <Input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect('logo', file);
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Logo
              </Button>
              {logoPreview && (
                <div className="flex items-center space-x-2">
                  <img
                    src={logoPreview}
                    alt="Logo preview"
                    className="h-10 w-10 object-contain border rounded"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile('logo')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>

            {/* Footer Logo Upload */}
            <div className="space-y-2">
              <Label>Footer Logo</Label>
              <p className="text-sm text-muted-foreground">
                This logo will be displayed in the footer section of the website (separate from the header logo).
              </p>
              <div className="flex items-center space-x-4">
                <Input
                  ref={footerLogoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect('footerLogo', file);
                  }}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => footerLogoInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Footer Logo
                </Button>
                {footerLogoPreview && (
                  <div className="flex items-center space-x-2">
                    <img
                      src={footerLogoPreview}
                      alt="Footer logo preview"
                      className="h-10 w-10 object-contain border rounded"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile('footerLogo')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Favicon Upload */}
            <div className="space-y-2">
              <Label>Favicon</Label>
            <div className="flex items-center space-x-4">
              <Input
                ref={faviconInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect('favicon', file);
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => faviconInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Favicon
              </Button>
              {faviconPreview && (
                <div className="flex items-center space-x-2">
                  <img
                    src={faviconPreview}
                    alt="Favicon preview"
                    className="h-6 w-6 object-contain border rounded"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile('favicon')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Recommended size: 32x32px or 16x16px. Supports PNG, JPG, or ICO formats.
            </p>
          </div>

          {/* Email Alerts Toggle */}
          <div className="space-y-2">
            <Label htmlFor="emailAlerts">Email Alerts</Label>
            <div className="flex items-center space-x-3">
              <Switch
                id="emailAlerts"
                checked={formData.emailAlertsEnabled}
                onCheckedChange={(checked) => handleInputChange('emailAlertsEnabled', checked)}
              />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {formData.emailAlertsEnabled ? 'Enabled' : 'Disabled'}
                </p>
                <p className="text-xs text-muted-foreground">
                  When enabled, users will receive email notifications for account transactions 
                  including credits, debits, transfers, loan disbursements, and deposit approvals.
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Menu Visibility Toggle */}
          <div className="space-y-2">
            <Label htmlFor="showNavigationMenu">Navigation Menu Visibility</Label>
            <div className="flex items-center space-x-3">
              <Switch
                id="showNavigationMenu"
                checked={formData.showNavigationMenu}
                onCheckedChange={(checked) => handleInputChange('showNavigationMenu', checked)}
              />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {formData.showNavigationMenu ? 'Visible' : 'Hidden'}
                </p>
              <p className="text-xs text-muted-foreground">
                Control the visibility of main navigation menu items (Home, About, Services, Contact) 
                in the header and Quick Links section in the footer on all website pages, including 
                login pages. The footer section itself will always remain visible on login pages.
              </p>
              </div>
            </div>
          </div>

          {/* Website Visibility Toggle */}
          <div className="space-y-2">
            <Label htmlFor="websiteVisibility">Website Visibility</Label>
            <div className="flex items-center space-x-3">
              <Switch
                id="websiteVisibility"
                checked={formData.websiteVisibility}
                onCheckedChange={(checked) => handleInputChange('websiteVisibility', checked)}
              />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {formData.websiteVisibility ? 'Public' : 'Restricted'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Control access to all public website pages (Home, About, Services, Contact). 
                  When disabled, users will be redirected to the login page. Login pages, account 
                  application page, and all authenticated pages remain accessible regardless of this setting.
                </p>
              </div>
            </div>
          </div>

          {/* KYC Page Visibility Toggle */}
          <div className="space-y-2">
            <Label htmlFor="showKycPage">KYC Page Visibility</Label>
            <div className="flex items-center space-x-3">
              <Switch
                id="showKycPage"
                checked={formData.showKycPage}
                onCheckedChange={(checked) => handleInputChange('showKycPage', checked)}
              />
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {formData.showKycPage ? 'Visible' : 'Hidden'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Control the visibility of the KYC (Know Your Customer) page in the user console navigation menu. 
                  When disabled, users will not see the KYC option in their dashboard.
                </p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end space-x-4">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="min-w-[120px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};