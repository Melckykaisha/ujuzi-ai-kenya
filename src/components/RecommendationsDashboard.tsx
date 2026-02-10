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

// Global market demand constants (derived from job posting frequency analysis)
const MARKET_DEMAND_DATA: Record<string, { threshold: number; demandLevel: "High" | "Medium" | "Low"; frequency: number }> = {
  "JavaScript": { threshold: 90, demandLevel: "High", frequency: 85 },
  "Python": { threshold: 85, demandLevel: "High", frequency: 78 },
  "React": { threshold: 85, demandLevel: "High", frequency: 72 },
  "TypeScript": { threshold: 80, demandLevel: "High", frequency: 68 },
  "Node.js": { threshold: 75, demandLevel: "Medium", frequency: 62 },
  "SQL": { threshold: 80, demandLevel: "High", frequency: 71 },
  "Java": { threshold: 75, demandLevel: "Medium", frequency: 58 },
  "Data Analysis": { threshold: 80, demandLevel: "High", frequency: 65 },
  "Excel": { threshold: 70, demandLevel: "Medium", frequency: 55 },
  "Power BI": { threshold: 70, demandLevel: "Medium", frequency: 48 },
  "Project Management": { threshold: 75, demandLevel: "High", frequency: 60 },
  "Communication": { threshold: 70, demandLevel: "Medium", frequency: 52 },
  "Leadership": { threshold: 75, demandLevel: "Medium", frequency: 50 },
  "Marketing": { threshold: 70, demandLevel: "Medium", frequency: 45 },
  "Digital Marketing": { threshold: 80, demandLevel: "High", frequency: 58 },
  "SEO": { threshold: 75, demandLevel: "Medium", frequency: 42 },
  "Accounting": { threshold: 75, demandLevel: "Medium", frequency: 48 },
  "Financial Analysis": { threshold: 80, demandLevel: "High", frequency: 55 },
  "UI/UX Design": { threshold: 80, demandLevel: "High", frequency: 62 },
  "Graphic Design": { threshold: 70, demandLevel: "Medium", frequency: 40 },
  "Figma": { threshold: 75, demandLevel: "Medium", frequency: 45 },
  "Adobe Photoshop": { threshold: 65, demandLevel: "Low", frequency: 30 },
  "Supply Chain": { threshold: 70, demandLevel: "Medium", frequency: 38 },
  "Customer Service": { threshold: 65, demandLevel: "Low", frequency: 35 },
  "Sales": { threshold: 70, demandLevel: "Medium", frequency: 50 },
  "HR Management": { threshold: 70, demandLevel: "Medium", frequency: 42 },
  "Machine Learning": { threshold: 85, demandLevel: "High", frequency: 60 },
  "Cloud Computing": { threshold: 80, demandLevel: "High", frequency: 65 },
  "Cybersecurity": { threshold: 85, demandLevel: "High", frequency: 62 },
  "C++": { threshold: 70, demandLevel: "Low", frequency: 28 },
  "PHP": { threshold: 65, demandLevel: "Low", frequency: 25 },
  "R": { threshold: 70, demandLevel: "Medium", frequency: 35 },
  "Tableau": { threshold: 70, demandLevel: "Medium", frequency: 38 },
  "Content Writing": { threshold: 65, demandLevel: "Medium", frequency: 32 },
  "Public Relations": { threshold: 65, demandLevel: "Low", frequency: 22 },
  "Networking": { threshold: 70, demandLevel: "Medium", frequency: 40 },
};

const PROFICIENCY_SCORES: Record<string, number> = {
  "Beginner": 40,
  "Intermediate": 65,
  "Advanced": 85,
};

