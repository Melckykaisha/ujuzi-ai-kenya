import { useState, useEffect, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Clock, TrendingUp, AlertCircle, CheckCircle2, ExternalLink, Loader2, BarChart3, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import SkillExplainModal from "@/components/SkillExplainModal";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";

// Same market demand constants used across the app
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
  "Beginner": 30,
  "Intermediate": 60,
  "Advanced": 85,
};

const TARGET_PROFICIENCY = 85;

// Skill alias map for normalization — keys are lowercase aliases, values are canonical names
const SKILL_ALIASES: Record<string, string> = {
  "python": "Python",
  "python programming": "Python",
  "py": "Python",
  "python3": "Python",
  "javascript": "JavaScript",
  "js": "JavaScript",
  "es6": "JavaScript",
  "ecmascript": "JavaScript",
  "typescript": "TypeScript",
  "ts": "TypeScript",
  "react": "React",
  "reactjs": "React",
  "react.js": "React",
  "node.js": "Node.js",
  "nodejs": "Node.js",
  "node": "Node.js",
  "sql": "SQL",
  "mysql": "SQL",
  "postgresql": "SQL",
  "postgres": "SQL",
  "java": "Java",
  "data analysis": "Data Analysis",
  "data analytics": "Data Analysis",
  "excel": "Excel",
  "microsoft excel": "Excel",
  "ms excel": "Excel",
  "power bi": "Power BI",
  "powerbi": "Power BI",
  "project management": "Project Management",
  "communication": "Communication",
  "communication skills": "Communication",
  "leadership": "Leadership",
  "marketing": "Marketing",
  "digital marketing": "Digital Marketing",
  "seo": "SEO",
  "search engine optimization": "SEO",
  "accounting": "Accounting",
  "financial analysis": "Financial Analysis",
  "ui/ux design": "UI/UX Design",
  "ui/ux": "UI/UX Design",
  "ux design": "UI/UX Design",
  "ui design": "UI/UX Design",
  "graphic design": "Graphic Design",
  "figma": "Figma",
  "adobe photoshop": "Adobe Photoshop",
  "photoshop": "Adobe Photoshop",
  "supply chain": "Supply Chain",
  "supply chain management": "Supply Chain",
  "customer service": "Customer Service",
  "sales": "Sales",
  "hr management": "HR Management",
  "human resources": "HR Management",
  "human resource management": "HR Management",
  "machine learning": "Machine Learning",
  "ml": "Machine Learning",
  "cloud computing": "Cloud Computing",
  "cloud": "Cloud Computing",
  "aws": "Cloud Computing",
  "azure": "Cloud Computing",
  "cybersecurity": "Cybersecurity",
  "cyber security": "Cybersecurity",
  "information security": "Cybersecurity",
  "c++": "C++",
  "cpp": "C++",
  "php": "PHP",
  "r": "R",
  "r programming": "R",
  "tableau": "Tableau",
  "content writing": "Content Writing",
  "copywriting": "Content Writing",
  "public relations": "Public Relations",
  "pr": "Public Relations",
  "networking": "Networking",
  "computer networking": "Networking",
};

/** Resolve a user-entered skill name to its canonical market-demand name */
const normalizeSkill = (skill: string): string => {
  const lower = skill.trim().toLowerCase();
  return SKILL_ALIASES[lower] || skill.trim();
};

interface SkillGap {
  skill: string;
  frequency: number;
  demandLevel: "High" | "Medium" | "Low";
  threshold: number;
  userProficiency: number;
  gapSize: number;
  estimatedWeeks: number;
  isMissing: boolean;
  isMet: boolean;
}

type AlignmentLevel = "strong" | "moderate" | "low";

interface AlignmentScore {
  level: AlignmentLevel;
  coverage: number; // 0-100
  averageGap: number; // 0-100
}

