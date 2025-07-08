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
import { Vault, Lock, ChevronDown } from "lucide-react";

const Header = () => {
  const location = useLocation();
  
  return (
    <header className="bg-white shadow-banking border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 gradient-primary rounded-lg flex items-center justify-center">
              <Vault className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-2xl font-bold text-primary">Star</span>
              <span className="text-2xl font-light text-gold">Bank</span>
            </div>
          </Link>

          {/* Navigation */}
          <NavigationMenu className="hidden md:flex">
            <NavigationMenuList className="space-x-8">
              <NavigationMenuItem>
                <Link 
                  to="/" 
                  className={`font-medium transition-colors hover:text-primary px-4 py-2 ${
                    location.pathname === "/" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  Home
                </Link>
              </NavigationMenuItem>
              
              <NavigationMenuItem>
                <Link 
                  to="/about" 
                  className={`font-medium transition-colors hover:text-primary px-4 py-2 ${
                    location.pathname === "/about" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  About Us
                </Link>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <NavigationMenuTrigger 
                  className={`font-medium transition-colors hover:text-primary ${
                    location.pathname === "/services" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  Services
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="w-80 p-6 bg-background border border-border rounded-lg shadow-banking">
                    <div className="grid gap-3">
                      <div className="grid gap-1">
                        <h4 className="font-medium text-primary mb-2">Personal Banking</h4>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Checking & Savings Accounts
                        </Link>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Premium Credit Cards
                        </Link>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Personal Loans
                        </Link>
                      </div>
                      <div className="grid gap-1">
                        <h4 className="font-medium text-primary mb-2">Business Banking</h4>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Business Checking
                        </Link>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Business Loans
                        </Link>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Merchant Services
                        </Link>
                      </div>
                      <div className="grid gap-1">
                        <h4 className="font-medium text-primary mb-2">Investment Services</h4>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Portfolio Management
                        </Link>
                        <Link to="/services" className="block p-2 rounded hover:bg-accent text-sm">
                          Retirement Planning
                        </Link>
                      </div>
                    </div>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              <NavigationMenuItem>
                <Link 
                  to="/contact" 
                  className={`font-medium transition-colors hover:text-primary px-4 py-2 ${
                    location.pathname === "/contact" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  Contact
                </Link>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>

          {/* Auth Buttons */}
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline" 
              size="sm"
              asChild
            >
              <Link to="/auth">
                <Lock className="h-4 w-4" />
                Login
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;