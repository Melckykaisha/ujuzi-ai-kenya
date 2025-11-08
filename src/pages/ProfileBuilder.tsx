import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";
import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Target, Heart, Rocket, CheckCircle, X, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const profileSchema = z.object({
  academic: z.object({
    university: z.string().trim().min(1, "University is required").max(200, "University name too long"),
    degree: z.string().trim().min(1, "Degree is required").max(200, "Degree name too long"),
    graduationYear: z.string().trim().min(4, "Invalid year").max(4, "Invalid year"),
    gpa: z.string().trim().max(10, "GPA too long").optional(),
  }),
  skills: z.array(z.string().trim().min(1).max(100)).min(3, "Add at least 3 skills"),
  interests: z.array(z.string().trim().min(1).max(100)).min(2, "Add at least 2 interests"),
  goals: z.object({
    careerGoal: z.string().trim().min(10, "Career goal too short").max(500, "Career goal too long"),
    targetIndustry: z.string().trim().min(1, "Target industry is required").max(100, "Target industry too long"),
    timeframe: z.string().trim().min(1, "Timeframe is required").max(100, "Timeframe too long"),
  }),
  experiences: z.array(z.object({
    companyName: z.string().trim().min(1).max(200),
    jobTitle: z.string().trim().min(1).max(200),
    startDate: z.string().trim().min(1),
    endDate: z.string().trim().optional(),
    description: z.string().trim().max(500).optional(),
  })).optional(),
});

type WorkExperience = {
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate: string;
  description: string;
};

type ProfileData = {
  academic: {
    university: string;
    degree: string;
    graduationYear: string;
    gpa: string;
  };
  skills: string[];
  interests: string[];
  goals: {
    careerGoal: string;
    targetIndustry: string;
    timeframe: string;
  };
  experiences: WorkExperience[];
};