const RESOURCE_SUGGESTIONS: Record<string, { platforms: string[]; practice: string[]; certifications: string[]; projectIdeas: string[] }> = {
  "JavaScript": { platforms: ["freeCodeCamp", "Coursera", "Ajira Digital"], practice: ["GitHub open-source projects", "Codewars challenges"], certifications: ["Meta Front-End Developer"], projectIdeas: ["Build a task manager app", "Create an interactive dashboard"] },
  "Python": { platforms: ["freeCodeCamp", "Coursera", "Ajira Digital"], practice: ["Kaggle competitions", "LeetCode"], certifications: ["Google IT Automation with Python"], projectIdeas: ["Data analysis on Kenyan datasets", "Automate spreadsheet tasks"] },
  "React": { platforms: ["freeCodeCamp", "Coursera"], practice: ["GitHub projects", "Frontend Mentor"], certifications: ["Meta Front-End Developer"], projectIdeas: ["Build a portfolio site", "Create a job board UI"] },
  "SQL": { platforms: ["freeCodeCamp", "Coursera"], practice: ["SQLZoo", "HackerRank SQL"], certifications: ["Google Data Analytics"], projectIdeas: ["Analyze public datasets", "Build a reporting dashboard"] },
  "Machine Learning": { platforms: ["Coursera", "Kaggle Learn"], practice: ["Kaggle competitions", "Papers with Code"], certifications: ["Google ML Engineer"], projectIdeas: ["Predict market trends", "Build a recommendation system"] },
  "default": { platforms: ["freeCodeCamp", "Coursera", "Ajira Digital"], practice: ["GitHub projects", "Community forums"], certifications: ["Explore industry certifications"], projectIdeas: ["Build a portfolio project demonstrating this skill"] },
};

const getResources = (skill: string) => RESOURCE_SUGGESTIONS[skill] || RESOURCE_SUGGESTIONS["default"];

const getEstimatedWeeks = (gap: number): number => {
  if (gap >= 0.30) return 4;
  if (gap >= 0.15) return 3;
  return 2;
};

const demandColor = (level: "High" | "Medium" | "Low") => {
  switch (level) {
    case "High": return "bg-destructive/10 text-destructive border-destructive/20";
    case "Medium": return "bg-primary/10 text-primary border-primary/20";
    case "Low": return "bg-muted text-muted-foreground border-border";
  }
};

