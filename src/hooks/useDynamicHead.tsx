import { useEffect } from 'react';
import { useWebsiteSettings } from './useWebsiteSettings';

export const useDynamicHead = () => {
  const { settings } = useWebsiteSettings();

  useEffect(() => {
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
      
      // Update favicon
      if (settings.faviconUrl) {
        let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = settings.faviconUrl;
      }
    }
  }, [settings]);
};