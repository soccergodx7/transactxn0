import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { 
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Vault, Lock, ChevronDown, Menu, X } from "lucide-react";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";
import { useState, useEffect } from "react";

const Header = () => {
  const location = useLocation();
  const { settings, isLoading } = useWebsiteSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [logoLoaded, setLogoLoaded] = useState(false);

  // Preload logo image to prevent flash of fallback content
  useEffect(() => {
    if (settings?.logoUrl) {
      const img = new Image();
      img.onload = () => setLogoLoaded(true);
      img.onerror = () => setLogoLoaded(true); // Show fallback on error
      img.src = settings.logoUrl;
    } else if (!isLoading && settings) {
      // No logo URL, show fallback immediately
      setLogoLoaded(true);
    }
  }, [settings?.logoUrl, isLoading, settings]);
  
  // Hide navigation if globally disabled in settings
  // Note: Login pages now respect the global setting too
  const hideNavigation = !isLoading && settings?.showNavigationMenu === false;
  
  return (
    <header className="bg-white/95 backdrop-blur-md shadow-lg border-b border-white/20 sticky top-0 z-50 transition-all duration-300">
      <div className="container mx-auto px-4 py-3 lg:py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 lg:space-x-3 group">
            {!isLoading && logoLoaded && (
              <>
                {settings?.logoUrl ? (
                  <img 
                    src={settings.logoUrl} 
                    alt={`${settings.bankName} logo`}
                    className="h-14 lg:h-20 w-auto object-contain max-w-[200px] lg:max-w-[350px]"
                  />
                ) : (
                  <>
                    <div className="w-8 h-8 lg:w-12 lg:h-12 gradient-primary rounded-lg lg:rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-primary/25 transition-all duration-300 group-hover:scale-105">
                      <Vault className="h-4 w-4 lg:h-7 lg:w-7 text-white" />
                    </div>
                    <div className="hidden sm:block">
                      <span className="text-lg lg:text-3xl font-bold bg-gradient-to-r from-primary to-primary-light bg-clip-text text-transparent">
                        {settings?.bankName}
                      </span>
                    </div>
                  </>
                )}
              </>
            )}
          </Link>

          {/* Desktop Navigation */}
          {!hideNavigation && (
            <NavigationMenu className="hidden lg:flex">
              <NavigationMenuList className="flex items-center space-x-2">
              <NavigationMenuItem>
                <Link 
                  to="/" 
                  className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-primary/10 ${
                    location.pathname === "/" 
                      ? "text-primary bg-primary/10 shadow-sm" 
                      : "text-slate-600 hover:text-primary"
                  }`}
                >
                  Home
                  {location.pathname === "/" && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></div>
                  )}
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem>
                <Link 
                  to="/about" 
                  className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-primary/10 ${
                    location.pathname === "/about" 
                      ? "text-primary bg-primary/10 shadow-sm" 
                      : "text-slate-600 hover:text-primary"
                  }`}
                >
                  About
                  {location.pathname === "/about" && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></div>
                  )}
                </Link>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuTrigger 
                  className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-primary/10 bg-transparent border-none shadow-none ${
                    location.pathname === "/services" 
                      ? "text-primary bg-primary/10" 
                      : "text-slate-600 hover:text-primary"
                  }`}
                >
                  Services
                  <ChevronDown className="ml-1 h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  {location.pathname === "/services" && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></div>
                  )}
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="w-96 p-8 bg-white/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl">
                    <div className="grid gap-6">
                      <div className="space-y-2">
                        <h4 className="font-semibold text-primary text-lg mb-3 flex items-center">
                          <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                          Personal Banking
                        </h4>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-primary/10 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Checking & Savings</span>
                        </Link>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-primary/10 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Premium Credit Cards</span>
                        </Link>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-primary/10 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Personal Loans</span>
                        </Link>
                      </div>
                      <div className="border-t border-slate-100 pt-4 space-y-2">
                        <h4 className="font-semibold text-primary text-lg mb-3 flex items-center">
                          <div className="w-2 h-2 bg-gold rounded-full mr-3"></div>
                          Business Banking
                        </h4>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-gold/5 hover:to-gold/10 text-sm font-medium text-slate-600 hover:text-gold transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Business Checking</span>
                        </Link>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-gold/5 hover:to-gold/10 text-sm font-medium text-slate-600 hover:text-gold transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Business Loans</span>
                        </Link>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-gold/5 hover:to-gold/10 text-sm font-medium text-slate-600 hover:text-gold transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Merchant Services</span>
                        </Link>
                      </div>
                      <div className="border-t border-slate-100 pt-4 space-y-2">
                        <h4 className="font-semibold text-primary text-lg mb-3 flex items-center">
                          <div className="w-2 h-2 bg-gradient-to-r from-primary to-gold rounded-full mr-3"></div>
                          Investment Services
                        </h4>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-gold/5 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Portfolio Management</span>
                        </Link>
                        <Link to="/services" className="block p-3 rounded-xl hover:bg-gradient-to-r hover:from-primary/5 hover:to-gold/5 text-sm font-medium text-slate-600 hover:text-primary transition-all duration-200 group">
                          <span className="group-hover:translate-x-1 transition-transform duration-200 inline-block">Retirement Planning</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <Link 
                  to="/contact" 
                  className={`relative px-4 py-2 rounded-lg font-medium transition-all duration-300 hover:bg-primary/10 ${
                    location.pathname === "/contact" 
                      ? "text-primary bg-primary/10 shadow-sm" 
                      : "text-slate-600 hover:text-primary"
                  }`}
                >
                  Contact
                  {location.pathname === "/contact" && (
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"></div>
                  )}
                </Link>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
          )}

          {/* Mobile Navigation & Auth Buttons */}
          <div className="flex items-center space-x-2">
            {/* Desktop Auth Buttons */}
            <div className="hidden md:flex items-center space-x-3">
              <Button 
                variant="gold" 
                size="sm"
                asChild
                className="px-4 lg:px-6"
              >
                <Link to="/account-application" className="flex items-center space-x-2">
                  <span className="font-medium hidden lg:inline">Open Account</span>
                  <span className="font-medium lg:hidden">Account</span>
                </Link>
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                asChild
                className="bg-white/50 backdrop-blur-sm border-primary/20 text-primary hover:bg-primary hover:text-white transition-all duration-300 shadow-lg hover:shadow-primary/25 rounded-xl px-4 lg:px-6"
              >
                <Link to="/auth" className="flex items-center space-x-2">
                  <Lock className="h-4 w-4" />
                  <span className="font-medium">Login</span>
                </Link>
              </Button>
            </div>

            {/* Mobile Menu */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                <div className="flex flex-col space-y-4 mt-4">
                  {/* Mobile Logo */}
                  {!isLoading && settings && (
                    <div className="flex items-center space-x-2 pb-4 border-b">
                      <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                        <Vault className="h-5 w-5 text-white" />
                      </div>
                      <span className="text-xl font-bold text-primary">
                        {settings.bankName}
                      </span>
                    </div>
                  )}

                  {/* Mobile Navigation Links */}
                  {!hideNavigation && (
                    <div className="space-y-2">
                    <Link 
                      to="/" 
                      onClick={() => setIsOpen(false)}
                      className={`block px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                        location.pathname === "/" 
                          ? "text-primary bg-primary/10" 
                          : "text-slate-600 hover:text-primary hover:bg-primary/5"
                      }`}
                    >
                      Home
                    </Link>
                    <Link 
                      to="/about" 
                      onClick={() => setIsOpen(false)}
                      className={`block px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                        location.pathname === "/about" 
                          ? "text-primary bg-primary/10" 
                          : "text-slate-600 hover:text-primary hover:bg-primary/5"
                      }`}
                    >
                      About
                    </Link>
                    <Link 
                      to="/services" 
                      onClick={() => setIsOpen(false)}
                      className={`block px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                        location.pathname === "/services" 
                          ? "text-primary bg-primary/10" 
                          : "text-slate-600 hover:text-primary hover:bg-primary/5"
                      }`}
                    >
                      Services
                    </Link>
                    <Link 
                      to="/contact" 
                      onClick={() => setIsOpen(false)}
                      className={`block px-4 py-3 rounded-lg font-medium transition-all duration-300 ${
                        location.pathname === "/contact" 
                          ? "text-primary bg-primary/10" 
                          : "text-slate-600 hover:text-primary hover:bg-primary/5"
                      }`}
                    >
                      Contact
                    </Link>
                  </div>
                  )}

                  {/* Mobile Auth Buttons */}
                  <div className="space-y-3 pt-4 border-t">
                    <Button 
                      variant="gold" 
                      size="lg"
                      asChild
                      className="w-full"
                      onClick={() => setIsOpen(false)}
                    >
                      <Link to="/account-application" className="flex items-center justify-center space-x-2">
                        <span className="font-medium">Open Account</span>
                      </Link>
                    </Button>
                    <Button 
                      variant="outline" 
                      size="lg"
                      asChild
                      className="w-full bg-white/50 backdrop-blur-sm border-primary/20 text-primary hover:bg-primary hover:text-white transition-all duration-300"
                      onClick={() => setIsOpen(false)}
                    >
                      <Link to="/auth" className="flex items-center justify-center space-x-2">
                        <Lock className="h-4 w-4" />
                        <span className="font-medium">Login</span>
                      </Link>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;