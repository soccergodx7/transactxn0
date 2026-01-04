import { useEffect, useLayoutEffect } from 'react';
import { useWebsiteSettings } from './useWebsiteSettings';

// Remove default favicon immediately to prevent flash
const removeDefaultFavicon = () => {
  const existingLinks = document.querySelectorAll("link[rel~='icon']");
  existingLinks.forEach(link => link.remove());
};

// Run immediately on module load to prevent favicon flash
removeDefaultFavicon();

export const useDynamicHead = () => {
  const { settings, isLoading } = useWebsiteSettings();

  // Use layout effect for synchronous DOM updates before paint
  useLayoutEffect(() => {
    // Keep favicon removed while loading
    if (isLoading) {
      removeDefaultFavicon();
      return;
    }

    if (settings) {
      // Update document title
      document.title = `${settings.bankName} - Secure Digital Banking`;
      
      // Update meta description
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', `${settings.bankName} - Your trusted partner in secure digital banking`);
      }
      
      // Update author meta tag
      const metaAuthor = document.querySelector('meta[name="author"]');
      if (metaAuthor) {
        metaAuthor.setAttribute('content', settings.bankName);
      }
      
      // Update favicon only when we have settings
      if (settings.faviconUrl) {
        removeDefaultFavicon();
        const link = document.createElement('link');
        link.rel = 'icon';
        link.href = settings.faviconUrl;
        document.head.appendChild(link);
      }
    }
  }, [settings, isLoading]);
};