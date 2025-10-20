import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface WebsiteSettings {
  bankName: string;
  bankAddress: string;
  bankPhone: string;
  contactEmail: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  footerLogoUrl: string | null;
  emailAlertsEnabled: boolean;
  showNavigationMenu: boolean;
  websiteVisibility: boolean;
  showKycPage: boolean;
}

interface WebsiteSettingsContextType {
  settings: WebsiteSettings | null;
  isLoading: boolean;
  updateSettings: (newSettings: Partial<WebsiteSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const WebsiteSettingsContext = createContext<WebsiteSettingsContextType | undefined>(undefined);

export const WebsiteSettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase.rpc('get_website_settings');
      
      if (error) throw error;
      
      if (data && data.length > 0) {
        const settingsData = data[0];
        setSettings({
          bankName: settingsData.bank_name || 'Your Bank',
          bankAddress: settingsData.bank_address || '123 Main Street, Cityville, ST 12345',
          bankPhone: settingsData.bank_phone || '(555) 123-4567',
          contactEmail: settingsData.support_email || 'info@yourbank.com',
          logoUrl: settingsData.logo_url,
          faviconUrl: settingsData.favicon_url,
          footerLogoUrl: settingsData.footer_logo_url,
          emailAlertsEnabled: settingsData.email_alerts_enabled ?? true,
          showNavigationMenu: settingsData.show_navigation_menu ?? true,
          websiteVisibility: settingsData.website_visibility ?? true,
          showKycPage: settingsData.show_kyc_page ?? true,
        });
      } else {
        // Default settings if no data found
        setSettings({
          bankName: 'Your Bank',
          bankAddress: '123 Main Street, Cityville, ST 12345',
          bankPhone: '(555) 123-4567',
          contactEmail: 'info@yourbank.com',
          logoUrl: null,
          faviconUrl: null,
          footerLogoUrl: null,
          emailAlertsEnabled: true,
          showNavigationMenu: true,
          websiteVisibility: true,
          showKycPage: true,
        });
      }
    } catch (error) {
      console.error('Error fetching website settings:', error);
      // Set default settings on error
      setSettings({
        bankName: 'Your Bank',
        bankAddress: '123 Main Street, Cityville, ST 12345',
        bankPhone: '(555) 123-4567',
        contactEmail: 'info@yourbank.com',
        logoUrl: null,
        faviconUrl: null,
        footerLogoUrl: null,
        emailAlertsEnabled: true,
        showNavigationMenu: true,
        websiteVisibility: true,
        showKycPage: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateSettings = async (newSettings: Partial<WebsiteSettings>) => {
    try {
      const { data, error } = await (supabase as any).rpc('update_website_settings', {
        settings: {
          bank_name: newSettings.bankName,
          bank_address: newSettings.bankAddress,
          bank_phone: newSettings.bankPhone,
          support_email: newSettings.contactEmail,
          logo_url: newSettings.logoUrl,
          favicon_url: newSettings.faviconUrl,
          footer_logo_url: newSettings.footerLogoUrl,
          email_alerts_enabled: newSettings.emailAlertsEnabled,
          show_navigation_menu: newSettings.showNavigationMenu,
          website_visibility: newSettings.websiteVisibility,
          show_kyc_page: newSettings.showKycPage
        }
      });

      if (error) throw error;
      
      // Update favicon in DOM if changed
      if (newSettings.faviconUrl !== undefined) {
        updateFaviconInDOM(newSettings.faviconUrl);
      }
      
      // Refresh settings from database
      await fetchSettings();
    } catch (error) {
      console.error('Error updating website settings:', error);
      throw error;
    }
  };

  const updateFaviconInDOM = (faviconUrl: string | null) => {
    const link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (link) {
      link.href = faviconUrl || '/favicon.ico';
    } else {
      const newLink = document.createElement('link');
      newLink.rel = 'icon';
      newLink.href = faviconUrl || '/favicon.ico';
      document.head.appendChild(newLink);
    }
  };

  useEffect(() => {
    fetchSettings();

    // Set up real-time subscription
    const channel = supabase
      .channel('website-settings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'website_settings'
        },
        () => {
          fetchSettings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const refreshSettings = async () => {
    await fetchSettings();
  };

  return (
    <WebsiteSettingsContext.Provider value={{
      settings,
      isLoading,
      updateSettings,
      refreshSettings
    }}>
      {children}
    </WebsiteSettingsContext.Provider>
  );
};

export const useWebsiteSettings = () => {
  const context = useContext(WebsiteSettingsContext);
  if (context === undefined) {
    throw new Error('useWebsiteSettings must be used within a WebsiteSettingsProvider');
  }
  return context;
};