const Learning = () => {
  const [loading, setLoading] = useState(true);
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const [skillGaps, setSkillGaps] = useState<SkillGap[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<SkillGap | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [matchedCareers, setMatchedCareers] = useState<Array<{ title: string; match: number; skills?: string[] }>>([]);
  const [userProfile, setUserProfile] = useState<{ degree?: string; skills?: string[]; interests?: string[] } | null>(null);
  const [alignment, setAlignment] = useState<AlignmentScore>({ level: "low", coverage: 0, averageGap: 100 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { setProfileIncomplete(true); setLoading(false); return; }

        // Fetch profile and matched careers
        const [profileRes, careersRes] = await Promise.all([
          supabase.from("profiles").select("skills_with_proficiency, degree, skills, interests").eq("user_id", user.id).maybeSingle(),
          supabase.from("user_recommendations").select("recommendations").eq("user_id", user.id).maybeSingle(),
        ]);

        const skillsData = profileRes.data?.skills_with_proficiency as Array<{ name?: string; skill?: string; proficiency: string; score?: number }> | null;
        if (!skillsData || skillsData.length === 0) {
          // Even without user skills, still show all market skills as missing
          setUserProfile({
            degree: profileRes.data?.degree || undefined,
            skills: [],
            interests: (profileRes.data?.interests as string[]) || [],
          });
        } else {
          // Store user profile for modal
          setUserProfile({
            degree: profileRes.data?.degree || undefined,
            skills: (profileRes.data?.skills as string[]) || [],
            interests: (profileRes.data?.interests as string[]) || [],
          });
        }

        // Build user skill map with normalized keys
        const userSkillMap: Record<string, { score: number; level: string }> = {};
        if (skillsData && skillsData.length > 0) {
          skillsData.forEach(s => {
            const skillName = s.name || s.skill || "";
            if (!skillName) return;
            const canonical = normalizeSkill(skillName);
            // Handle case-insensitive proficiency lookup
            const profKey = s.proficiency ? s.proficiency.charAt(0).toUpperCase() + s.proficiency.slice(1).toLowerCase() : "Beginner";
            const score = s.score ? s.score / 100 : (PROFICIENCY_SCORES[profKey] || 30) / 100;
            userSkillMap[canonical] = {
              score,
              level: profKey,
            };
          });
        }

        // Get required skills from matched careers
        const requiredSkills = new Set<string>();
        const parsedCareers: Array<{ title: string; match: number; skills?: string[] }> = [];
        if (careersRes.data?.recommendations) {
          const recs = careersRes.data.recommendations as any;
          const careers = recs.careers || recs;
          if (Array.isArray(careers)) {
            careers.forEach((c: any) => {
              const skills = c.skills || c.required_skills || [];
              skills.forEach((s: string) => requiredSkills.add(s));
              parsedCareers.push({ title: c.title, match: c.match || c.match_score || 0, skills });
            });
          }
        }
        // Always include ALL market skills for comprehensive analysis
        Object.keys(MARKET_DEMAND_DATA).forEach(s => requiredSkills.add(s));

        // Also add career-specific skills that exist in market data
        if (careersRes.data?.recommendations) {

        // Compute gaps for ALL market skills (including met ones)
        const gaps: SkillGap[] = [];
        let totalMarketSkills = 0;
        let matchedCount = 0;
        let totalGapPercent = 0;

        requiredSkills.forEach(skill => {
          const market = MARKET_DEMAND_DATA[skill];
          if (!market) return;
          totalMarketSkills++;

          const userEntry = userSkillMap[skill];
          const target = TARGET_PROFICIENCY / 100;

          if (userEntry === undefined) {
            // Missing skill
            totalGapPercent += target * 100;
            gaps.push({
              skill, frequency: market.frequency, demandLevel: market.demandLevel,
              threshold: TARGET_PROFICIENCY, userProficiency: 0, gapSize: target,
              estimatedWeeks: getEstimatedWeeks(target), isMissing: true, isMet: false,
            });
          } else if (userEntry.score < target) {
            // Weak skill — partially matched
            matchedCount++;
            const gap = target - userEntry.score;
            totalGapPercent += gap * 100;
            gaps.push({
              skill, frequency: market.frequency, demandLevel: market.demandLevel,
              threshold: TARGET_PROFICIENCY, userProficiency: Math.round(userEntry.score * 100),
              gapSize: gap, estimatedWeeks: getEstimatedWeeks(gap), isMissing: false, isMet: false,
            });
          } else {
            // Skill meets or exceeds target
            matchedCount++;
            gaps.push({
              skill, frequency: market.frequency, demandLevel: market.demandLevel,
              threshold: TARGET_PROFICIENCY, userProficiency: Math.round(userEntry.score * 100),
              gapSize: 0, estimatedWeeks: 0, isMissing: false, isMet: true,
            });
          }
        });

        // Compute alignment score
        const coverage = totalMarketSkills > 0 ? (matchedCount / totalMarketSkills) * 100 : 0;
        const averageGap = totalMarketSkills > 0 ? totalGapPercent / totalMarketSkills : 100;
        let level: AlignmentLevel = "low";
        if (coverage >= 70 && averageGap <= 20) level = "strong";
        else if (coverage >= 30) level = "moderate";
        setAlignment({ level, coverage: Math.round(coverage), averageGap: Math.round(averageGap) });

        // Sort: gaps first (by frequency desc, gap desc), then met skills last
        gaps.sort((a, b) => {
          if (a.isMet !== b.isMet) return a.isMet ? 1 : -1;
          return b.frequency - a.frequency || b.gapSize - a.gapSize;
        });
        setSkillGaps(gaps);
      } catch (err) {
        console.error("Error fetching learning data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto max-w-5xl">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-3">Market-Aligned Skill Development</h1>
            <p className="text-lg text-muted-foreground">
              Resources are suggested based on quantified skill gaps and Kenyan labor market demand.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-3 text-muted-foreground">Analyzing your skill gaps...</span>
            </div>
          ) : profileIncomplete ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Profile Incomplete</h2>
                <p className="text-muted-foreground max-w-md">
                  Complete your skill profile to receive personalized resource guidance.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {/* Skill Gap Summary Section */}
              {(() => {
                const totalEvaluated = skillGaps.length;
                const missing = skillGaps.filter(g => g.isMissing).length;
                const belowTarget = skillGaps.filter(g => !g.isMissing && !g.isMet).length;
                const onTarget = skillGaps.filter(g => g.isMet).length;
                const avgGapRaw = totalEvaluated > 0
                  ? skillGaps.reduce((sum, g) => sum + g.gapSize * 100, 0) / totalEvaluated
                  : 0;
                const alignmentScore = Math.round(Math.max(0, 100 - avgGapRaw - (missing / Math.max(totalEvaluated, 1)) * 50));

                return (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        Skill Gap Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-xs text-muted-foreground">Market Skills</p>
                          <p className="text-xl font-bold">{totalEvaluated}</p>
                        </div>
                        <div className="bg-destructive/5 rounded-lg p-3 text-center">
                          <p className="text-xs text-muted-foreground">Missing</p>
                          <p className="text-xl font-bold text-destructive">{missing}</p>
                        </div>
                        <div className="bg-accent/10 rounded-lg p-3 text-center">
                          <p className="text-xs text-muted-foreground">Below Target</p>
                          <p className="text-xl font-bold text-accent-foreground">{belowTarget}</p>
                        </div>
                        <div className="bg-primary/5 rounded-lg p-3 text-center">
                          <p className="text-xs text-muted-foreground">On Target</p>
                          <p className="text-xl font-bold text-primary">{onTarget}</p>
                        </div>
                        <div className="bg-muted/50 rounded-lg p-3 text-center">
                          <p className="text-xs text-muted-foreground">Avg. Gap</p>
                          <p className="text-xl font-bold">{Math.round(avgGapRaw)}%</p>
                        </div>
                        <div className={`rounded-lg p-3 text-center ${
                          alignment.level === "strong" ? "bg-primary/10" :
                          alignment.level === "moderate" ? "bg-accent/10" :
                          "bg-destructive/10"
                        }`}>
                          <p className="text-xs text-muted-foreground">Alignment</p>
                          <p className={`text-xl font-bold ${
                            alignment.level === "strong" ? "text-primary" :
                            alignment.level === "moderate" ? "text-accent-foreground" :
                            "text-destructive"
                          }`}>{alignmentScore}%</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })()}

              {/* Alignment Summary Banner */}
              <Card className={
                alignment.level === "strong" ? "border-primary/30 bg-primary/5" :
                alignment.level === "moderate" ? "border-accent/30 bg-accent/5" :
                "border-destructive/30 bg-destructive/5"
              }>
                <CardContent className="flex items-start gap-4 py-5">
                  {alignment.level === "strong" ? (
                    <CheckCircle2 className="h-8 w-8 text-primary shrink-0 mt-0.5" />
                  ) : alignment.level === "moderate" ? (
                    <TrendingUp className="h-8 w-8 text-accent-foreground shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-8 w-8 text-destructive shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h2 className="text-lg font-semibold mb-1">
                      {alignment.level === "strong" ? "Strong Market Alignment" :
                       alignment.level === "moderate" ? "Moderate Market Alignment" :
                       "Low Market Alignment"}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {alignment.level === "strong"
                        ? "You are well aligned with current labor market demand. The cards below highlight advanced specialization opportunities and skills to maintain."
                        : alignment.level === "moderate"
                        ? "You have some relevant skills, but several important gaps remain compared to industry expectations. Review the skill cards below for targeted development."
                        : "Your profile currently shows limited alignment with market demand. Developing the recommended skills below will improve your competitiveness."}
                    </p>
                    <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                      <span>Skill coverage: <span className="font-semibold text-foreground">{alignment.coverage}%</span></span>
                      <span>Avg. gap: <span className="font-semibold text-foreground">{alignment.averageGap}%</span></span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Analytics Charts */}
              {(() => {
                // Skill Gap Bar Chart data (top 10 by gap)
                const gapChartData = skillGaps
                  .filter(g => !g.isMet)
                  .slice(0, 10)
                  .map(g => ({
                    skill: g.skill.length > 12 ? g.skill.slice(0, 11) + "…" : g.skill,
                    "Your Level": g.userProficiency,
                    "Target": g.threshold,
                    gap: Math.round(g.gapSize * 100),
                  }));

                // Market demand vs user proficiency (top 8)
                const comparisonData = skillGaps.slice(0, 8).map(g => ({
                  skill: g.skill.length > 10 ? g.skill.slice(0, 9) + "…" : g.skill,
                  "Market Demand": g.frequency,
                  "Your Proficiency": g.userProficiency,
                }));

                // Distribution pie
                const beginner = skillGaps.filter(g => g.userProficiency > 0 && g.userProficiency <= 30).length;
                const intermediate = skillGaps.filter(g => g.userProficiency > 30 && g.userProficiency <= 60).length;
                const advanced = skillGaps.filter(g => g.userProficiency > 60).length;
                const missing = skillGaps.filter(g => g.isMissing).length;
                const distData = [
                  { name: "Missing", value: missing, fill: "hsl(var(--destructive))" },
                  { name: "Beginner", value: beginner, fill: "hsl(var(--accent))" },
                  { name: "Intermediate", value: intermediate, fill: "hsl(var(--primary))" },
                  { name: "Advanced", value: advanced, fill: "hsl(var(--secondary))" },
                ].filter(d => d.value > 0);

                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Skill Gap Bar Chart */}
                    {gapChartData.length > 0 && (
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-medium text-muted-foreground">Skill Gap Analysis</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={gapChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                              <YAxis type="category" dataKey="skill" width={90} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                              <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="Your Level" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                              <Bar dataKey="Target" fill="hsl(var(--muted-foreground))" opacity={0.4} radius={[0, 4, 4, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    )}

                    {/* Market Demand vs User Proficiency */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Market Demand vs Your Skills</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart data={comparisonData} margin={{ left: 10, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="skill" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                            <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="Market Demand" fill="hsl(var(--destructive))" opacity={0.7} radius={[4, 4, 0, 0]} />
                            <Bar dataKey="Your Proficiency" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Skill Level Distribution */}
                    {distData.length > 0 && (
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-medium text-muted-foreground">Skill Level Distribution</CardTitle>
                        </CardHeader>
                        <CardContent className="flex items-center justify-center">
                          <ResponsiveContainer width="100%" height={220}>
                            <PieChart>
                              <Pie data={distData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                                {distData.map((entry, i) => (
                                  <Cell key={i} fill={entry.fill} />
                                ))}
                              </Pie>
                              <Tooltip contentStyle={{ background: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                            </PieChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                );
              })()}

              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                {skillGaps.filter(g => !g.isMet).length} skill gap{skillGaps.filter(g => !g.isMet).length !== 1 ? "s" : ""} identified
                {skillGaps.filter(g => g.isMet).length > 0 && ` · ${skillGaps.filter(g => g.isMet).length} skill${skillGaps.filter(g => g.isMet).length !== 1 ? "s" : ""} on target`}
                 — prioritized by market frequency and gap size.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {skillGaps.map((gap) => {
                  const resources = getResources(gap.skill);
                  return (
                    <Card
                      key={gap.skill}
                      className="hover:shadow-md transition-shadow cursor-pointer group"
                      onClick={() => { setSelectedSkill(gap); setModalOpen(true); }}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-lg">{gap.skill}</CardTitle>
                          <div className="flex items-center gap-2">
                            <Badge className={demandColor(gap.demandLevel)}>{gap.demandLevel} Demand</Badge>
                            <Sparkles className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Appears in <span className="font-semibold text-foreground">{gap.frequency}%</span> of target job postings
                        </p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Proficiency vs Threshold */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              {gap.isMet ? (
                                <span className="text-primary font-medium">✓ On target: {gap.userProficiency}%</span>
                              ) : gap.isMissing ? "Missing from profile" : `Your proficiency: ${gap.userProficiency}%`}
                            </span>
                            <span className="text-muted-foreground">Target: {gap.threshold}%</span>
                          </div>
                          <div className="relative">
                            <Progress value={gap.userProficiency} className="h-2" />
                            <div
                              className="absolute top-0 h-2 w-0.5 bg-foreground/60"
                              style={{ left: `${gap.threshold}%` }}
                            />
                          </div>
                          {!gap.isMet && (
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>Gap: {Math.round(gap.gapSize * 100)}%</span>
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <span>~{gap.estimatedWeeks} weeks to close</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Resource Categories */}
                        <div className="space-y-2 pt-2 border-t border-border">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Suggested Resources</p>
                          <div className="space-y-1.5">
                            <div className="flex items-start gap-2 text-sm">
                              <BookOpen className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                              <span>Learn: {resources.platforms.join(", ")}</span>
                            </div>
                            <div className="flex items-start gap-2 text-sm">
                              <TrendingUp className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                              <span>Practice: {resources.practice.join(", ")}</span>
                            </div>
                            {resources.certifications.length > 0 && (
                              <div className="flex items-start gap-2 text-sm">
                                <ExternalLink className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                                <span>Certify: {resources.certifications.join(", ")}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Project Idea */}
                        <div className="bg-muted/50 rounded-md p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">💡 Project Idea</p>
                          <p className="text-sm">{resources.projectIdeas[0]}</p>
                        </div>

                        <div className="flex items-center justify-between">
                          <p className="text-xs text-muted-foreground italic">
                            Based on labor market analytics and skill gap computation.
                          </p>
                          <span className="text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                            <Sparkles className="h-3 w-3" /> Explain
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      <SkillExplainModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        skillGap={selectedSkill}
        matchedCareers={matchedCareers}
        userProfile={userProfile}
      />

      <Footer />
    </div>
  );
};

export default Learning;
