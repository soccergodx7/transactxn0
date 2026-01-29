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
  authEmailsEnabled: boolean;
  showNavigationMenu: boolean;
  websiteVisibility: boolean;
  showKycPage: boolean;
  // SMTP Settings (only available to admins)
  smtpEnabled: boolean;
  smtpHost: string | null;
  smtpPort: number;
  smtpUsername: string | null;
  smtpPassword: string | null;
  smtpFromEmail: string | null;
  smtpFromName: string | null;
  smtpUseSsl: boolean;
  // Resend Settings
  resendEnabled: boolean;
  // Receipt Customization Settings
  receiptHeaderColor: string;
  receiptAccentColor: string;
  receiptTitle: string;
  receiptShowLogo: boolean;
  receiptShowWatermark: boolean;
  receiptWatermarkText: string;
  receiptFooterDisclaimer: string;
  receiptCustomMessage: string | null;
  receiptReferencePrefix: string;
}

interface WebsiteSettingsContextType {
  settings: WebsiteSettings | null;
  isLoading: boolean;
  updateSettings: (newSettings: Partial<WebsiteSettings>) => Promise<void>;
  refreshSettings: () => Promise<void>;
}

const WebsiteSettingsContext = createContext<WebsiteSettingsContextType | undefined>(undefined);

const DEFAULT_SETTINGS: WebsiteSettings = {
  bankName: 'Your Bank',
  bankAddress: '123 Main Street, Cityville, ST 12345',
  bankPhone: '(555) 123-4567',
  contactEmail: 'info@yourbank.com',
  logoUrl: null,
  faviconUrl: null,
  footerLogoUrl: null,
  emailAlertsEnabled: false,
  authEmailsEnabled: true,
  showNavigationMenu: true,
  websiteVisibility: true,
  showKycPage: true,
  smtpEnabled: false,
  smtpHost: null,
  smtpPort: 587,
  smtpUsername: null,
  smtpPassword: null,
  smtpFromEmail: null,
  smtpFromName: null,
  smtpUseSsl: true,
  resendEnabled: false,
  receiptHeaderColor: '#003366',
  receiptAccentColor: '#22c55e',
  receiptTitle: 'Transfer Confirmation Receipt',
  receiptShowLogo: true,
  receiptShowWatermark: false,
  receiptWatermarkText: 'COPY',
  receiptFooterDisclaimer: 'This is a computer-generated receipt and is valid without signature.',
  receiptCustomMessage: null,
  receiptReferencePrefix: 'TXN',
};

