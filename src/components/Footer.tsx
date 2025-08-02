import { Link, useLocation } from "react-router-dom";
import { Vault, MapPin, Phone, Mail } from "lucide-react";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";

const Footer = () => {
  const { settings, isLoading } = useWebsiteSettings();
  const location = useLocation();
  
  // Hide Quick Links on login pages
  const hideQuickLinks = location.pathname === '/auth' || location.pathname === '/admin-auth';
  
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-8 lg:py-12">
        <div className={`grid gap-6 lg:gap-8 ${
          hideQuickLinks 
            ? 'grid-cols-1 lg:grid-cols-2' 
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        }`}>
          {/* Logo and Description */}
          <div className={hideQuickLinks ? 'col-span-1' : 'col-span-1 sm:col-span-2 lg:col-span-2'}>
            {!isLoading && settings && (
              <>
                <div className="flex items-center space-x-2 mb-4">
                  {settings.logoUrl ? (
                    <img 
                      src={settings.logoUrl} 
                      alt={`${settings.bankName} logo`}
                      className="h-8 lg:h-12 w-auto object-contain max-w-[150px] lg:max-w-[200px]"
                    />
                  ) : (
                    <>
                      <div className="w-8 h-8 bg-gold rounded-lg flex items-center justify-center">
                        <Vault className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <span className="text-lg lg:text-xl font-bold text-white">
                          {settings.bankName}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <p className="text-primary-foreground/80 mb-4 max-w-md text-sm lg:text-base">
                  Your trusted partner in secure digital banking. We provide innovative financial solutions 
                  with the highest standards of security and customer service.
                </p>
                <p className="text-xs lg:text-sm text-primary-foreground/60">
                  © 2024 {settings.bankName}. All rights reserved. | Member FDIC
                </p>
              </>
            )}
          </div>

          {/* Quick Links */}
          {!hideQuickLinks && (
            <div className="col-span-1">
              <h3 className="font-semibold mb-3 lg:mb-4 text-gold text-sm lg:text-base">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Link to="/about" className="text-primary-foreground/80 hover:text-gold transition-colors text-sm lg:text-base">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="text-primary-foreground/80 hover:text-gold transition-colors text-sm lg:text-base">
                    Services
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-primary-foreground/80 hover:text-gold transition-colors text-sm lg:text-base">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link to="/auth" className="text-primary-foreground/80 hover:text-gold transition-colors text-sm lg:text-base">
                    Customer Login
                  </Link>
                </li>
              </ul>
            </div>
          )}

          {/* Contact Info */}
          <div className="col-span-1">
            <h3 className="font-semibold mb-3 lg:mb-4 text-gold text-sm lg:text-base">Contact Info</h3>
            {!isLoading && settings && (
              <div className="space-y-3 text-primary-foreground/80 text-sm lg:text-base">
                <div className="flex items-start space-x-3">
                  <MapPin className="h-4 w-4 text-gold mt-0.5 flex-shrink-0" />
                  <p className="break-words">{settings.bankAddress}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="h-4 w-4 text-gold flex-shrink-0" />
                  <p>{settings.bankPhone}</p>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="h-4 w-4 text-gold flex-shrink-0" />
                  <p className="break-words">{settings.contactEmail}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;