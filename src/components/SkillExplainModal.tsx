import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2, BarChart3, Clock, TrendingUp } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";

interface SkillGap {
  skill: string;
  frequency: number;
  demandLevel: "High" | "Medium" | "Low";
  threshold: number;
  userProficiency: number;
  gapSize: number;
  estimatedWeeks: number;
  isMissing: boolean;
}

interface MatchedCareer {
  title: string;
  match: number;
  skills?: string[];
}

interface SkillExplainModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  skillGap: SkillGap | null;
  matchedCareers: MatchedCareer[];
  userProfile: { degree?: string; skills?: string[]; interests?: string[] } | null;
}

const demandColor = (level: "High" | "Medium" | "Low") => {
  switch (level) {
    case "High": return "bg-destructive/10 text-destructive border-destructive/20";
    case "Medium": return "bg-primary/10 text-primary border-primary/20";
    case "Low": return "bg-muted text-muted-foreground border-border";
  }
};

/** Parse SSE text format returned by the AI gateway */
const parseSSEText = (text: string): string | null => {
  let content = "";
  const lines = text.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data: ")) continue;
    const chunk = trimmed.slice(6);
    if (chunk === "[DONE]") continue;
    try {
      const parsed = JSON.parse(chunk);
      const delta = parsed.choices?.[0]?.delta?.content || parsed.choices?.[0]?.message?.content || "";
      content += delta;
    } catch {
      // skip
    }
  }
  return content || null;
};

/** Build a fallback explanation when the AI call fails */
const buildFallbackExplanation = (
  skillGap: SkillGap,
  relevantCareers: MatchedCareer[]
): string => {
  const careerNames = relevantCareers.map(c => c.title).slice(0, 3);
  const careerStr = careerNames.length > 0
    ? `Developing this skill can improve eligibility for roles such as ${careerNames.join(", ")}.`
    : "";

  if (skillGap.isMissing) {
    return `**${skillGap.skill}** appears in approximately **${skillGap.frequency}%** of technology job postings in Kenya. Your current profile does not list ${skillGap.skill} proficiency, while the recommended industry threshold is **${skillGap.threshold}%**. This creates a skill gap of **${skillGap.threshold}%**. Estimated time to close this gap is approximately **${skillGap.estimatedWeeks} weeks**. ${careerStr}`;
  }

  const gapPercent = Math.round(skillGap.gapSize * 100);
  return `**${skillGap.skill}** appears in approximately **${skillGap.frequency}%** of technology job postings in Kenya. Your current proficiency is **${skillGap.userProficiency}%**, while the recommended industry threshold is **${skillGap.threshold}%**. This leaves a remaining gap of **${gapPercent}%**. Estimated time to close this gap is approximately **${skillGap.estimatedWeeks} weeks**. ${careerStr}`;
};

const SkillExplainModal = ({ open, onOpenChange, skillGap, matchedCareers, userProfile }: SkillExplainModalProps) => {
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open || !skillGap) {
      setExplanation("");
      setError(null);
      return;
    }

    const fetchExplanation = async () => {
      setLoading(true);
      setExplanation("");
      setError(null);

      abortRef.current = new AbortController();

      try {
        // Filter careers that require this skill
        const relevantCareers = matchedCareers.filter(c =>
          c.skills?.some(s => s.toLowerCase() === skillGap.skill.toLowerCase())
        );

        const gapPercent = Math.round(skillGap.gapSize * 100);

        const response = await supabase.functions.invoke("skill-explain", {
          body: {
            skillGap: {
              skill: skillGap.skill,
              userProficiency: skillGap.userProficiency,
              threshold: skillGap.threshold,
              gapSize: gapPercent,
              frequency: skillGap.frequency,
              demandLevel: skillGap.demandLevel,
              isMissing: skillGap.isMissing,
              estimatedWeeks: skillGap.estimatedWeeks,
            },
            matchedCareers: relevantCareers,
            userProfile,
          },
        });

        if (response.error) {
          throw new Error(response.error.message || "Failed to generate explanation");
        }

        const data = response.data;

        // supabase.functions.invoke may return a string (SSE text), an object, or a ReadableStream
        if (typeof data === "string") {
          // Parse SSE text: extract content from "data: {json}" lines
          const parsed = parseSSEText(data);
          if (parsed) {
            setExplanation(parsed);
          } else {
            setExplanation(data);
          }
        } else if (data instanceof ReadableStream) {
          // Stream handling
          const reader = data.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data: ")) continue;
              const chunk = trimmed.slice(6);
              if (chunk === "[DONE]") continue;

              try {
                const parsed = JSON.parse(chunk);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  setExplanation(prev => prev + content);
                }
              } catch {
                // skip malformed chunks
              }
            }
          }
        } else if (data?.choices?.[0]?.message?.content) {
          setExplanation(data.choices[0].message.content);
        } else {
          // Build a fallback explanation from the data we have
          setExplanation(buildFallbackExplanation(skillGap, relevantCareers));
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setError(err.message || "Failed to generate explanation");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExplanation();

    return () => {
      abortRef.current?.abort();
    };
  }, [open, skillGap]);

  if (!skillGap) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <BarChart3 className="h-5 w-5 text-primary" />
            <span>{skillGap.skill} — Explainable Analysis</span>
          </DialogTitle>
        </DialogHeader>

        {/* Summary metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-xs text-muted-foreground">Proficiency</p>
            <p className="text-lg font-bold">{skillGap.isMissing ? "—" : `${skillGap.userProficiency}%`}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-xs text-muted-foreground">Threshold</p>
            <p className="text-lg font-bold">{skillGap.threshold}%</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-xs text-muted-foreground">Gap</p>
            <p className="text-lg font-bold text-destructive">{Math.round(skillGap.gapSize * 100)}%</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-3 text-center">
            <p className="text-xs text-muted-foreground">Est. Time</p>
            <p className="text-lg font-bold flex items-center justify-center gap-1">
              <Clock className="h-4 w-4" />
              {skillGap.estimatedWeeks}w
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {skillGap.isMissing ? "Missing from profile" : `Current: ${skillGap.userProficiency}%`}
            </span>
            <div className="flex items-center gap-2">
              <Badge className={demandColor(skillGap.demandLevel)}>{skillGap.demandLevel} Demand</Badge>
              <span className="text-muted-foreground flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                {skillGap.frequency}% of postings
              </span>
            </div>
          </div>
          <div className="relative">
            <Progress value={skillGap.userProficiency} className="h-2.5" />
            <div
              className="absolute top-0 h-2.5 w-0.5 bg-foreground/60"
              style={{ left: `${skillGap.threshold}%` }}
            />
          </div>
        </div>

        {/* AI explanation */}
        <div className="border-t pt-4">
          {loading && !explanation && (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-3 text-muted-foreground">Generating explainable analysis...</span>
            </div>
          )}
          {error && (
            <p className="text-destructive text-sm text-center py-6">{error}</p>
          )}
          {explanation && (
            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown>{explanation}</ReactMarkdown>
            </div>
          )}
          {!loading && !error && !explanation && (
            <p className="text-muted-foreground text-sm text-center py-6">No explanation available.</p>
          )}
        </div>

        <p className="text-xs text-muted-foreground italic mt-2">
          Analysis generated from quantified skill gap data and labor market analytics. This is decision-support guidance, not a guarantee of outcomes.
        </p>
      </DialogContent>
    </Dialog>
  );
};

export default SkillExplainModal;
