import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, GraduationCap, Briefcase, Target, Download } from "lucide-react";

const Profile = () => {
  const userProfile = {
    name: "John Kamau",
    email: "john.kamau@example.com",
    university: "University of Nairobi",
    degree: "Bachelor of Science in Computer Science",
    graduationYear: "2024",
    skills: ["JavaScript", "React", "Python", "SQL", "Git", "Problem Solving"],
    interests: ["Software Development", "Data Analysis", "AI & Machine Learning"],
    experience: [
      {
        title: "Intern Developer",
        company: "Tech Startup Kenya",
        period: "Jan 2024 - Jun 2024",
        description: "Built web applications using React and Node.js",
      },
    ],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto max-w-4xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-4">My Profile</h1>
            <p className="text-lg text-muted-foreground">
              Manage your academic info, skills, and career preferences
            </p>
          </div>

          {/* Profile Header */}
          <Card className="card-shadow mb-6">
            <CardContent className="pt-6">
              <div className="flex items-start gap-6">
                <Avatar className="h-24 w-24">
                  <AvatarImage src="" alt={userProfile.name} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                    {userProfile.name.split(" ").map(n => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold mb-1">{userProfile.name}</h2>
                  <p className="text-muted-foreground mb-4">{userProfile.email}</p>
                  <div className="flex gap-3">
                    <Button variant="default" className="btn-hover-lift">
                      Edit Profile
                    </Button>
                    <Button variant="outline" className="btn-hover-lift">
                      <Download className="mr-2 h-4 w-4" />
                      Export History
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Academic Information */}
          <Card className="card-shadow mb-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-primary" />
                <CardTitle>Academic Background</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">University</p>
                <p className="font-medium">{userProfile.university}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Degree</p>
                <p className="font-medium">{userProfile.degree}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Graduation Year</p>
                <p className="font-medium">{userProfile.graduationYear}</p>
              </div>
            </CardContent>
          </Card>

          {/* Skills */}
          <Card className="card-shadow mb-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                <CardTitle>Skills</CardTitle>
              </div>
              <CardDescription>Your current skill set</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {userProfile.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="text-sm py-1 px-3">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Career Interests */}
          <Card className="card-shadow mb-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                <CardTitle>Career Interests</CardTitle>
              </div>
              <CardDescription>Areas you're interested in exploring</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {userProfile.interests.map((interest) => (
                  <Badge key={interest} variant="outline" className="text-sm py-1 px-3">
                    {interest}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Experience */}
          <Card className="card-shadow">
            <CardHeader>
              <CardTitle>Experience</CardTitle>
              <CardDescription>Your work and internship history</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {userProfile.experience.map((exp, index) => (
                <div key={index} className="border-l-2 border-primary pl-4">
                  <h3 className="font-semibold">{exp.title}</h3>
                  <p className="text-sm text-muted-foreground">{exp.company}</p>
                  <p className="text-sm text-muted-foreground mb-2">{exp.period}</p>
                  <p className="text-sm">{exp.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Profile;
