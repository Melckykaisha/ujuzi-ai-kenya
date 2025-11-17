import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface CareerMatch {
  id: string;
  title: string;
  match: number;
  skills: string[];
  salary: string;
}

interface SkillProgress {
  name: string;
  current: number;
  target: number;
}

interface LearningStep {
  id: string;
  title: string;
  completed: boolean;
  duration: string;
}

interface RecommendationsDashboardProps {
  onExploreCareer?: (career: CareerMatch) => void;
}

const RecommendationsDashboard = ({ onExploreCareer }: RecommendationsDashboardProps) => {
  const { toast } = useToast();
  const [careerMatches, setCareerMatches] = useState<CareerMatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.functions.invoke('recommend-careers', {
          body: { userId: user.id }
        });

        if (error) {
          console.error("Error fetching recommendations:", error);
          toast({
            title: "Error",
            description: "Failed to load career recommendations. Please try again.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        if (data?.recommendations) {
          setCareerMatches(data.recommendations);
        }
        setLoading(false);
      } catch (error) {
        console.error("Error:", error);
        toast({
          title: "Error",
          description: "Failed to load career recommendations.",
          variant: "destructive",
        });
        setLoading(false);
      }
    };

    fetchRecommendations();
  }, [toast]);

  const skillProgress: SkillProgress[] = [
    { name: "JavaScript", current: 70, target: 90 },
    { name: "React", current: 60, target: 85 },
    { name: "Node.js", current: 45, target: 75 },
    { name: "Python", current: 55, target: 80 },
  ];

  const learningPath: LearningStep[] = [
    { id: "1", title: "Complete React Fundamentals", completed: true, duration: "2 weeks" },
    { id: "2", title: "Build Portfolio Projects", completed: true, duration: "3 weeks" },
    { id: "3", title: "Learn Node.js Backend", completed: false, duration: "4 weeks" },
    { id: "4", title: "Database Management", completed: false, duration: "3 weeks" },
  ];

  return (
    <div className="space-y-6">
      {/* Career Matches */}
      <Card className="card-shadow">
        <CardHeader>
          <CardTitle>Top Career Matches</CardTitle>
          <CardDescription>Based on your profile and Kenya's job market</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : careerMatches.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>Complete your profile to get personalized career recommendations</p>
            </div>
          ) : (
            careerMatches.map((career) => (
            <div
              key={career.id}
              className="border border-border rounded-lg p-4 hover:border-primary transition-all hover:card-shadow-hover"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">{career.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{career.salary}/month</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-primary">{career.match}%</div>
                  <div className="text-xs text-muted-foreground">Match</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {career.skills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
              <Button 
                className="w-full btn-hover-lift" 
                variant="outline"
                onClick={() => onExploreCareer?.(career)}
              >
                Explore Career <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Skill Progress */}
      <Card className="card-shadow">
        <CardHeader>
          <CardTitle>Skill Development</CardTitle>
          <CardDescription>Your progress towards career goals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {skillProgress.map((skill) => (
            <div key={skill.name} className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{skill.name}</span>
                <span className="text-muted-foreground">
                  {skill.current}% / {skill.target}%
                </span>
              </div>
              <Progress value={skill.current} className="h-2" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Learning Path */}
      <Card className="card-shadow">
        <CardHeader>
          <CardTitle>Your Learning Path</CardTitle>
          <CardDescription>Recommended steps to reach your goals</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {learningPath.map((step, index) => (
              <div key={step.id} className="flex items-start gap-3">
                <div className="mt-1">
                  {step.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-secondary" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className={`font-medium ${step.completed ? "line-through text-muted-foreground" : ""}`}>
                    {step.title}
                  </h4>
                  <p className="text-sm text-muted-foreground">{step.duration}</p>
                </div>
                {index < learningPath.length - 1 && (
                  <div className="absolute left-[10px] top-8 bottom-0 w-0.5 bg-border -z-10" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RecommendationsDashboard;
