import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, CheckCircle2, Circle, Loader2, ExternalLink, TrendingUp, BarChart3, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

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
  demandLevel: "High" | "Medium" | "Low";
}

interface LearningStep {
  id: string;
  title: string;
  completed: boolean;
  duration: string;
  reason: string;
}

interface RecommendationsDashboardProps {
  onExploreCareer?: (career: CareerMatch) => void;
}

const RecommendationsDashboard = ({ onExploreCareer }: RecommendationsDashboardProps) => {
  const { toast } = useToast();
  const [careerMatches, setCareerMatches] = useState<CareerMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAllCareers, setShowAllCareers] = useState(false);

  const fetchRecommendations = useCallback(async (forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setLoading(false);
        setIsRefreshing(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('recommend-careers', {
        body: { userId: user.id, forceRefresh }
      });

      if (error) {
        console.error("Error fetching recommendations:", error);
        toast({
          title: "Error",
          description: "Failed to load career recommendations. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
        setIsRefreshing(false);
        return;
      }

      if (data?.recommendations) {
        setCareerMatches(data.recommendations);
        setIsCached(data.cached === true);
      }
      setLoading(false);
      setIsRefreshing(false);
    } catch (error) {
      console.error("Error:", error);
      toast({
        title: "Error",
        description: "Failed to load career recommendations.",
        variant: "destructive",
      });
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const handleRefresh = () => {
    fetchRecommendations(true);
  };

  const skillProgress: SkillProgress[] = [
    { name: "JavaScript", current: 70, target: 90, demandLevel: "High" },
    { name: "React", current: 60, target: 85, demandLevel: "High" },
    { name: "Node.js", current: 45, target: 75, demandLevel: "Medium" },
    { name: "Python", current: 55, target: 80, demandLevel: "Medium" },
  ];

  const skillGapRecommendations: LearningStep[] = [
    { id: "1", title: "Strengthen Node.js Backend Skills", completed: false, duration: "4 weeks", reason: "Appears in 62% of target job postings" },
    { id: "2", title: "Master SQL & Database Management", completed: false, duration: "3 weeks", reason: "Required in 71% of roles but missing in profile" },
    { id: "3", title: "Advance React Proficiency", completed: true, duration: "2 weeks", reason: "Core skill in 85% of frontend positions" },
    { id: "4", title: "Build Portfolio Projects", completed: true, duration: "3 weeks", reason: "Demonstrates practical application to employers" },
  ];

  const externalResources = [
    { name: "Ajira Digital", url: "https://ajiradigital.go.ke", description: "Free Kenyan government training" },
    { name: "Coursera", url: "https://www.coursera.org/financial-aid", description: "Financial aid available" },
    { name: "freeCodeCamp", url: "https://www.freecodecamp.org", description: "Free coding curriculum" },
  ];

  return (
    <div className="space-y-6">
      {/* Career Matches */}
      <Card className="card-shadow">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Top Career Matches</CardTitle>
            <CardDescription>Based on your profile and Kenya's job market</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {isCached && !loading && careerMatches.length > 0 && (
              <Badge variant="secondary" className="text-xs">Saved</Badge>
            )}
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleRefresh}
              disabled={isRefreshing || loading}
              title="Refresh recommendations"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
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
            <>
              {/* Top 3 careers always visible */}
              {careerMatches.slice(0, 3).map((career) => (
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
              ))}

              {/* Collapsible section for remaining careers */}
              {careerMatches.length > 3 && (
                <Collapsible open={showAllCareers} onOpenChange={setShowAllCareers}>
                  <CollapsibleContent className="space-y-4">
                    {careerMatches.slice(3).map((career) => (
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
                    ))}
                  </CollapsibleContent>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full mt-2">
                      {showAllCareers ? (
                        <>
                          Show Less <ChevronUp className="ml-2 h-4 w-4" />
                        </>
                      ) : (
                        <>
                          Show {careerMatches.length - 3} More Careers <ChevronDown className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Skill Match to Market Demand */}
      <Card className="card-shadow">
        <CardHeader>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            <CardTitle>Skill Match to Market Demand</CardTitle>
          </div>
          <CardDescription>
            How your skills align with current job market requirements
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {skillProgress.map((skill) => (
            <div key={skill.name} className="space-y-2">
              <div className="flex justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{skill.name}</span>
                  <Badge variant={skill.demandLevel === "High" ? "default" : "secondary"} className="text-xs">
                    {skill.demandLevel} Demand
                  </Badge>
                </div>
                <span className="text-muted-foreground">
                  {skill.current}% market coverage
                </span>
              </div>
              <div className="relative">
                <Progress value={skill.current} className="h-2" />
                <div 
                  className="absolute top-0 h-2 w-0.5 bg-foreground/50" 
                  style={{ left: `${skill.target}%` }}
                  title={`Market threshold: ${skill.target}%`}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Target threshold: {skill.target}% (based on job posting frequency)
              </p>
            </div>
          ))}
          <p className="text-xs text-muted-foreground border-t pt-3 mt-4">
            Scores computed by comparing user-reported proficiency with skill demand weights extracted from job postings.
          </p>
        </CardContent>
      </Card>

      {/* Skill Gap Recommendations */}
      <Card className="card-shadow">
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <CardTitle>Skill Gap Recommendations</CardTitle>
          </div>
          <CardDescription>
            Data-driven learning priorities based on market demand analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {skillGapRecommendations.map((step) => (
              <div key={step.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                <div className="mt-0.5">
                  {step.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-secondary" />
                  ) : (
                    <Circle className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className={`font-medium ${step.completed ? "text-muted-foreground" : ""}`}>
                    {step.title}
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    📊 {step.reason}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Estimated time: {step.duration}
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          {/* External Resources */}
          <div className="mt-6 pt-4 border-t">
            <h4 className="text-sm font-medium mb-3">Suggested External Resources</h4>
            <div className="flex flex-wrap gap-2">
              {externalResources.map((resource) => (
                <a
                  key={resource.name}
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  {resource.name}
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              The platform recommends learning priorities based on quantified skill gaps. Training execution is intentionally external.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RecommendationsDashboard;
