import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Vault, Lock, CreditCard } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollAnimation, StaggerChildren } from "@/components/ScrollAnimations";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";
import heroImage from "@/assets/hero-banking.jpg";
import creditCardImage from "@/assets/credit-card.jpg";
import securityImage from "@/assets/security-lock.jpg";
import bankBuildingImage from "@/assets/bank-building.jpg";

const Home = () => {
  const { settings, isLoading } = useWebsiteSettings();
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section 
        className="relative min-h-[500px] lg:min-h-[600px] flex items-center justify-center text-white"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 53, 102, 0.8), rgba(0, 53, 102, 0.8)), url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <ScrollAnimation direction="fade">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold mb-4 lg:mb-6">
              Secure Digital Banking
              <span className="block text-gold mt-2">For Your Future</span>
            </h1>
            <p className="text-base sm:text-lg lg:text-xl xl:text-2xl mb-6 lg:mb-8 max-w-3xl mx-auto text-primary-foreground/90">
              Experience the next generation of banking with {!isLoading && settings?.bankName}. Your security is our priority, 
              your success is our mission.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 justify-center max-w-lg mx-auto">
              <Button variant="gold" size="lg" asChild className="text-base lg:text-lg px-6 lg:px-8 py-3 lg:py-4">
                <Link to="/auth">
                  <Lock className="h-4 w-4 lg:h-5 lg:w-5" />
                  Customer Login
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild className="text-base lg:text-lg px-6 lg:px-8 py-3 lg:py-4 bg-white/10 border-white text-white hover:bg-white hover:text-primary">
                <Link to="/admin-auth">
                  <Vault className="h-4 w-4 lg:h-5 lg:w-5" />
                  Admin Access
                </Link>
              </Button>
            </div>
          </div>
        </ScrollAnimation>
      </section>

      {/* About Section */}
      <section className="py-12 lg:py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-12 lg:mb-16">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-3 lg:mb-4">Why Choose {!isLoading && settings?.bankName}?</h2>
              <p className="text-base lg:text-xl text-muted-foreground max-w-2xl mx-auto">
                We combine cutting-edge technology with personalized service to deliver 
                the banking experience you deserve.
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            <Card className="hover-lift">
              <CardHeader className="text-center">
                <div 
                  className="w-20 h-20 mx-auto mb-4 rounded-lg bg-cover bg-center"
                  style={{ backgroundImage: `url(${securityImage})` }}
                />
                <CardTitle className="text-primary">Bank-Grade Security</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Advanced encryption and multi-factor authentication protect your assets 
                  with military-grade security protocols.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader className="text-center">
                <div 
                  className="w-20 h-20 mx-auto mb-4 rounded-lg bg-cover bg-center"
                  style={{ backgroundImage: `url(${creditCardImage})` }}
                />
                <CardTitle className="text-primary">Premium Services</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  From checking and savings to investment management, we offer 
                  comprehensive financial solutions tailored to your needs.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader className="text-center">
                <div 
                  className="w-20 h-20 mx-auto mb-4 rounded-lg bg-cover bg-center"
                  style={{ backgroundImage: `url(${bankBuildingImage})` }}
                />
                <CardTitle className="text-primary">Trusted Legacy</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  With decades of experience and a commitment to excellence, 
                  {!isLoading && settings?.bankName} has been the foundation of financial security for families nationwide.
                </CardDescription>
              </CardContent>
            </Card>
          </StaggerChildren>
        </div>
      </section>

      {/* Services Preview */}
      <section className="py-12 lg:py-20">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-12 lg:mb-16">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-3 lg:mb-4">Our Banking Services</h2>
              <p className="text-base lg:text-xl text-muted-foreground max-w-2xl mx-auto">
                Comprehensive financial solutions designed for your lifestyle
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "Checking Accounts", desc: "Everyday banking made simple" },
              { title: "Savings Accounts", desc: "Grow your money with competitive rates" },
              { title: "Investment Services", desc: "Build wealth for your future" },
              { title: "Business Banking", desc: "Solutions for your enterprise" }
            ].map((service, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary">{service.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{service.desc}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </StaggerChildren>

          <ScrollAnimation direction="up" delay={0.3}>
            <div className="text-center mt-8 lg:mt-12">
              <Button variant="banking" size="lg" asChild>
                <Link to="/services">Explore All Services</Link>
              </Button>
            </div>
          </ScrollAnimation>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 lg:py-20 gradient-hero">
        <ScrollAnimation direction="up">
          <div className="container mx-auto px-4 text-center text-white">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-3 lg:mb-4">Ready to Get Started?</h2>
            <p className="text-base lg:text-xl mb-6 lg:mb-8 max-w-2xl mx-auto text-primary-foreground/90">
              Join thousands of satisfied customers who trust {!isLoading && settings?.bankName} with their financial future.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 justify-center max-w-lg mx-auto">
              <Button variant="gold" size="lg" asChild>
                <Link to="/auth">Open Account Today</Link>
              </Button>
              <Button variant="outline" size="lg" asChild className="bg-white/10 border-white text-white hover:bg-white hover:text-primary">
                <Link to="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </ScrollAnimation>
      </section>

      <Footer />
    </div>
  );
};

export default Home;