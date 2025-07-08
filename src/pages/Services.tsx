import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ScrollAnimation, StaggerChildren } from "@/components/ScrollAnimations";
import creditCardImage from "@/assets/credit-card.jpg";

const Services = () => {
  const personalServices = [
    {
      title: "Personal Checking",
      description: "Everyday banking made simple with no monthly maintenance fees",
      features: ["Free online banking", "Mobile check deposit", "24/7 customer support", "ATM fee reimbursement"]
    },
    {
      title: "High-Yield Savings",
      description: "Competitive interest rates to help your money grow",
      features: ["2.5% APY", "No minimum balance", "Automatic savings plans", "Goal-based savings tools"]
    },
    {
      title: "Premium Credit Cards",
      description: "Earn rewards on every purchase with our premium card options",
      features: ["Cash back rewards", "Travel benefits", "Purchase protection", "Fraud monitoring"]
    },
    {
      title: "Personal Loans",
      description: "Flexible loan options for your personal needs",
      features: ["Competitive rates", "Quick approval", "Flexible terms", "No prepayment penalties"]
    }
  ];

  const businessServices = [
    {
      title: "Business Checking",
      description: "Professional banking solutions for your business",
      features: ["No transaction limits", "Business debit cards", "Merchant services", "Cash management"]
    },
    {
      title: "Business Loans",
      description: "Fuel your business growth with our lending solutions",
      features: ["SBA loans", "Equipment financing", "Lines of credit", "Commercial real estate"]
    },
    {
      title: "Treasury Management",
      description: "Advanced cash management for larger businesses",
      features: ["Wire transfers", "ACH processing", "Remote deposit", "Account reconciliation"]
    },
    {
      title: "Merchant Services",
      description: "Accept payments anywhere with our POS solutions",
      features: ["Credit card processing", "Mobile payments", "Online payments", "Reporting tools"]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section 
        className="relative min-h-[400px] flex items-center justify-center text-white"
        style={{
          backgroundImage: `linear-gradient(rgba(0, 53, 102, 0.8), rgba(0, 53, 102, 0.8)), url(${creditCardImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <ScrollAnimation direction="fade">
          <div className="container mx-auto px-4 text-center">
            <h1 className="text-5xl font-bold mb-6">Banking Services</h1>
            <p className="text-xl max-w-3xl mx-auto text-primary-foreground/90">
              Comprehensive financial solutions for individuals and businesses
            </p>
          </div>
        </ScrollAnimation>
      </section>

      {/* Personal Banking */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-4">Personal Banking</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Everything you need to manage your personal finances with confidence
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {personalServices.map((service, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary text-xl">{service.title}</CardTitle>
                  <CardDescription className="text-base">{service.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {service.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center text-sm text-muted-foreground">
                        <div className="w-2 h-2 bg-primary rounded-full mr-3" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </StaggerChildren>

          <ScrollAnimation direction="up" delay={0.3}>
            <div className="text-center">
              <Button variant="banking" size="lg" asChild>
                <Link to="/auth">Open Personal Account</Link>
              </Button>
            </div>
          </ScrollAnimation>
        </div>
      </section>

      {/* Business Banking */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-4">Business Banking</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Powerful banking solutions to help your business thrive
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {businessServices.map((service, index) => (
              <Card key={index} className="hover-lift">
                <CardHeader>
                  <CardTitle className="text-primary text-xl">{service.title}</CardTitle>
                  <CardDescription className="text-base">{service.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {service.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center text-sm text-muted-foreground">
                        <div className="w-2 h-2 bg-gold rounded-full mr-3" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </StaggerChildren>

          <ScrollAnimation direction="up" delay={0.3}>
            <div className="text-center">
              <Button variant="gold" size="lg" asChild>
                <Link to="/contact">Contact Business Specialist</Link>
              </Button>
            </div>
          </ScrollAnimation>
        </div>
      </section>

      {/* Loan Services */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-4">Loan Services</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Competitive rates and flexible terms for all your financing needs
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Home Mortgages</CardTitle>
                <CardDescription className="text-base">Make your dream home a reality with our competitive mortgage rates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">3.25% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Max Loan Amount:</span>
                    <span className="font-semibold">$2,000,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Term Options:</span>
                    <span className="font-semibold">15-30 years</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• No origination fees</li>
                    <li>• Free pre-approval</li>
                    <li>• Digital application process</li>
                    <li>• First-time buyer programs</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Auto Loans</CardTitle>
                <CardDescription className="text-base">Finance your next vehicle with our low-rate auto loans</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">2.99% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Max Loan Amount:</span>
                    <span className="font-semibold">$150,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Term Options:</span>
                    <span className="font-semibold">12-84 months</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• New & used vehicles</li>
                    <li>• Pre-approved rates</li>
                    <li>• Refinancing available</li>
                    <li>• Gap insurance options</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Student Loans</CardTitle>
                <CardDescription className="text-base">Invest in your education with flexible student loan options</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">4.50% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Max Loan Amount:</span>
                    <span className="font-semibold">$250,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Repayment:</span>
                    <span className="font-semibold">5-20 years</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• Undergraduate & graduate</li>
                    <li>• Deferred payment options</li>
                    <li>• Co-signer release available</li>
                    <li>• Rate reduction benefits</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Home Equity Loans</CardTitle>
                <CardDescription className="text-base">Unlock your home's equity for major expenses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">5.25% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Max Loan Amount:</span>
                    <span className="font-semibold">$500,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Loan-to-Value:</span>
                    <span className="font-semibold">Up to 90%</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• Fixed & variable rates</li>
                    <li>• Tax-deductible interest</li>
                    <li>• Home improvements</li>
                    <li>• Debt consolidation</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Small Business Loans</CardTitle>
                <CardDescription className="text-base">Fuel your business growth with our commercial lending solutions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">6.50% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Max Loan Amount:</span>
                    <span className="font-semibold">$5,000,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Term Options:</span>
                    <span className="font-semibold">1-25 years</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• SBA loan programs</li>
                    <li>• Equipment financing</li>
                    <li>• Working capital loans</li>
                    <li>• Fast approval process</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary text-xl">Personal Credit Lines</CardTitle>
                <CardDescription className="text-base">Flexible credit when you need it most</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Starting Rate:</span>
                    <span className="font-semibold text-primary">7.99% APR</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Credit Limit:</span>
                    <span className="font-semibold">Up to $100,000</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Access:</span>
                    <span className="font-semibold">Online & ATM</span>
                  </div>
                  <ul className="text-sm text-muted-foreground mt-4 space-y-1">
                    <li>• No annual fees</li>
                    <li>• Interest-only payments</li>
                    <li>• Instant fund transfers</li>
                    <li>• Emergency access</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </StaggerChildren>

          <ScrollAnimation direction="up" delay={0.4}>
            <div className="text-center">
              <Button variant="banking" size="lg" asChild>
                <Link to="/contact">Apply for a Loan</Link>
              </Button>
            </div>
          </ScrollAnimation>
        </div>
      </section>

      {/* Investment Services */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <ScrollAnimation direction="up">
            <div className="text-center mb-16">
              <h2 className="text-4xl font-bold text-primary mb-4">Investment & Wealth Management</h2>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Build and protect your wealth with our expert investment guidance
              </p>
            </div>
          </ScrollAnimation>

          <StaggerChildren className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary">Portfolio Management</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Professional investment management tailored to your risk tolerance and financial goals.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary">Retirement Planning</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  IRAs, 401(k) rollovers, and comprehensive retirement strategies to secure your future.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="hover-lift">
              <CardHeader>
                <CardTitle className="text-primary">Financial Advisory</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  One-on-one guidance from certified financial planners to help you make informed decisions.
                </CardDescription>
              </CardContent>
            </Card>
          </StaggerChildren>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Services;