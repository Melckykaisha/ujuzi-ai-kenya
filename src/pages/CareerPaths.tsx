import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, TrendingUp, DollarSign, Users } from "lucide-react";

const CareerPaths = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const careers = [
    {
      id: "1",
      title: "Software Developer",
      category: "Technology",
      demand: "High",
      salary: "KSh 80,000 - 150,000",
      skills: ["JavaScript", "React", "Node.js", "Git"],
      growth: "+25%",
    },
    {
      id: "2",
      title: "Data Analyst",
      category: "Technology",
      demand: "High",
      salary: "KSh 60,000 - 120,000",
      skills: ["Python", "SQL", "Excel", "Power BI"],
      growth: "+30%",
    },
    {
      id: "3",
      title: "Digital Marketing Specialist",
      category: "Marketing",
      demand: "Medium",
      salary: "KSh 45,000 - 90,000",
      skills: ["SEO", "Social Media", "Analytics", "Content Creation"],
      growth: "+20%",
    },
    {
      id: "4",
      title: "UI/UX Designer",
      category: "Design",
      demand: "Medium",
      salary: "KSh 50,000 - 100,000",
      skills: ["Figma", "Adobe XD", "User Research", "Prototyping"],
      growth: "+22%",
    },
    {
      id: "5",
      title: "Business Analyst",
      category: "Business",
      demand: "High",
      salary: "KSh 70,000 - 130,000",
      skills: ["Data Analysis", "Requirements Gathering", "SQL", "Process Mapping"],
      growth: "+18%",
    },
    {
      id: "6",
      title: "Mobile App Developer",
      category: "Technology",
      demand: "High",
      salary: "KSh 85,000 - 160,000",
      skills: ["React Native", "Flutter", "iOS", "Android"],
      growth: "+28%",
    },
  ];

  const filteredCareers = careers.filter(
    (career) =>
      career.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      career.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      career.skills.some((skill) => skill.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-4">Explore Career Paths</h1>
            <p className="text-lg text-muted-foreground">
              Discover high-demand careers in Kenya's growing economy
            </p>
          </div>

          {/* Search Bar */}
          <div className="mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search careers, skills, or categories..."
                className="pl-10 h-12"
              />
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
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <span className="font-medium">{career.salary}/month</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="h-4 w-4 text-secondary" />
                      <span>Job growth: {career.growth} annually</span>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-2">Key Skills:</p>
                    <div className="flex flex-wrap gap-2">
                      {career.skills.map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <Button className="w-full btn-hover-lift">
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
    </div>
  );
};

export default CareerPaths;
