import { Link, useLocation } from "react-router-dom";
import { Vault, MapPin, Phone, Mail, Shield, CreditCard, Clock, Headphones } from "lucide-react";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";

const Footer = () => {
  const { settings, isLoading } = useWebsiteSettings();
  const location = useLocation();
  
  // Hide Quick Links on login pages OR if globally disabled in settings
  const hideQuickLinks = 
    location.pathname === '/auth' || 
    location.pathname === '/admin-auth' ||
    (!isLoading && settings?.showNavigationMenu === false);
  
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-6 lg:py-8">
        {hideQuickLinks ? (
          // Compact layout for login pages
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {/* Logo and Description */}
              <div className="lg:col-span-1">
                {!isLoading && settings && (
                  <>
                    <div className="flex items-center space-x-2 mb-3">
              {settings.footerLogoUrl ? (
                <img 
                  src={settings.footerLogoUrl} 
                  alt={`${settings.bankName} logo`}
                  className="h-12 lg:h-16 w-auto object-contain max-w-[240px] lg:max-w-[300px]"
                />
              ) : (
                        <>
                          <div className="w-6 h-6 bg-gold rounded-lg flex items-center justify-center">
                            <Vault className="h-4 w-4 text-primary" />
                          </div>
                          <span className="text-base lg:text-lg font-bold text-white">
                            {settings.bankName}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-primary-foreground/80 text-xs lg:text-sm max-w-xs mb-2">
                      Your trusted partner in secure digital banking with innovative financial solutions.
                    </p>
                  </>
                )}
              </div>

              {/* Banking Features */}
              <div className="lg:col-span-1">
                <h3 className="font-semibold mb-2 text-gold text-xs lg:text-sm">Digital Banking Features</h3>
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-start space-x-2">
                    <Shield className="h-3 w-3 text-gold mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-primary-foreground text-xs">Bank-Grade Security</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <Clock className="h-3 w-3 text-gold mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-primary-foreground text-xs">24/7 Access</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CreditCard className="h-3 w-3 text-gold mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-primary-foreground text-xs">Instant Transfers</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Info */}
              <div className="lg:col-span-1">
                <h3 className="font-semibold mb-2 text-gold text-xs lg:text-sm">Contact Info</h3>
                {!isLoading && settings && (
                  <div className="space-y-2 text-primary-foreground/80 text-xs">
                    <div className="flex items-start space-x-2">
                      <MapPin className="h-3 w-3 text-gold mt-0.5 flex-shrink-0" />
                      <p className="break-words">{settings.bankAddress}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="h-3 w-3 text-gold flex-shrink-0" />
                      <p>{settings.bankPhone}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="h-3 w-3 text-gold flex-shrink-0" />
                      <p className="break-words">{settings.contactEmail}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Bottom row - Security badges and copyright */}
            <div className="border-t border-primary-foreground/20 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-primary-foreground/60">
                <div className="flex flex-wrap gap-3">
                  <span>FDIC Insured</span>
                  <span>SSL Secured</span>
                  <span>PCI Compliant</span>
                </div>
                <div className="flex items-center gap-4">
                  <span>© 2025 {!isLoading && settings?.bankName}. All rights reserved.</span>
                  <span className="text-gold">|</span>
                  <span>Member FDIC</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Regular layout for other pages
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {/* Logo and Description */}
            <div className="col-span-1 sm:col-span-2 lg:col-span-2">
              {!isLoading && settings && (
                <>
                  <div className="flex items-center space-x-2 mb-4">
            {settings.footerLogoUrl ? (
              <img 
                src={settings.footerLogoUrl} 
                alt={`${settings.bankName} logo`}
                className="h-12 lg:h-16 w-auto object-contain max-w-[240px] lg:max-w-[300px]"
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
                    © 2025 {settings.bankName}. All rights reserved. | Member FDIC
                  </p>
                </>
              )}
            </div>

            {/* Quick Links */}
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
        )}
      </div>
    </footer>
  );
};

export default Footer;