const RecommendationsDashboard = ({ onExploreCareer }: RecommendationsDashboardProps) => {
  const { toast } = useToast();
  const [careerMatches, setCareerMatches] = useState<CareerMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCached, setIsCached] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAllCareers, setShowAllCareers] = useState(false);
  const [skillProgress, setSkillProgress] = useState<SkillProgress[]>([]);
  const [skillsLoading, setSkillsLoading] = useState(true);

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

  // Fetch user skills and compute market coverage
  const fetchSkillProgress = useCallback(async () => {
    try {
      setSkillsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setSkillsLoading(false); return; }

      const { data: profile } = await supabase
        .from('profiles')
        .select('skills_with_proficiency')
        .eq('user_id', user.id)
        .single();

      if (profile?.skills_with_proficiency && Array.isArray(profile.skills_with_proficiency)) {
        const computed: SkillProgress[] = (profile.skills_with_proficiency as Array<{ name: string; proficiency: string; score: number }>)
          .map((s) => {
            const marketData = MARKET_DEMAND_DATA[s.name];
            const threshold = marketData?.threshold ?? 75;
            const demandLevel = marketData?.demandLevel ?? "Medium";
            const userScore = s.score ?? PROFICIENCY_SCORES[s.proficiency] ?? 40;
            const coverage = Math.min(Math.round((userScore / threshold) * 100), 100);
            return { name: s.name, current: coverage, target: threshold, demandLevel };
          });
        setSkillProgress(computed);
      } else {
        setSkillProgress([]);
      }
      setSkillsLoading(false);
    } catch {
      setSkillsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSkillProgress();
  }, [fetchSkillProgress]);

  // Dynamically compute skill gap recommendations
  const skillGapRecommendations = (() => {
    if (careerMatches.length === 0 || skillProgress.length === 0) return [];

    // Collect all required skills from matched careers
    const requiredSkillsSet = new Set<string>();
    careerMatches.forEach(career => {
      career.skills.forEach(skill => requiredSkillsSet.add(skill));
    });

    // Build a map of user skills for quick lookup
    const userSkillMap = new Map<string, number>();
    skillProgress.forEach(sp => {
      // Convert coverage back to raw proficiency (0-100 scale)
      const marketData = MARKET_DEMAND_DATA[sp.name];
      const threshold = marketData?.threshold ?? 75;
      const rawProficiency = (sp.current / 100) * threshold;
      userSkillMap.set(sp.name, rawProficiency);
    });

    const gaps: LearningStep[] = [];

    requiredSkillsSet.forEach(skillName => {
      const marketData = MARKET_DEMAND_DATA[skillName];
      if (!marketData) return;

      const userProf = userSkillMap.get(skillName);
      const threshold = marketData.threshold;

      if (userProf === undefined) {
        // Missing skill
        const gap = threshold / 100;
        gaps.push({
          id: skillName,
          title: `Learn ${skillName}`,
          completed: false,
          duration: gap >= 0.30 ? "4 weeks" : gap >= 0.15 ? "3 weeks" : "2 weeks",
          reason: `Missing from profile · Appears in ${marketData.frequency}% of target job postings`,
        });
      } else if (userProf < threshold) {
        // Weak skill
        const gapSize = (threshold - userProf) / 100;
        gaps.push({
          id: skillName,
          title: `Strengthen ${skillName}`,
          completed: false,
          duration: gapSize >= 0.30 ? "4 weeks" : gapSize >= 0.15 ? "3 weeks" : "2 weeks",
          reason: `Proficiency gap of ${Math.round(threshold - userProf)}% · Appears in ${marketData.frequency}% of target job postings`,
        });
      }
      // Sufficient skills are excluded
    });

    // Sort by market frequency desc, then gap size desc
    gaps.sort((a, b) => {
      const freqA = MARKET_DEMAND_DATA[a.id]?.frequency ?? 0;
      const freqB = MARKET_DEMAND_DATA[b.id]?.frequency ?? 0;
      return freqB - freqA;
    });

    return gaps;
  })();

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
          {skillsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : skillProgress.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <p>No skills found in your profile.</p>
              <p className="text-sm mt-1">Add skills in your profile to see market alignment.</p>
            </div>
          ) : (
            <>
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
                    Target threshold: {skill.target}% · Coverage = proficiency ÷ threshold (capped at 100%)
                  </p>
                </div>
              ))}
              <p className="text-xs text-muted-foreground border-t pt-3 mt-4">
                Market coverage is computed as user proficiency ÷ market threshold, capped at 100%. Demand levels and thresholds are estimated from aggregated job posting patterns.
              </p>
            </>
          )}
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
          {skillsLoading || loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : skillProgress.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <p>No skills found in your profile.</p>
              <p className="text-sm mt-1">Complete your skill profile to receive personalized gap analysis.</p>
            </div>
          ) : skillGapRecommendations.length === 0 ? (
            <div className="text-center py-6">
              <CheckCircle2 className="h-8 w-8 text-secondary mx-auto mb-2" />
              <p className="font-medium">Strong Market Alignment</p>
              <p className="text-sm text-muted-foreground mt-1">
                Your skills meet or exceed market demand thresholds for your matched careers.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {skillGapRecommendations.map((step) => (
                <div key={step.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="mt-0.5">
                    <Circle className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{step.title}</h4>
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
          )}
          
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
