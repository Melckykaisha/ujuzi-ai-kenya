import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, DollarSign, Building2, Sparkles } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";

export interface CareerMarketData {
  id: string;
  title: string;
  category: string;
  demand: "High" | "Medium" | "Low";
  growth: string;
  salaryStats: {
    min: number;
    median: number;
    max: number;
  };
  skillFrequency: Array<{
    skill: string;
    frequency: number;
  }>;
  companies: string[];
  description: string;
}

interface UserProfile {
  degree?: string;
  skills?: string[];
  interests?: string[];
}

interface CareerDetailModalProps {
  career: CareerMarketData | null;
  isOpen: boolean;
  onClose: () => void;
  userProfile?: UserProfile | null;
}

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--secondary))",
  "hsl(142, 76%, 36%)",
  "hsl(38, 92%, 50%)",
  "hsl(280, 65%, 60%)",
  "hsl(190, 90%, 50%)",
];

const CareerDetailModal = ({ career, isOpen, onClose, userProfile }: CareerDetailModalProps) => {
  const [aiExplanation, setAiExplanation] = useState("");
  const [isLoadingAI, setIsLoadingAI] = useState(false);

  useEffect(() => {
    if (isOpen && career) {
      generateAIExplanation();
    } else {
      setAiExplanation("");
    }
  }, [isOpen, career?.id]);

  const generateAIExplanation = async () => {
    if (!career) return;

    setIsLoadingAI(true);
    setAiExplanation("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/career-explain`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            careerData: career,
            userProfile: userProfile,
          }),
        }
      );

      if (!response.ok || !response.body) {
        throw new Error("Failed to get AI explanation");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              setAiExplanation((prev) => prev + content);
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (error) {
      console.error("Error generating AI explanation:", error);
      setAiExplanation("Unable to generate insights at this time. Please try again later.");
    } finally {
      setIsLoadingAI(false);
    }
  };

  if (!career) return null;

  const salaryData = [
    { name: "Min", value: career.salaryStats.min, label: `KSh ${(career.salaryStats.min / 1000).toFixed(0)}K` },
    { name: "Median", value: career.salaryStats.median, label: `KSh ${(career.salaryStats.median / 1000).toFixed(0)}K` },
    { name: "Max", value: career.salaryStats.max, label: `KSh ${(career.salaryStats.max / 1000).toFixed(0)}K` },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-2xl font-bold">{career.title}</DialogTitle>
              <p className="text-muted-foreground mt-1">{career.category}</p>
            </div>
            <Badge
              variant={career.demand === "High" ? "default" : "secondary"}
              className="text-sm"
            >
              {career.demand} Demand
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Data Source Notice */}
          <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground border border-border">
            <p className="italic">
              📊 Data derived from labor market analysis using scraped Kenyan job postings and validated against published labor reports.
            </p>
          </div>

          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center gap-2 text-primary mb-2">
                <TrendingUp className="h-5 w-5" />
                <span className="font-semibold">Growth Rate</span>
              </div>
              <p className="text-2xl font-bold">{career.growth}</p>
              <p className="text-sm text-muted-foreground">Annual job growth</p>
            </div>

            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center gap-2 text-secondary mb-2">
                <DollarSign className="h-5 w-5" />
                <span className="font-semibold">Median Salary</span>
              </div>
              <p className="text-2xl font-bold">KSh {career.salaryStats.median.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Per month</p>
            </div>

            <div className="bg-card border rounded-lg p-4">
              <div className="flex items-center gap-2 text-primary mb-2">
                <Building2 className="h-5 w-5" />
                <span className="font-semibold">Top Employers</span>
              </div>
              <p className="text-sm font-medium">{career.companies.slice(0, 3).join(", ")}</p>
              {career.companies.length > 3 && (
                <p className="text-sm text-muted-foreground">+{career.companies.length - 3} more</p>
              )}
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Skill Frequency Chart */}
            <div className="bg-card border rounded-lg p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                🎯 Skill Frequency in Job Postings
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={career.skillFrequency}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                  >
                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                    <YAxis dataKey="skill" type="category" width={75} tick={{ fontSize: 12 }} />
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, "Frequency"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="frequency" radius={[0, 4, 4, 0]}>
                      {career.skillFrequency.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Salary Distribution */}
            <div className="bg-card border rounded-lg p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                💰 Salary Distribution (Monthly)
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salaryData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <XAxis dataKey="name" />
                    <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                    <Tooltip
                      formatter={(value: number) => [`KSh ${value.toLocaleString()}`, "Salary"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                      <Cell fill="hsl(var(--muted-foreground))" />
                      <Cell fill="hsl(var(--primary))" />
                      <Cell fill="hsl(var(--secondary))" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground mt-2">
                <span>Entry Level</span>
                <span>Mid-Level</span>
                <span>Senior</span>
              </div>
            </div>
          </div>

          {/* AI Explanation Section */}
          <div className="bg-gradient-to-br from-primary/5 to-secondary/5 border border-primary/20 rounded-lg p-6">
            <h3 className="font-semibold mb-4 flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Market Insights
            </h3>
            
            {isLoadingAI && !aiExplanation ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[90%]" />
                <Skeleton className="h-4 w-[80%]" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-[85%]" />
              </div>
            ) : (
              <div className="prose prose-sm max-w-none dark:prose-invert">
                <ReactMarkdown>{aiExplanation}</ReactMarkdown>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CareerDetailModal;
