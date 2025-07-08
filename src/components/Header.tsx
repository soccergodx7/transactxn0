import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Vault, Lock } from "lucide-react";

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
          <nav className="hidden md:flex items-center space-x-8">
            <Link 
              to="/" 
              className={`font-medium transition-colors hover:text-primary ${
                location.pathname === "/" ? "text-primary" : "text-muted-foreground"
              }`}
            >
              Home
            </Link>
            <Link 
              to="/about" 
              className={`font-medium transition-colors hover:text-primary ${
                location.pathname === "/about" ? "text-primary" : "text-muted-foreground"
              }`}
            >
              About Us
            </Link>
            <Link 
              to="/services" 
              className={`font-medium transition-colors hover:text-primary ${
                location.pathname === "/services" ? "text-primary" : "text-muted-foreground"
              }`}
            >
              Services
            </Link>
            <Link 
              to="/contact" 
              className={`font-medium transition-colors hover:text-primary ${
                location.pathname === "/contact" ? "text-primary" : "text-muted-foreground"
              }`}
            >
              Contact
            </Link>
          </nav>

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
            <Button 
              variant="banking" 
              size="sm"
              asChild
              className="hidden sm:inline-flex"
            >
              <Link to="/admin-auth">Admin Access</Link>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;