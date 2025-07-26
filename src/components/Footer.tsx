import { Link } from "react-router-dom";
import { Vault } from "lucide-react";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";

const Footer = () => {
  const { settings } = useWebsiteSettings();
  
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and Description */}
          <div className="md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              {settings?.logoUrl ? (
                <img 
                  src={settings.logoUrl} 
                  alt={`${settings.bankName} logo`}
                  className="h-12 w-auto object-contain max-w-[200px]"
                />
              ) : (
                <>
                  <div className="w-8 h-8 bg-gold rounded-lg flex items-center justify-center">
                    <Vault className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <span className="text-xl font-bold text-white">
                      {settings?.bankName || 'StarBank'}
                    </span>
                  </div>
                </>
              )}
            </div>
            <p className="text-primary-foreground/80 mb-4 max-w-md">
              Your trusted partner in secure digital banking. We provide innovative financial solutions 
              with the highest standards of security and customer service.
            </p>
            <p className="text-sm text-primary-foreground/60">
              © 2024 {settings?.bankName || 'StarBank'}. All rights reserved. | Member FDIC
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold mb-4 text-gold">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="text-primary-foreground/80 hover:text-gold transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-primary-foreground/80 hover:text-gold transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-primary-foreground/80 hover:text-gold transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/auth" className="text-primary-foreground/80 hover:text-gold transition-colors">
                  Customer Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-semibold mb-4 text-gold">Contact Info</h3>
            <div className="space-y-2 text-primary-foreground/80">
              <p>{settings?.bankAddress || '123 Main Street, Cityville, ST 12345'}</p>
              <p>Phone: {settings?.bankPhone || '(555) 123-4567'}</p>
              <p>Email: {settings?.contactEmail || 'info@starbank.com'}</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;