const ProfileBuilder = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>({
    academic: {
      university: "",
      degree: "",
      graduationYear: "",
      gpa: "",
    },
    skills: [],
    interests: [],
    goals: {
      careerGoal: "",
      targetIndustry: "",
      timeframe: "",
    },
    experiences: [],
  });

  const [newSkill, setNewSkill] = useState("");
  const [newInterest, setNewInterest] = useState("");
  const [currentExperience, setCurrentExperience] = useState<WorkExperience>({
    companyName: "",
    jobTitle: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  useEffect(() => {
    const checkAuthAndProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        navigate("/landing");
        return;
      }

      // Check if profile is complete (has required fields filled)
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("university, degree, graduation_year")
        .eq("user_id", session.user.id)
        .maybeSingle();

      // Only redirect if profile is complete with all required fields
      if (existingProfile && existingProfile.university && existingProfile.degree && existingProfile.graduation_year) {
        toast({
          title: "Profile already exists",
          description: "You have already completed your profile.",
        });
        navigate("/");
        return;
      }

      setLoading(false);
    };

    checkAuthAndProfile();
  }, [navigate, toast]);

  const steps = [
    { id: 0, title: "Academic", icon: GraduationCap },
    { id: 1, title: "Skills", icon: Target },
    { id: 2, title: "Interests", icon: Heart },
    { id: 3, title: "Experience", icon: Briefcase },
    { id: 4, title: "Goals", icon: Rocket },
  ];

  const progress = ((currentStep + 1) / steps.length) * 100;

  const handleAddSkill = () => {
    if (newSkill.trim() && !profileData.skills.includes(newSkill.trim())) {
      setProfileData({
        ...profileData,
        skills: [...profileData.skills, newSkill.trim()],
      });
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setProfileData({
      ...profileData,
      skills: profileData.skills.filter((s) => s !== skill),
    });
  };

  const handleAddInterest = () => {
    if (newInterest.trim() && !profileData.interests.includes(newInterest.trim())) {
      setProfileData({
        ...profileData,
        interests: [...profileData.interests, newInterest.trim()],
      });
      setNewInterest("");
    }
  };

  const handleRemoveInterest = (interest: string) => {
    setProfileData({
      ...profileData,
      interests: profileData.interests.filter((i) => i !== interest),
    });
  };

  const handleAddExperience = () => {
    if (currentExperience.companyName.trim() && currentExperience.jobTitle.trim() && currentExperience.startDate.trim()) {
      setProfileData({
        ...profileData,
        experiences: [...profileData.experiences, currentExperience],
      });
      setCurrentExperience({
        companyName: "",
        jobTitle: "",
        startDate: "",
        endDate: "",
        description: "",
      });
    }
  };

  const handleRemoveExperience = (index: number) => {
    setProfileData({
      ...profileData,
      experiences: profileData.experiences.filter((_, i) => i !== index),
    });
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return (
          profileData.academic.university &&
          profileData.academic.degree &&
          profileData.academic.graduationYear
        );
      case 1:
        return profileData.skills.length >= 3;
      case 2:
        return profileData.interests.length >= 2;
      case 3:
        return true; // Experience is optional
      case 4:
        return (
          profileData.goals.careerGoal &&
          profileData.goals.targetIndustry &&
          profileData.goals.timeframe
        );
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (!canProceed()) {
      toast({
        title: "Incomplete section",
        description: "Please complete all required fields before proceeding.",
        variant: "destructive",
      });
      return;
    }
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isStepAccessible = (stepId: number) => {
    if (stepId === 0) return true;
    
    // Check if all previous steps are complete
    for (let i = 0; i < stepId; i++) {
      // Manual check for each step
      if (i === 0 && !profileData.academic.university) return false;
      if (i === 0 && !profileData.academic.degree) return false;
      if (i === 0 && !profileData.academic.graduationYear) return false;
      if (i === 1 && profileData.skills.length < 3) return false;
      if (i === 2 && profileData.interests.length < 2) return false;
      // Step 3 (Experience) is optional, so no check needed
    }
    return true;
  };

  const handleComplete = async () => {
    setSaving(true);
    
    try {
      // Validate profile data
      const validationResult = profileSchema.safeParse(profileData);
      
      if (!validationResult.success) {
        const errorMessages = validationResult.error.errors.map(err => err.message).join(", ");
        toast({
          title: "Validation Error",
          description: errorMessages,
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast({
          title: "Authentication required",
          description: "Please log in to complete your profile.",
          variant: "destructive",
        });
        navigate("/landing");
        setSaving(false);
        return;
      }

      // Update profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          university: profileData.academic.university.trim(),
          degree: profileData.academic.degree.trim(),
          graduation_year: profileData.academic.graduationYear.trim(),
          gpa: profileData.academic.gpa?.trim() || null,
          skills: profileData.skills.map(s => s.trim()),
          interests: profileData.interests.map(i => i.trim()),
          career_goal: profileData.goals.careerGoal.trim(),
          target_industry: profileData.goals.targetIndustry.trim(),
          timeframe: profileData.goals.timeframe.trim(),
        })
        .eq("user_id", session.user.id);

      if (profileError) {
        toast({
          title: "Error saving profile",
          description: profileError.message,
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      // Insert work experiences if any
      if (profileData.experiences.length > 0) {
        const experiencesData = profileData.experiences.map(exp => ({
          user_id: session.user.id,
          company_name: exp.companyName.trim(),
          job_title: exp.jobTitle.trim(),
          start_date: exp.startDate.trim(),
          end_date: exp.endDate?.trim() || null,
          description: exp.description?.trim() || null,
        }));

        const { error: experiencesError } = await supabase
          .from("work_experiences")
          .insert(experiencesData);

        if (experiencesError) {
          toast({
            title: "Error saving work experiences",
            description: experiencesError.message,
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
      }

      const error = profileError;

      if (error) {
        toast({
          title: "Error saving profile",
          description: error.message,
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      toast({
        title: "Profile Complete!",
        description: "Your career profile has been created successfully.",
      });
      
      navigate("/");
    } catch (error) {
      toast({
        title: "Unexpected error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header showNavigation={false} />
        <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Header showNavigation={false} />
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4 pt-20">
        <div className="w-full max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold gradient-text mb-2">Build Your Profile</h1>
          <p className="text-muted-foreground">
            Complete your profile to get personalized career recommendations
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-muted-foreground">
              Step {currentStep + 1} of {steps.length}
            </span>
            <span className="text-sm font-medium text-primary">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex gap-3 bg-card rounded-lg p-2 card-shadow">
            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              
              return (
                <button
                  key={step.id}
                  onClick={() => {
                    if (isStepAccessible(step.id)) {
                      setCurrentStep(step.id);
                    } else {
                      toast({
                        title: "Complete previous sections",
                        description: "Please complete all previous sections before accessing this one.",
                        variant: "destructive",
                      });
                    }
                  }}
                  disabled={!isStepAccessible(step.id)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-md transition-all
                    ${isActive ? "bg-primary text-primary-foreground" : ""}
                    ${isCompleted ? "bg-secondary/20 text-secondary" : ""}
                    ${!isActive && !isCompleted ? "text-muted-foreground hover:bg-muted" : ""}
                    ${!isStepAccessible(step.id) ? "opacity-50 cursor-not-allowed" : ""}
                  `}
                >
                  {isCompleted ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                  <span className="hidden sm:inline font-medium">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Card */}
        <Card className="card-shadow mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {(() => {
                const StepIcon = steps[currentStep].icon;
                return <StepIcon className="w-6 h-6 text-primary" />;
              })()}
              {steps[currentStep].title}
            </CardTitle>
            <CardDescription>
              {currentStep === 0 && "Tell us about your educational background"}
              {currentStep === 1 && "Add at least 3 skills you possess (technical or soft skills)"}
              {currentStep === 2 && "What career areas interest you? (Add at least 2)"}
              {currentStep === 3 && "Add your work experience (optional - you can skip this)"}
              {currentStep === 4 && "Share your career aspirations and goals"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Academic Step */}
            {currentStep === 0 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="university">University / Institution *</Label>
                  <Input
                    id="university"
                    placeholder="e.g., University of Nairobi"
                    value={profileData.academic.university}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        academic: { ...profileData.academic, university: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="degree">Degree / Program *</Label>
                  <Input
                    id="degree"
                    placeholder="e.g., Bachelor of Science in Computer Science"
                    value={profileData.academic.degree}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        academic: { ...profileData.academic, degree: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="year">Graduation Year *</Label>
                    <Input
                      id="year"
                      placeholder="e.g., 2024"
                      value={profileData.academic.graduationYear}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          academic: { ...profileData.academic, graduationYear: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gpa">GPA (Optional)</Label>
                    <Input
                      id="gpa"
                      placeholder="e.g., 3.5"
                      value={profileData.academic.gpa}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          academic: { ...profileData.academic, gpa: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Skills Step */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter a skill (e.g., Python, Communication)"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddSkill())}
                  />
                  <Button type="button" onClick={handleAddSkill}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 min-h-[100px] p-4 border border-dashed border-border rounded-lg">
                  {profileData.skills.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No skills added yet. Add at least 3 skills to continue.
                    </p>
                  ) : (
                    profileData.skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="text-sm py-1 px-3 flex items-center gap-2"
                      >
                        {skill}
                        <X
                          className="w-3 h-3 cursor-pointer hover:text-destructive"
                          onClick={() => handleRemoveSkill(skill)}
                        />
                      </Badge>
                    ))
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {profileData.skills.length} of 3 minimum skills added
                </p>
              </div>
            )}

            {/* Interests Step */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter a career interest (e.g., Software Development)"
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddInterest())}
                  />
                  <Button type="button" onClick={handleAddInterest}>
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 min-h-[100px] p-4 border border-dashed border-border rounded-lg">
                  {profileData.interests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No interests added yet. Add at least 2 interests to continue.
                    </p>
                  ) : (
                    profileData.interests.map((interest) => (
                      <Badge
                        key={interest}
                        variant="outline"
                        className="text-sm py-1 px-3 flex items-center gap-2"
                      >
                        {interest}
                        <X
                          className="w-3 h-3 cursor-pointer hover:text-destructive"
                          onClick={() => handleRemoveInterest(interest)}
                        />
                      </Badge>
                    ))
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {profileData.interests.length} of 2 minimum interests added
                </p>
              </div>
            )}

            {/* Work Experience Step */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-4 p-4 border border-dashed border-border rounded-lg">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company Name *</Label>
                    <Input
                      id="company"
                      placeholder="e.g., Safaricom PLC"
                      value={currentExperience.companyName}
                      onChange={(e) =>
                        setCurrentExperience({ ...currentExperience, companyName: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle">Job Title *</Label>
                    <Input
                      id="jobTitle"
                      placeholder="e.g., Software Engineer Intern"
                      value={currentExperience.jobTitle}
                      onChange={(e) =>
                        setCurrentExperience({ ...currentExperience, jobTitle: e.target.value })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Start Date *</Label>
                      <Input
                        id="startDate"
                        type="month"
                        value={currentExperience.startDate}
                        onChange={(e) =>
                          setCurrentExperience({ ...currentExperience, startDate: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">End Date (Optional)</Label>
                      <Input
                        id="endDate"
                        type="month"
                        placeholder="Leave blank if current"
                        value={currentExperience.endDate}
                        onChange={(e) =>
                          setCurrentExperience({ ...currentExperience, endDate: e.target.value })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      placeholder="Brief description of your role and achievements"
                      value={currentExperience.description}
                      onChange={(e) =>
                        setCurrentExperience({ ...currentExperience, description: e.target.value })
                      }
                      rows={3}
                    />
                  </div>
                  <Button type="button" onClick={handleAddExperience} className="w-full">
                    Add Experience
                  </Button>
                </div>
                
                {/* List of added experiences */}
                {profileData.experiences.length > 0 && (
                  <div className="space-y-2">
                    <Label>Added Experiences</Label>
                    <div className="space-y-2">
                      {profileData.experiences.map((exp, index) => (
                        <div
                          key={index}
                          className="p-3 border border-border rounded-lg flex justify-between items-start"
                        >
                          <div className="flex-1">
                            <p className="font-medium">{exp.jobTitle}</p>
                            <p className="text-sm text-muted-foreground">{exp.companyName}</p>
                            <p className="text-xs text-muted-foreground">
                              {exp.startDate} - {exp.endDate || "Present"}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveExperience(index)}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <p className="text-xs text-muted-foreground">
                  {profileData.experiences.length === 0 
                    ? "No experience added yet. This section is optional - you can skip it if you don't have any work experience."
                    : `${profileData.experiences.length} experience(s) added`}
                </p>
              </div>
            )}

            {/* Goals Step */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="career-goal">Career Goal *</Label>
                  <Textarea
                    id="career-goal"
                    placeholder="What role or position are you aiming for? (e.g., Software Engineer at a tech company)"
                    value={profileData.goals.careerGoal}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        goals: { ...profileData.goals, careerGoal: e.target.value },
                      })
                    }
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Target Industry *</Label>
                  <Input
                    id="industry"
                    placeholder="e.g., Technology, Finance, Healthcare"
                    value={profileData.goals.targetIndustry}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        goals: { ...profileData.goals, targetIndustry: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timeframe">Timeframe *</Label>
                  <Input
                    id="timeframe"
                    placeholder="e.g., Within 6 months, 1-2 years"
                    value={profileData.goals.timeframe}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        goals: { ...profileData.goals, timeframe: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between items-center">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
            className="btn-hover-lift"
          >
            Back
          </Button>
          
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => navigate("/")}
              className="text-muted-foreground"
            >
              Skip for now
            </Button>
            
            {currentStep < steps.length - 1 ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
                className="btn-hover-lift"
              >
                Next
              </Button>
            ) : (
              <Button
                onClick={handleComplete}
                disabled={!canProceed() || saving}
                className="btn-hover-lift bg-secondary hover:bg-secondary/90"
              >
                {saving ? "Saving..." : "Complete Profile"}
              </Button>
            )}
          </div>
        </div>
        </div>
      </div>
    </>
  );
};

export default ProfileBuilder;
