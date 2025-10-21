import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";
import bankBuildingImage from "@/assets/bank-building.jpg";

const About = () => {
  const { settings } = useWebsiteSettings();
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section 
        className="relative min-h-[400px] flex items-center justify-center text-white"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 53, 102, 0.8), rgba(0, 53, 102, 0.8)), url(${bankBuildingImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="container mx-auto px-4 text-center animate-fade-in">
          <h1 className="text-5xl font-bold mb-6">About {settings?.bankName || 'Capital Investment Bank'}</h1>
          <p className="text-xl max-w-3xl mx-auto text-primary-foreground/90">
            Building trust and financial security for over 50 years
          </p>
        </div>
      </section>

      {/* Company Overview */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-6">Our Story</h2>
              <p className="text-lg text-muted-foreground leading-relaxed">
                Founded in 1973, {settings?.bankName || 'Capital Investment Bank'} began as a small community bank with a simple mission:
                to provide exceptional financial services while treating every customer like family. 
                Today, we've grown into a trusted financial institution serving thousands of customers 
                across the nation, but our core values remain unchanged.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
              <Card className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary text-2xl">Our Mission</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    To empower individuals and businesses to achieve their financial goals through 
                    innovative banking solutions, exceptional service, and unwavering commitment to security.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary text-2xl">Our Vision</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    To be the most trusted and innovative financial partner, leading the way in 
                    digital banking while maintaining the personal touch that sets us apart.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>

            {/* Values */}
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-12">Our Core Values</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-white">S</span>
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-2">Security</h3>
                  <p className="text-muted-foreground">
                    Your financial security is our top priority. We employ the latest technology 
                    and best practices to protect your assets.
                  </p>
                </div>

                <div className="text-center">
                  <div className="w-16 h-16 bg-gold rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-primary">T</span>
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-2">Trust</h3>
                  <p className="text-muted-foreground">
                    Built on decades of reliable service, transparency, and ethical business practices 
                    that have earned the confidence of our community.
                  </p>
                </div>

                <div className="text-center">
                  <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-white">E</span>
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-2">Excellence</h3>
                  <p className="text-muted-foreground">
                    We strive for excellence in every interaction, continuously improving our services 
                    to exceed your expectations.
                  </p>
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="bg-secondary/30 rounded-lg p-8">
              <h2 className="text-3xl font-bold text-primary text-center mb-8">{settings?.bankName || 'Capital Investment Bank'} by the Numbers</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">50+</div>
                  <div className="text-muted-foreground">Years of Service</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">25,000+</div>
                  <div className="text-muted-foreground">Happy Customers</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">15</div>
                  <div className="text-muted-foreground">Branch Locations</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-primary mb-2">$2.5B+</div>
                  <div className="text-muted-foreground">Assets Under Management</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;