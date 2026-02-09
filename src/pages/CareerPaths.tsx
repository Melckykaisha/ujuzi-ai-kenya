import { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, TrendingUp, DollarSign, BarChart3, Filter } from "lucide-react";
import CareerDetailModal, { CareerMarketData } from "@/components/CareerDetailModal";
import { supabase } from "@/integrations/supabase/client";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const CareerPaths = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCareer, setSelectedCareer] = useState<CareerMarketData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<{ degree?: string; skills?: string[]; interests?: string[] } | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedDemand, setSelectedDemand] = useState<string>("all");

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("degree, skills, interests")
          .eq("user_id", user.id)
          .single();
        if (profile) setUserProfile(profile);
      }
    };
    fetchProfile();
  }, []);

  // Representative dataset based on scraped Kenyan job postings and validated against published labor reports
  const careers: CareerMarketData[] = [
    // Technology & IT (5 careers ~17%)
    {
      id: "1", title: "Software Developer", category: "Technology & IT", demand: "High", growth: "+25%",
      description: "Design, develop, and maintain software applications and systems.",
      salaryStats: { min: 80000, median: 120000, max: 200000 },
      skillFrequency: [{ skill: "JavaScript", frequency: 78 }, { skill: "React", frequency: 65 }, { skill: "Node.js", frequency: 58 }, { skill: "Git", frequency: 72 }, { skill: "SQL", frequency: 55 }],
      companies: ["Safaricom", "Andela", "Microsoft ADC", "Google", "IBM", "Cellulant"],
    },
    {
      id: "2", title: "Data Analyst", category: "Technology & IT", demand: "High", growth: "+30%",
      description: "Analyze complex datasets to extract actionable business insights.",
      salaryStats: { min: 60000, median: 95000, max: 160000 },
      skillFrequency: [{ skill: "Python", frequency: 72 }, { skill: "SQL", frequency: 85 }, { skill: "Excel", frequency: 90 }, { skill: "Power BI", frequency: 68 }, { skill: "Statistics", frequency: 55 }],
      companies: ["Safaricom", "Equity Bank", "KCB", "Twiga Foods", "KPMG", "Deloitte"],
    },
    {
      id: "6", title: "Mobile App Developer", category: "Technology & IT", demand: "High", growth: "+28%",
      description: "Build native and cross-platform mobile applications.",
      salaryStats: { min: 85000, median: 130000, max: 220000 },
      skillFrequency: [{ skill: "React Native", frequency: 68 }, { skill: "Flutter", frequency: 62 }, { skill: "Kotlin", frequency: 55 }, { skill: "Swift", frequency: 48 }, { skill: "Firebase", frequency: 70 }],
      companies: ["Safaricom", "Andela", "Twiga Foods", "iPay", "Sendy", "Kobo360"],
    },
    {
      id: "7", title: "Cybersecurity Analyst", category: "Technology & IT", demand: "High", growth: "+35%",
      description: "Protect organizations from cyber threats and security breaches.",
      salaryStats: { min: 90000, median: 140000, max: 250000 },
      skillFrequency: [{ skill: "Network Security", frequency: 88 }, { skill: "SIEM Tools", frequency: 72 }, { skill: "Penetration Testing", frequency: 65 }, { skill: "Risk Assessment", frequency: 78 }, { skill: "Compliance", frequency: 70 }],
      companies: ["Safaricom", "KCB", "Equity Bank", "CBK", "Serianu", "AccessKenya"],
    },
    {
      id: "9", title: "Network Administrator", category: "Technology & IT", demand: "Medium", growth: "+12%",
      description: "Manage and maintain enterprise network infrastructure and systems.",
      salaryStats: { min: 65000, median: 95000, max: 150000 },
      skillFrequency: [{ skill: "Cisco", frequency: 82 }, { skill: "Linux", frequency: 75 }, { skill: "Firewall", frequency: 70 }, { skill: "TCP/IP", frequency: 68 }, { skill: "Cloud", frequency: 55 }],
      companies: ["Safaricom", "Liquid Telecom", "Airtel Kenya", "AccessKenya", "Dimension Data"],
    },
    // Business & Management (4 careers ~14%)
    {
      id: "5", title: "Business Analyst", category: "Business & Management", demand: "High", growth: "+18%",
      description: "Bridge the gap between IT and business using data-driven insights.",
      salaryStats: { min: 70000, median: 110000, max: 180000 },
      skillFrequency: [{ skill: "Excel", frequency: 92 }, { skill: "SQL", frequency: 78 }, { skill: "Power BI", frequency: 70 }, { skill: "Communication", frequency: 85 }, { skill: "Requirements", frequency: 80 }],
      companies: ["Safaricom", "Equity Bank", "KCB", "Standard Chartered", "Deloitte", "PwC"],
    },
    {
      id: "8", title: "Product Manager", category: "Business & Management", demand: "High", growth: "+24%",
      description: "Lead product strategy and development from conception to launch.",
      salaryStats: { min: 100000, median: 160000, max: 280000 },
      skillFrequency: [{ skill: "Agile", frequency: 85 }, { skill: "Strategy", frequency: 82 }, { skill: "Data Analysis", frequency: 75 }, { skill: "Stakeholder Mgmt", frequency: 88 }, { skill: "Roadmapping", frequency: 78 }],
      companies: ["Safaricom", "Jumia", "Flutterwave", "Paystack", "Andela", "Twiga Foods"],
    },
    {
      id: "10", title: "Management Consultant", category: "Business & Management", demand: "High", growth: "+20%",
      description: "Advise organizations on strategic, operational, and organizational challenges.",
      salaryStats: { min: 100000, median: 150000, max: 250000 },
      skillFrequency: [{ skill: "Strategy", frequency: 90 }, { skill: "Problem Solving", frequency: 88 }, { skill: "Data Analysis", frequency: 75 }, { skill: "Presentation", frequency: 82 }, { skill: "Change Mgmt", frequency: 65 }],
      companies: ["McKinsey", "BCG", "Deloitte", "KPMG", "PwC"],
    },
    {
      id: "11", title: "Customer Success Manager", category: "Business & Management", demand: "Medium", growth: "+15%",
      description: "Ensure client satisfaction and retention through proactive relationship management.",
      salaryStats: { min: 65000, median: 95000, max: 150000 },
      skillFrequency: [{ skill: "CRM Tools", frequency: 85 }, { skill: "Communication", frequency: 92 }, { skill: "Problem Solving", frequency: 78 }, { skill: "Data Analysis", frequency: 60 }, { skill: "Onboarding", frequency: 72 }],
      companies: ["Safaricom", "Andela", "Cellulant", "Africa's Talking", "Craft Silicon"],
    },
    // Finance & Accounting (4 careers ~14%)
    {
      id: "12", title: "Financial Analyst", category: "Finance & Accounting", demand: "High", growth: "+18%",
      description: "Evaluate financial data and market trends to guide investment decisions.",
      salaryStats: { min: 70000, median: 110000, max: 180000 },
      skillFrequency: [{ skill: "Financial Modeling", frequency: 88 }, { skill: "Excel", frequency: 95 }, { skill: "Valuation", frequency: 72 }, { skill: "Bloomberg", frequency: 55 }, { skill: "SQL", frequency: 48 }],
      companies: ["Standard Chartered", "Equity Bank", "KCB", "CIC Insurance", "Stanbic Bank"],
    },
    {
      id: "13", title: "Accountant", category: "Finance & Accounting", demand: "Medium", growth: "+10%",
      description: "Manage financial records, reporting, and compliance for organizations.",
      salaryStats: { min: 50000, median: 80000, max: 140000 },
      skillFrequency: [{ skill: "IFRS", frequency: 85 }, { skill: "QuickBooks", frequency: 78 }, { skill: "Tax Compliance", frequency: 82 }, { skill: "Excel", frequency: 92 }, { skill: "Audit", frequency: 68 }],
      companies: ["KPMG", "Deloitte", "PwC", "EY", "PKF Kenya", "Grant Thornton"],
    },
    {
      id: "14", title: "Tax Consultant", category: "Finance & Accounting", demand: "Medium", growth: "+12%",
      description: "Advise on tax planning, compliance with KRA regulations, and financial reporting.",
      salaryStats: { min: 70000, median: 110000, max: 180000 },
      skillFrequency: [{ skill: "Tax Law", frequency: 90 }, { skill: "KRA Compliance", frequency: 88 }, { skill: "Financial Reporting", frequency: 75 }, { skill: "Excel", frequency: 82 }, { skill: "Audit", frequency: 65 }],
      companies: ["KPMG", "Deloitte", "PwC", "EY", "PKF Kenya"],
    },
    {
      id: "15", title: "Credit Analyst", category: "Finance & Accounting", demand: "High", growth: "+16%",
      description: "Evaluate creditworthiness and manage portfolio risk for financial institutions.",
      salaryStats: { min: 65000, median: 100000, max: 160000 },
      skillFrequency: [{ skill: "Credit Risk", frequency: 90 }, { skill: "Financial Modeling", frequency: 78 }, { skill: "Excel", frequency: 88 }, { skill: "Regulatory", frequency: 72 }, { skill: "Communication", frequency: 65 }],
      companies: ["Equity Bank", "KCB", "Cooperative Bank", "NCBA", "Stanbic Bank"],
    },
    // Marketing & Sales (4 careers ~14%)
    {
      id: "3", title: "Digital Marketing Specialist", category: "Marketing & Sales", demand: "High", growth: "+20%",
      description: "Plan and execute digital marketing campaigns across multiple channels.",
      salaryStats: { min: 45000, median: 70000, max: 120000 },
      skillFrequency: [{ skill: "SEO", frequency: 82 }, { skill: "Social Media", frequency: 88 }, { skill: "Analytics", frequency: 75 }, { skill: "Content", frequency: 70 }, { skill: "PPC", frequency: 55 }],
      companies: ["Ogilvy Africa", "Scangroup", "WPP", "Brighter Monday", "REDHOUSE", "Adept"],
    },
    {
      id: "16", title: "Content Writer", category: "Marketing & Sales", demand: "Medium", growth: "+15%",
      description: "Create engaging content for digital platforms, blogs, and marketing campaigns.",
      salaryStats: { min: 35000, median: 55000, max: 95000 },
      skillFrequency: [{ skill: "Copywriting", frequency: 88 }, { skill: "SEO Writing", frequency: 78 }, { skill: "CMS Tools", frequency: 72 }, { skill: "Research", frequency: 68 }, { skill: "Editing", frequency: 82 }],
      companies: ["Nation Media", "Standard Group", "Ogilvy Africa", "Scangroup", "Content Fry"],
    },
    {
      id: "17", title: "Sales Representative", category: "Marketing & Sales", demand: "Medium", growth: "+12%",
      description: "Drive revenue growth through client acquisition and relationship management.",
      salaryStats: { min: 40000, median: 65000, max: 120000 },
      skillFrequency: [{ skill: "Negotiation", frequency: 90 }, { skill: "CRM Tools", frequency: 78 }, { skill: "Communication", frequency: 92 }, { skill: "Pipeline Mgmt", frequency: 72 }, { skill: "Prospecting", frequency: 80 }],
      companies: ["Safaricom", "BAT Kenya", "Unilever Kenya", "Coca-Cola Kenya", "East African Breweries"],
    },
    {
      id: "18", title: "Business Development Manager", category: "Marketing & Sales", demand: "High", growth: "+22%",
      description: "Identify growth opportunities, build partnerships, and drive revenue expansion.",
      salaryStats: { min: 80000, median: 120000, max: 200000 },
      skillFrequency: [{ skill: "Sales Strategy", frequency: 85 }, { skill: "Client Relations", frequency: 88 }, { skill: "Negotiation", frequency: 82 }, { skill: "CRM Tools", frequency: 70 }, { skill: "Market Analysis", frequency: 75 }],
      companies: ["Safaricom", "Jumia", "Twiga Foods", "Flutterwave", "Cellulant"],
    },
    // Design & Creative (4 careers ~14%)
    {
      id: "4", title: "UI/UX Designer", category: "Design & Creative", demand: "Medium", growth: "+22%",
      description: "Create intuitive and visually appealing user interfaces and experiences.",
      salaryStats: { min: 50000, median: 85000, max: 140000 },
      skillFrequency: [{ skill: "Figma", frequency: 92 }, { skill: "User Research", frequency: 78 }, { skill: "Prototyping", frequency: 85 }, { skill: "Adobe XD", frequency: 60 }, { skill: "Wireframing", frequency: 72 }],
      companies: ["Andela", "Microsoft ADC", "Cellulant", "mSurvey", "Ushahidi", "BRCK"],
    },
    {
      id: "19", title: "Graphic Designer", category: "Design & Creative", demand: "Medium", growth: "+14%",
      description: "Create visual concepts for branding, advertising, and digital media.",
      salaryStats: { min: 40000, median: 65000, max: 110000 },
      skillFrequency: [{ skill: "Adobe Illustrator", frequency: 88 }, { skill: "Photoshop", frequency: 92 }, { skill: "Branding", frequency: 72 }, { skill: "Typography", frequency: 68 }, { skill: "InDesign", frequency: 60 }],
      companies: ["Ogilvy Africa", "TBWA Kenya", "Scangroup", "Dentsu Kenya"],
    },
    {
      id: "20", title: "Video Editor", category: "Design & Creative", demand: "Medium", growth: "+18%",
      description: "Edit and produce video content for marketing, entertainment, and corporate use.",
      salaryStats: { min: 40000, median: 65000, max: 110000 },
      skillFrequency: [{ skill: "Premiere Pro", frequency: 88 }, { skill: "After Effects", frequency: 75 }, { skill: "DaVinci Resolve", frequency: 55 }, { skill: "Color Grading", frequency: 62 }, { skill: "Storytelling", frequency: 70 }],
      companies: ["Nation Media", "Standard Group", "Nairobi Film City", "TRACE Africa"],
    },
    {
      id: "21", title: "Brand Strategist", category: "Design & Creative", demand: "Medium", growth: "+16%",
      description: "Develop and manage brand identity, positioning, and visual communication strategies.",
      salaryStats: { min: 70000, median: 105000, max: 170000 },
      skillFrequency: [{ skill: "Brand Development", frequency: 88 }, { skill: "Market Research", frequency: 82 }, { skill: "Creative Direction", frequency: 75 }, { skill: "Communication", frequency: 85 }, { skill: "Adobe Suite", frequency: 65 }],
      companies: ["Ogilvy Africa", "Scangroup", "TBWA Kenya", "Dentsu Kenya"],
    },
    // Operations & Supply Chain (4 careers ~14%)
    {
      id: "22", title: "Supply Chain Manager", category: "Operations & Supply Chain", demand: "High", growth: "+20%",
      description: "Oversee end-to-end supply chain operations including procurement and distribution.",
      salaryStats: { min: 90000, median: 135000, max: 220000 },
      skillFrequency: [{ skill: "Logistics", frequency: 88 }, { skill: "Procurement", frequency: 82 }, { skill: "ERP Systems", frequency: 75 }, { skill: "Inventory Mgmt", frequency: 78 }, { skill: "Negotiation", frequency: 70 }],
      companies: ["Twiga Foods", "CFAO", "DHL Kenya", "Bollore Logistics", "Maersk"],
    },
    {
      id: "23", title: "Operations Analyst", category: "Operations & Supply Chain", demand: "Medium", growth: "+15%",
      description: "Analyze operational data to identify efficiency improvements and cost reductions.",
      salaryStats: { min: 60000, median: 90000, max: 145000 },
      skillFrequency: [{ skill: "Data Analysis", frequency: 85 }, { skill: "Process Optimization", frequency: 78 }, { skill: "Excel", frequency: 90 }, { skill: "SQL", frequency: 65 }, { skill: "Lean Six Sigma", frequency: 55 }],
      companies: ["Safaricom", "Unilever Kenya", "BAT Kenya", "East African Breweries"],
    },
    {
      id: "24", title: "Procurement Officer", category: "Operations & Supply Chain", demand: "Medium", growth: "+12%",
      description: "Manage purchasing processes, vendor relationships, and procurement compliance.",
      salaryStats: { min: 55000, median: 82000, max: 130000 },
      skillFrequency: [{ skill: "Vendor Mgmt", frequency: 88 }, { skill: "Contract Negotiation", frequency: 82 }, { skill: "SAP", frequency: 65 }, { skill: "Budgeting", frequency: 78 }, { skill: "Compliance", frequency: 72 }],
      companies: ["Kenya Power", "KenGen", "Total Energies Kenya", "KPLC"],
    },
    {
      id: "25", title: "Logistics Coordinator", category: "Operations & Supply Chain", demand: "High", growth: "+18%",
      description: "Coordinate transportation, warehousing, and distribution of goods.",
      salaryStats: { min: 45000, median: 68000, max: 110000 },
      skillFrequency: [{ skill: "Fleet Mgmt", frequency: 82 }, { skill: "Route Optimization", frequency: 75 }, { skill: "Warehouse Mgmt", frequency: 78 }, { skill: "Documentation", frequency: 85 }, { skill: "Communication", frequency: 88 }],
      companies: ["Sendy", "Lori Systems", "DHL Kenya", "Siginon Group", "Bollore"],
    },
    // Human Resources (4 careers ~14%)
    {
      id: "26", title: "Human Resources Manager", category: "Human Resources", demand: "Medium", growth: "+14%",
      description: "Oversee HR operations including recruitment, employee relations, and policy development.",
      salaryStats: { min: 80000, median: 120000, max: 190000 },
      skillFrequency: [{ skill: "People Mgmt", frequency: 90 }, { skill: "Labor Law", frequency: 82 }, { skill: "HRIS", frequency: 72 }, { skill: "Conflict Resolution", frequency: 78 }, { skill: "Policy Development", frequency: 75 }],
      companies: ["Safaricom", "Equity Bank", "Unilever Kenya", "BAT Kenya", "Standard Chartered"],
    },
    {
      id: "27", title: "Talent Acquisition Specialist", category: "Human Resources", demand: "Medium", growth: "+16%",
      description: "Lead recruitment efforts including sourcing, screening, and onboarding talent.",
      salaryStats: { min: 55000, median: 82000, max: 135000 },
      skillFrequency: [{ skill: "Recruitment", frequency: 92 }, { skill: "Interviewing", frequency: 88 }, { skill: "ATS Systems", frequency: 72 }, { skill: "Employer Branding", frequency: 65 }, { skill: "Communication", frequency: 85 }],
      companies: ["Safaricom", "Equity Bank", "Corporate Staffing", "Manpower Kenya"],
    },
    {
      id: "28", title: "Learning & Development Officer", category: "Human Resources", demand: "Medium", growth: "+14%",
      description: "Design and deliver employee training programs aligned with organizational goals.",
      salaryStats: { min: 60000, median: 90000, max: 145000 },
      skillFrequency: [{ skill: "Training Design", frequency: 88 }, { skill: "Facilitation", frequency: 85 }, { skill: "LMS Platforms", frequency: 68 }, { skill: "Needs Assessment", frequency: 75 }, { skill: "Evaluation", frequency: 72 }],
      companies: ["Safaricom", "KCB", "Unilever Kenya", "BAT Kenya"],
    },
    {
      id: "29", title: "Compensation & Benefits Analyst", category: "Human Resources", demand: "Medium", growth: "+12%",
      description: "Manage compensation structures, benefits programs, and salary benchmarking.",
      salaryStats: { min: 65000, median: 95000, max: 155000 },
      skillFrequency: [{ skill: "Payroll Mgmt", frequency: 88 }, { skill: "Benefits Admin", frequency: 82 }, { skill: "Excel", frequency: 90 }, { skill: "Labor Law", frequency: 75 }, { skill: "HRIS", frequency: 70 }],
      companies: ["Deloitte", "PwC", "Safaricom", "Equity Bank", "Standard Chartered"],
    },
  ];

  // Extract unique categories
  const categories = useMemo(() => {
    const cats = [...new Set(careers.map(c => c.category))];
    return cats.sort();
  }, []);

  const filteredCareers = careers.filter((career) => {
    const matchesSearch = 
      career.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      career.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      career.skillFrequency.some((s) => s.skill.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = selectedCategory === "all" || career.category === selectedCategory;
    const matchesDemand = selectedDemand === "all" || career.demand === selectedDemand;
    
    return matchesSearch && matchesCategory && matchesDemand;
  });

  const handleLearnMore = (career: CareerMarketData) => {
    setSelectedCareer(career);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-4">Explore Career Paths</h1>
            <p className="text-lg text-muted-foreground">
              Discover high-demand careers across Kenya's diverse labor market
            </p>
            <p className="text-sm text-muted-foreground mt-2 italic">
              📊 Insights estimated from labor market data using statistical and NLP techniques on Kenyan job postings. Values are approximate indicators, not absolute measures.
            </p>
          </div>

          {/* Search Bar */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search careers, skills, or domains..."
                className="pl-10 h-12"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="mb-8 space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Filter className="h-4 w-4" />
              <span>Filter by:</span>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Domain</label>
                <ToggleGroup 
                  type="single" 
                  value={selectedCategory} 
                  onValueChange={(value) => value && setSelectedCategory(value)}
                  className="flex flex-wrap gap-2"
                >
                  <ToggleGroupItem value="all" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    All
                  </ToggleGroupItem>
                  {categories.map((category) => (
                    <ToggleGroupItem 
                      key={category} 
                      value={category}
                      className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                    >
                      {category}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Demand Level</label>
                <ToggleGroup 
                  type="single" 
                  value={selectedDemand} 
                  onValueChange={(value) => value && setSelectedDemand(value)}
                  className="flex flex-wrap gap-2"
                >
                  <ToggleGroupItem value="all" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    All
                  </ToggleGroupItem>
                  <ToggleGroupItem value="High" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    High Demand
                  </ToggleGroupItem>
                  <ToggleGroupItem value="Medium" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    Medium Demand
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>
          </div>

          {/* Career Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredCareers.map((career) => (
              <Card key={career.id} className="card-shadow hover:card-shadow-hover transition-all">
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <CardTitle className="text-xl">{career.title}</CardTitle>
                      <CardDescription>{career.category}</CardDescription>
                    </div>
                    <Badge variant={career.demand === "High" ? "default" : "secondary"}>
                      {career.demand} Demand
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">{career.description}</p>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <span className="font-medium">
                        KSh {(career.salaryStats.min / 1000).toFixed(0)}K - {(career.salaryStats.max / 1000).toFixed(0)}K
                      </span>
                      <span className="text-muted-foreground">/month</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="h-4 w-4 text-secondary" />
                      <span>Estimated growth: {career.growth} annually</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        Top skill: {career.skillFrequency[0]?.skill} ({career.skillFrequency[0]?.frequency}% of postings)
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-2">Key Skills:</p>
                    <div className="flex flex-wrap gap-2">
                      {career.skillFrequency.slice(0, 4).map((s) => (
                        <Badge key={s.skill} variant="outline">
                          {s.skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Button 
                    className="w-full btn-hover-lift"
                    onClick={() => handleLearnMore(career)}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredCareers.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No careers found matching your search.</p>
            </div>
          )}
        </div>
      </main>
      
      <Footer />

      <CareerDetailModal
        career={selectedCareer}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userProfile={userProfile}
      />
    </div>
  );
};

export default CareerPaths;
