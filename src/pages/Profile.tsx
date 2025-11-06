import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, GraduationCap, Briefcase, Target, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<{
    name: string;
    email: string;
    university: string;
    degree: string;
    graduationYear: string;
    gpa?: string;
    skills: string[];
    interests: string[];
    careerGoal: string;
    targetIndustry: string;
    timeframe: string;
    workExperiences?: Array<{
      id: string;
      companyName: string;
      jobTitle: string;
      startDate: string;
      endDate?: string;
      description?: string;
    }>;
  } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          navigate("/landing");
          return;
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .single();

        if (error) throw error;

        if (data) {
          // Fetch work experiences
          const { data: experiences } = await supabase
            .from("work_experiences")
            .select("*")
            .eq("user_id", user.id)
            .order("start_date", { ascending: false });

          setUserProfile({
            name: data.full_name,
            email: data.email || user.email || "",
            university: data.university,
            degree: data.degree,
            graduationYear: data.graduation_year,
            gpa: data.gpa || undefined,
            skills: data.skills,
            interests: data.interests,
            careerGoal: data.career_goal,
            targetIndustry: data.target_industry,
            timeframe: data.timeframe,
            workExperiences: experiences?.map(exp => ({
              id: exp.id,
              companyName: exp.company_name,
              jobTitle: exp.job_title,
              startDate: exp.start_date,
              endDate: exp.end_date || undefined,
              description: exp.description || undefined,
            })) || [],
          });
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        toast({
          title: "Error",
          description: "Failed to load profile data",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate, toast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="pt-24 pb-8 px-4 flex-grow flex items-center justify-center">
          <p className="text-muted-foreground">Loading profile...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="pt-24 pb-8 px-4 flex-grow flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">No profile found</p>
            <Button onClick={() => navigate("/profile-builder")}>Create Profile</Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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
              {userProfile.gpa && (
                <div>
                  <p className="text-sm text-muted-foreground">GPA</p>
                  <p className="font-medium">{userProfile.gpa}</p>
                </div>
              )}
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

          {/* Work Experience - Only show if user has added experiences */}
          {userProfile.workExperiences && userProfile.workExperiences.length > 0 && (
            <Card className="card-shadow mb-6">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-primary" />
                  <CardTitle>Work Experience</CardTitle>
                </div>
                <CardDescription>Professional background</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {userProfile.workExperiences.map((exp) => (
                  <div key={exp.id} className="border-l-2 border-primary pl-4">
                    <h4 className="font-semibold">{exp.jobTitle}</h4>
                    <p className="text-sm text-muted-foreground">{exp.companyName}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {exp.startDate} - {exp.endDate || "Present"}
                    </p>
                    {exp.description && (
                      <p className="text-sm mt-2">{exp.description}</p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Career Goals */}
          <Card className="card-shadow">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                <CardTitle>Career Goals</CardTitle>
              </div>
              <CardDescription>Your professional objectives</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Career Goal</p>
                <p className="font-medium">{userProfile.careerGoal}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Target Industry</p>
                <p className="font-medium">{userProfile.targetIndustry}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Timeframe</p>
                <p className="font-medium">{userProfile.timeframe}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Profile;
