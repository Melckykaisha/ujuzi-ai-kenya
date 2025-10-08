import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, Award, ExternalLink } from "lucide-react";

const Learning = () => {
  const [activeTab, setActiveTab] = useState("free");

  const freeResources = [
    {
      id: "1",
      title: "Web Development Fundamentals",
      provider: "Ajira Digital",
      duration: "6 weeks",
      level: "Beginner",
      skills: ["HTML", "CSS", "JavaScript"],
      description: "Learn the basics of web development with hands-on projects.",
    },
    {
      id: "2",
      title: "Google Digital Skills",
      provider: "Google Digital Skills Africa",
      duration: "4 weeks",
      level: "Beginner",
      skills: ["Digital Marketing", "SEO", "Analytics"],
      description: "Master digital marketing essentials for the modern workplace.",
    },
    {
      id: "3",
      title: "Python for Data Analysis",
      provider: "eMobilis",
      duration: "8 weeks",
      level: "Intermediate",
      skills: ["Python", "Pandas", "Data Visualization"],
      description: "Analyze data and create insights using Python programming.",
    },
  ];

  const paidResources = [
    {
      id: "1",
      title: "Full Stack Web Development",
      provider: "Coursera",
      price: "KSh 12,500",
      duration: "12 weeks",
      level: "Intermediate",
      skills: ["React", "Node.js", "MongoDB", "REST APIs"],
      description: "Become a full-stack developer with this comprehensive course.",
    },
    {
      id: "2",
      title: "Professional UX Design",
      provider: "Udemy",
      price: "KSh 8,500",
      duration: "10 weeks",
      level: "Beginner",
      skills: ["Figma", "User Research", "Prototyping", "UI Design"],
      description: "Design beautiful and user-friendly digital products.",
    },
    {
      id: "3",
      title: "Data Science Career Track",
      provider: "DataCamp",
      price: "KSh 25,000",
      duration: "24 weeks",
      level: "Advanced",
      skills: ["Python", "Machine Learning", "SQL", "Statistics"],
      description: "Launch your career in data science with industry projects.",
    },
  ];

  const localTraining = [
    {
      id: "1",
      title: "Mobile App Development Bootcamp",
      provider: "Moringa School",
      location: "Nairobi",
      price: "KSh 180,000",
      duration: "15 weeks",
      level: "Intensive",
      skills: ["React Native", "Flutter", "Mobile UI", "APIs"],
      description: "Full-time intensive bootcamp with job placement support.",
    },
    {
      id: "2",
      title: "Digital Marketing Certification",
      provider: "Strathmore Business School",
      location: "Nairobi",
      price: "KSh 65,000",
      duration: "8 weeks",
      level: "Professional",
      skills: ["Marketing Strategy", "Social Media", "Content", "Analytics"],
      description: "Professional certification recognized by Kenyan employers.",
    },
  ];

  const renderCourseCard = (course: any, showPrice = false) => (
    <Card key={course.id} className="card-shadow hover:card-shadow-hover transition-all">
      <CardHeader>
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <CardTitle className="text-lg mb-1">{course.title}</CardTitle>
            <CardDescription>{course.provider}</CardDescription>
          </div>
          <Badge>{course.level}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{course.description}</p>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span>{course.duration}</span>
          </div>
          {showPrice && course.price && (
            <div className="flex items-center gap-1 font-semibold text-primary">
              <span>{course.price}</span>
            </div>
          )}
          {course.location && (
            <div className="text-muted-foreground">
              📍 {course.location}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm font-medium mb-2">What you'll learn:</p>
          <div className="flex flex-wrap gap-2">
            {course.skills.map((skill: string) => (
              <Badge key={skill} variant="outline">
                {skill}
              </Badge>
            ))}
          </div>
        </div>

        <Button className="w-full btn-hover-lift">
          View Details <ExternalLink className="ml-2 h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-4">Learning Resources</h1>
            <p className="text-lg text-muted-foreground">
              Upskill with courses and training programs tailored for Kenyan professionals
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="free">Free Courses</TabsTrigger>
              <TabsTrigger value="paid">Paid Online</TabsTrigger>
              <TabsTrigger value="local">Local Training</TabsTrigger>
            </TabsList>

            <TabsContent value="free" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {freeResources.map((course) => renderCourseCard(course))}
              </div>
            </TabsContent>

            <TabsContent value="paid" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {paidResources.map((course) => renderCourseCard(course, true))}
              </div>
            </TabsContent>

            <TabsContent value="local" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {localTraining.map((course) => renderCourseCard(course, true))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Learning;
