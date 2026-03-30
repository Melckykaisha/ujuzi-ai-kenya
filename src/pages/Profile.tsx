import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { User, GraduationCap, Briefcase, Target, Download, X } from "lucide-react";
import SkillInput, { SkillWithProficiency } from "@/components/SkillInput";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<{
    name: string;
    email: string;
    university: string;
    degree: string;
    graduationYear: string;
    gpa?: string;
    skills: string[];
    skillsWithProficiency: SkillWithProficiency[];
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
            skillsWithProficiency: (data.skills_with_proficiency as SkillWithProficiency[] || []),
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

  const handleExportHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch conversations with messages
      const { data: conversations } = await supabase
        .from("conversations")
        .select("id, title, created_at, expires_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const conversationsWithMessages = await Promise.all(
        (conversations || []).map(async (conv) => {
          const { data: messages } = await supabase
            .from("conversation_messages")
            .select("sender, message_text, created_at")
            .eq("conversation_id", conv.id)
            .order("created_at", { ascending: true });
          return { ...conv, messages: messages || [] };
        })
      );

      const exportData = {
        exported_at: new Date().toISOString(),
        profile: userProfile,
        conversations: conversationsWithMessages,
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ujuzi-history-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({ title: "Exported", description: "Your profile and conversation history has been downloaded." });
    } catch (error) {
      console.error("Export error:", error);
      toast({ title: "Export failed", description: "Could not export your history.", variant: "destructive" });
    }
  };

  const handleEditClick = () => {
    if (userProfile) {
      setEditData({
        university: userProfile.university,
        degree: userProfile.degree,
        graduationYear: userProfile.graduationYear,
        gpa: userProfile.gpa || "",
        skills: [...userProfile.skills],
        skillsWithProficiency: [...userProfile.skillsWithProficiency],
        interests: [...userProfile.interests],
        careerGoal: userProfile.careerGoal,
        targetIndustry: userProfile.targetIndustry,
        timeframe: userProfile.timeframe,
        workExperiences: [...(userProfile.workExperiences || [])],
        newSkill: "",
        newInterest: "",
      });
      setIsEditDialogOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!editData) return;
    
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("No user found");

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          university: editData.university,
          degree: editData.degree,
          graduation_year: editData.graduationYear,
          gpa: editData.gpa || null,
          skills: editData.skillsWithProficiency.map((s: SkillWithProficiency) => s.name),
          skills_with_proficiency: editData.skillsWithProficiency,
          interests: editData.interests,
          career_goal: editData.careerGoal,
          target_industry: editData.targetIndustry,
          timeframe: editData.timeframe,
        })
        .eq("user_id", user.id);

      if (profileError) throw profileError;

      // Update work experiences
      const existingIds = editData.workExperiences.filter((exp: any) => exp.id).map((exp: any) => exp.id);
      
      // Delete removed experiences
      const originalIds = userProfile?.workExperiences?.map(exp => exp.id) || [];
      const deletedIds = originalIds.filter(id => !existingIds.includes(id));
      
      if (deletedIds.length > 0) {
        await supabase.from("work_experiences").delete().in("id", deletedIds);
      }

      // Update/Insert experiences
      for (const exp of editData.workExperiences) {
        if (exp.id) {
          await supabase
            .from("work_experiences")
            .update({
              company_name: exp.companyName,
              job_title: exp.jobTitle,
              start_date: exp.startDate,
              end_date: exp.endDate || null,
              description: exp.description || null,
            })
            .eq("id", exp.id);
        } else {
          await supabase.from("work_experiences").insert({
            user_id: user.id,
            company_name: exp.companyName,
            job_title: exp.jobTitle,
            start_date: exp.startDate,
            end_date: exp.endDate || null,
            description: exp.description || null,
          });
        }
      }

      // Refresh profile data
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;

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
        skillsWithProficiency: (data.skills_with_proficiency as SkillWithProficiency[] || []),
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

      setIsEditDialogOpen(false);
      supabase.rpc("log_activity", { _action: "profile_updated", _details: "Profile updated via edit dialog" });
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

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
                    <Button variant="default" className="btn-hover-lift" onClick={handleEditClick}>
                      Edit Profile
                    </Button>
                    <Button variant="outline" className="btn-hover-lift" onClick={handleExportHistory}>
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
                {userProfile.skillsWithProficiency.length > 0 ? (
                  userProfile.skillsWithProficiency.map((skill) => (
                    <Badge
                      key={skill.name}
                      variant="outline"
                      className={`text-sm py-1.5 px-3 ${
                        skill.proficiency === "advanced"
                          ? "bg-emerald-500/20 text-emerald-700 border-emerald-500/30"
                          : skill.proficiency === "intermediate"
                          ? "bg-blue-500/20 text-blue-700 border-blue-500/30"
                          : "bg-amber-500/20 text-amber-700 border-amber-500/30"
                      }`}
                    >
                      {skill.name}
                      <span className="ml-1 text-xs opacity-75">
                        • {skill.proficiency.charAt(0).toUpperCase() + skill.proficiency.slice(1)}
                      </span>
                    </Badge>
                  ))
                ) : (
                  userProfile.skills.map((skill) => (
                    <Badge key={skill} variant="secondary" className="text-sm py-1 px-3">
                      {skill}
                    </Badge>
                  ))
                )}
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

      {/* Edit Profile Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your profile information below</DialogDescription>
          </DialogHeader>

          {editData && (
            <div className="space-y-6 py-4">
              {/* Academic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  Academic Background
                </h3>
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="university">University</Label>
                    <Input
                      id="university"
                      value={editData.university}
                      onChange={(e) => setEditData({ ...editData, university: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="degree">Degree</Label>
                    <Input
                      id="degree"
                      value={editData.degree}
                      onChange={(e) => setEditData({ ...editData, degree: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="graduationYear">Graduation Year</Label>
                      <Input
                        id="graduationYear"
                        value={editData.graduationYear}
                        onChange={(e) => setEditData({ ...editData, graduationYear: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="gpa">GPA (Optional)</Label>
                      <Input
                        id="gpa"
                        value={editData.gpa}
                        onChange={(e) => setEditData({ ...editData, gpa: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Skills
                </h3>
                <SkillInput
                  skills={editData.skillsWithProficiency}
                  onSkillsChange={(newSkills) => setEditData({ ...editData, skillsWithProficiency: newSkills })}
                  minSkills={3}
                />
              </div>

              {/* Interests */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-primary" />
                  Career Interests
                </h3>
                <div className="flex flex-wrap gap-2 mb-2">
                  {editData.interests.map((interest: string, index: number) => (
                    <Badge key={index} variant="outline" className="text-sm py-1 px-3">
                      {interest}
                      <button
                        onClick={() => setEditData({
                          ...editData,
                          interests: editData.interests.filter((_: any, i: number) => i !== index)
                        })}
                        className="ml-2"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add an interest"
                    value={editData.newInterest}
                    onChange={(e) => setEditData({ ...editData, newInterest: e.target.value })}
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && editData.newInterest.trim()) {
                        setEditData({
                          ...editData,
                          interests: [...editData.interests, editData.newInterest.trim()],
                          newInterest: ""
                        });
                      }
                    }}
                  />
                  <Button
                    onClick={() => {
                      if (editData.newInterest.trim()) {
                        setEditData({
                          ...editData,
                          interests: [...editData.interests, editData.newInterest.trim()],
                          newInterest: ""
                        });
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {/* Work Experiences */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-primary" />
                  Work Experience
                </h3>
                {editData.workExperiences.map((exp: any, index: number) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold">Experience {index + 1}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditData({
                          ...editData,
                          workExperiences: editData.workExperiences.filter((_: any, i: number) => i !== index)
                        })}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="grid gap-3">
                      <Input
                        placeholder="Job Title"
                        value={exp.jobTitle}
                        onChange={(e) => {
                          const updated = [...editData.workExperiences];
                          updated[index].jobTitle = e.target.value;
                          setEditData({ ...editData, workExperiences: updated });
                        }}
                      />
                      <Input
                        placeholder="Company Name"
                        value={exp.companyName}
                        onChange={(e) => {
                          const updated = [...editData.workExperiences];
                          updated[index].companyName = e.target.value;
                          setEditData({ ...editData, workExperiences: updated });
                        }}
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <Input
                          placeholder="Start Date"
                          value={exp.startDate}
                          onChange={(e) => {
                            const updated = [...editData.workExperiences];
                            updated[index].startDate = e.target.value;
                            setEditData({ ...editData, workExperiences: updated });
                          }}
                        />
                        <Input
                          placeholder="End Date (or Present)"
                          value={exp.endDate || ""}
                          onChange={(e) => {
                            const updated = [...editData.workExperiences];
                            updated[index].endDate = e.target.value;
                            setEditData({ ...editData, workExperiences: updated });
                          }}
                        />
                      </div>
                      <Textarea
                        placeholder="Description (Optional)"
                        value={exp.description || ""}
                        onChange={(e) => {
                          const updated = [...editData.workExperiences];
                          updated[index].description = e.target.value;
                          setEditData({ ...editData, workExperiences: updated });
                        }}
                      />
                    </div>
                  </div>
                ))}
                <Button
                  variant="outline"
                  onClick={() => setEditData({
                    ...editData,
                    workExperiences: [
                      ...editData.workExperiences,
                      { companyName: "", jobTitle: "", startDate: "", endDate: "", description: "" }
                    ]
                  })}
                >
                  Add Work Experience
                </Button>
              </div>

              {/* Career Goals */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Career Goals
                </h3>
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="careerGoal">Career Goal</Label>
                    <Input
                      id="careerGoal"
                      value={editData.careerGoal}
                      onChange={(e) => setEditData({ ...editData, careerGoal: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="targetIndustry">Target Industry</Label>
                    <Input
                      id="targetIndustry"
                      value={editData.targetIndustry}
                      onChange={(e) => setEditData({ ...editData, targetIndustry: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="timeframe">Timeframe</Label>
                    <Input
                      id="timeframe"
                      value={editData.timeframe}
                      onChange={(e) => setEditData({ ...editData, timeframe: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isSaving}>
                  Cancel
                </Button>
                <Button onClick={handleSaveProfile} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
