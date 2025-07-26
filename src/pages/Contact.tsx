import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import bankBuildingImage from "@/assets/bank-building.jpg";
import { useWebsiteSettings } from "@/hooks/useWebsiteSettings";

const Contact = () => {
  const { settings } = useWebsiteSettings();
  
  const branches = [
    {
      name: "Downtown Main Branch",
      address: settings?.bankAddress || "123 Main Street, Cityville, ST 12345",
      phone: settings?.bankPhone || "(555) 123-4567",
      hours: "Mon-Fri: 9AM-5PM, Sat: 9AM-2PM"
    },
    {
      name: "Westside Branch",
      address: "456 Oak Avenue, Cityville, ST 12345",
      phone: "(555) 123-4568",
      hours: "Mon-Fri: 9AM-5PM, Sat: 9AM-2PM"
    },
    {
      name: "Eastgate Branch",
      address: "789 Pine Boulevard, Cityville, ST 12345",
      phone: "(555) 123-4569",
      hours: "Mon-Fri: 9AM-5PM, Sat: 9AM-2PM"
    }
  ];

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
          <h1 className="text-5xl font-bold mb-6">Contact Us</h1>
          <p className="text-xl max-w-3xl mx-auto text-primary-foreground/90">
            We're here to help with all your banking needs
          </p>
        </div>
      </section>

      {/* Contact Form and Info */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-2xl">Send Us a Message</CardTitle>
                <CardDescription>
                  Have a question or need assistance? We'll get back to you within 24 hours.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input id="firstName" placeholder="John" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input id="lastName" placeholder="Doe" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="john.doe@example.com" />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" type="tel" placeholder="(555) 123-4567" />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input id="subject" placeholder="How can we help you?" />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea 
                    id="message" 
                    placeholder="Please describe your inquiry in detail..."
                    className="min-h-[120px]"
                  />
                </div>
                
                <Button variant="banking" className="w-full">
                  Send Message
                </Button>
              </CardContent>
            </Card>

            {/* Contact Information */}
            <div className="space-y-8">
              <Card className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary text-2xl">Get in Touch</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Customer Service</h3>
                    <p className="text-muted-foreground">Phone: {settings?.bankPhone || '(555) 123-4567'}</p>
                    <p className="text-muted-foreground">Email: {settings?.contactEmail || 'support@starbank.com'}</p>
                    <p className="text-muted-foreground">Hours: 24/7 Support Available</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Business Banking</h3>
                    <p className="text-muted-foreground">Phone: (555) 123-4570</p>
                    <p className="text-muted-foreground">Email: business@starbank.com</p>
                    <p className="text-muted-foreground">Hours: Mon-Fri 8AM-6PM</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Investment Services</h3>
                    <p className="text-muted-foreground">Phone: (555) 123-4571</p>
                    <p className="text-muted-foreground">Email: investments@starbank.com</p>
                    <p className="text-muted-foreground">Hours: Mon-Fri 9AM-5PM</p>
                  </div>
                  
                  <div>
                    <h3 className="font-semibold text-primary mb-2">Emergency Hotline</h3>
                    <p className="text-muted-foreground">Phone: (555) 123-HELP</p>
                    <p className="text-muted-foreground">Available 24/7 for urgent matters</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Branch Locations */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-primary mb-4">Branch Locations</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Visit us at one of our convenient locations throughout the city
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {branches.map((branch, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary">{branch.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">Address</h4>
                    <p className="text-sm">{branch.address}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">Phone</h4>
                    <p className="text-sm">{branch.phone}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-muted-foreground mb-1">Hours</h4>
                    <p className="text-sm">{branch.hours}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;