export const WebsiteSettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      // First try to get full settings (for admins) using existing RPC
      const { data: fullData, error: fullError } = await supabase.rpc('get_website_settings');
      
      if (!fullError && fullData && fullData.length > 0) {
        // Admin has full access
        const settingsData = fullData[0];
        setSettings({
          bankName: settingsData.bank_name || 'Your Bank',
          bankAddress: settingsData.bank_address || '123 Main Street, Cityville, ST 12345',
          bankPhone: settingsData.bank_phone || '(555) 123-4567',
          contactEmail: settingsData.support_email || 'info@yourbank.com',
          logoUrl: settingsData.logo_url,
          faviconUrl: settingsData.favicon_url,
          footerLogoUrl: settingsData.footer_logo_url,
          emailAlertsEnabled: (settingsData as any).email_alerts_enabled ?? false,
          authEmailsEnabled: (settingsData as any).auth_emails_enabled ?? true,
          showNavigationMenu: settingsData.show_navigation_menu ?? true,
          websiteVisibility: settingsData.website_visibility ?? true,
          showKycPage: settingsData.show_kyc_page ?? true,
          // SMTP Settings
          smtpEnabled: settingsData.smtp_enabled ?? false,
          smtpHost: settingsData.smtp_host,
          smtpPort: settingsData.smtp_port ?? 587,
          smtpUsername: settingsData.smtp_username,
          smtpPassword: settingsData.smtp_password,
          smtpFromEmail: settingsData.smtp_from_email,
          smtpFromName: settingsData.smtp_from_name,
          smtpUseSsl: settingsData.smtp_use_ssl ?? true,
          resendEnabled: settingsData.resend_enabled ?? false,
          // Receipt Customization Settings
          receiptHeaderColor: settingsData.receipt_header_color || '#003366',
          receiptAccentColor: settingsData.receipt_accent_color || '#22c55e',
          receiptTitle: settingsData.receipt_title || 'Transfer Confirmation Receipt',
          receiptShowLogo: settingsData.receipt_show_logo ?? true,
          receiptShowWatermark: settingsData.receipt_show_watermark ?? false,
          receiptWatermarkText: settingsData.receipt_watermark_text || 'COPY',
          receiptFooterDisclaimer: settingsData.receipt_footer_disclaimer || 'This is a computer-generated receipt and is valid without signature.',
          receiptCustomMessage: settingsData.receipt_custom_message || null,
          receiptReferencePrefix: settingsData.receipt_reference_prefix || 'TXN',
        });
        return;
      }
      
      // Fallback to public settings (no sensitive data like SMTP credentials)
      const { data: publicData, error: publicError } = await supabase.rpc('get_public_website_settings');
      
      if (!publicError && publicData && publicData.length > 0) {
        const settingsData = publicData[0];
        setSettings({
          bankName: settingsData.bank_name || 'Your Bank',
          bankAddress: settingsData.bank_address || '123 Main Street, Cityville, ST 12345',
          bankPhone: settingsData.bank_phone || '(555) 123-4567',
          contactEmail: settingsData.support_email || 'info@yourbank.com',
          logoUrl: settingsData.logo_url,
          faviconUrl: settingsData.favicon_url,
          footerLogoUrl: settingsData.footer_logo_url,
          // Public settings don't have email alert settings, default to false
          emailAlertsEnabled: false,
          authEmailsEnabled: true,
          showNavigationMenu: settingsData.show_navigation_menu ?? true,
          websiteVisibility: settingsData.website_visibility ?? true,
          showKycPage: settingsData.show_kyc_page ?? true,
          // SMTP Settings not available to public
          smtpEnabled: false,
          smtpHost: null,
          smtpPort: 587,
          smtpUsername: null,
          smtpPassword: null,
          smtpFromEmail: null,
          smtpFromName: null,
          smtpUseSsl: true,
          resendEnabled: false,
          // Receipt Customization Settings
          receiptHeaderColor: settingsData.receipt_header_color || '#003366',
          receiptAccentColor: settingsData.receipt_accent_color || '#22c55e',
          receiptTitle: settingsData.receipt_title || 'Transfer Confirmation Receipt',
          receiptShowLogo: settingsData.receipt_show_logo ?? true,
          receiptShowWatermark: settingsData.receipt_show_watermark ?? false,
          receiptWatermarkText: settingsData.receipt_watermark_text || 'COPY',
          receiptFooterDisclaimer: settingsData.receipt_footer_disclaimer || 'This is a computer-generated receipt and is valid without signature.',
          receiptCustomMessage: settingsData.receipt_custom_message || null,
          receiptReferencePrefix: settingsData.receipt_reference_prefix || 'TXN',
        });
        return;
      }
      
      // Default settings if no data found
      setSettings(DEFAULT_SETTINGS);
    } catch (error) {
      console.error('Error fetching website settings:', error);
      setSettings(DEFAULT_SETTINGS);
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
          auth_emails_enabled: newSettings.authEmailsEnabled,
          show_navigation_menu: newSettings.showNavigationMenu,
          website_visibility: newSettings.websiteVisibility,
          show_kyc_page: newSettings.showKycPage,
          smtp_enabled: newSettings.smtpEnabled,
          smtp_host: newSettings.smtpHost,
          smtp_port: newSettings.smtpPort,
          smtp_username: newSettings.smtpUsername,
          smtp_password: newSettings.smtpPassword,
          smtp_from_email: newSettings.smtpFromEmail,
          smtp_from_name: newSettings.smtpFromName,
          smtp_use_ssl: newSettings.smtpUseSsl,
          resend_enabled: newSettings.resendEnabled,
          // Receipt Customization Settings
          receipt_header_color: newSettings.receiptHeaderColor,
          receipt_accent_color: newSettings.receiptAccentColor,
          receipt_title: newSettings.receiptTitle,
          receipt_show_logo: newSettings.receiptShowLogo,
          receipt_show_watermark: newSettings.receiptShowWatermark,
          receipt_watermark_text: newSettings.receiptWatermarkText,
          receipt_footer_disclaimer: newSettings.receiptFooterDisclaimer,
          receipt_custom_message: newSettings.receiptCustomMessage,
          receipt_reference_prefix: newSettings.receiptReferencePrefix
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

  const DEFAULT_FAVICON_DATA_URL =
    "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='64'%20height='64'%3E%3Crect%20width='64'%20height='64'%20fill='transparent'/%3E%3C/svg%3E";

  const updateFaviconInDOM = (faviconUrl: string | null) => {
    const href = faviconUrl || DEFAULT_FAVICON_DATA_URL;

    const link =
      (document.querySelector('#app-favicon') as HTMLLinkElement | null) ??
      (document.querySelector("link[rel~='icon']") as HTMLLinkElement | null);

    if (link) {
      link.id = 'app-favicon';
      link.rel = 'icon';
      link.href = href;
      return;
    }

    const newLink = document.createElement('link');
    newLink.id = 'app-favicon';
    newLink.rel = 'icon';
    newLink.href = href;
    document.head.appendChild(newLink);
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
