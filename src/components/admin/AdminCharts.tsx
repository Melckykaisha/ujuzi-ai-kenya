import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart3, Users, Activity, MessageSquare, Clock, AlertTriangle } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, PieChart, Pie, Cell } from "recharts";

const CHART_COLORS = [
  "hsl(217 89% 61%)", "hsl(142 71% 45%)", "hsl(45 100% 51%)", "hsl(0 84% 60%)",
  "hsl(280 65% 60%)", "hsl(190 80% 50%)", "hsl(330 70% 55%)", "hsl(160 60% 45%)",
];

interface AdminChartsProps {
  topSkills: { skill: string; count: number }[] | null;
  totalUsers: number;
  completedProfiles: number;
  totalMessages: number;
  expiredConversations: number;
  blockedUsers: number;
}

const SystemRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: number }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </div>
    <span className="text-sm font-semibold text-foreground">{value}</span>
  </div>
);

export const AdminCharts = ({ topSkills, totalUsers, completedProfiles, totalMessages, expiredConversations, blockedUsers }: AdminChartsProps) => {
  const skillsChartData = (topSkills || []).slice(0, 8).map((s) => ({
    name: s.skill.length > 12 ? s.skill.slice(0, 12) + "…" : s.skill,
    value: s.count,
  }));

  const skillsChartConfig = Object.fromEntries(
    skillsChartData.map((s, i) => [s.name, { label: s.name, color: CHART_COLORS[i % CHART_COLORS.length] }])
  );

  const userPieData = [
    { name: "Completed", value: completedProfiles, fill: "hsl(142 71% 45%)" },
    { name: "Incomplete", value: Math.max(0, totalUsers - completedProfiles), fill: "hsl(220 14% 80%)" },
  ];

  const pieConfig = {
    Completed: { label: "Completed", color: "hsl(142 71% 45%)" },
    Incomplete: { label: "Incomplete", color: "hsl(220 14% 80%)" },
  };

  return (
    <>
      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />Top Skills
            </CardTitle>
            <CardDescription>Most common skills across users</CardDescription>
          </CardHeader>
          <CardContent>
            {skillsChartData.length > 0 ? (
              <ChartContainer config={skillsChartConfig} className="h-[250px] w-full">
                <BarChart data={skillsChartData} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {skillsChartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No skill data yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-secondary" />Profile Completion
            </CardTitle>
            <CardDescription>Completed vs incomplete profiles</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <ChartContainer config={pieConfig} className="h-[250px] w-full max-w-[300px]">
              <PieChart>
                <Pie data={userPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} strokeWidth={2}>
                  {userPieData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
            <SystemRow icon={MessageSquare} label="Total Messages" value={totalMessages} />
            <SystemRow icon={Clock} label="Expired Conversations" value={expiredConversations} />
            <SystemRow icon={Users} label="Completed Profiles" value={completedProfiles} />
            <SystemRow icon={AlertTriangle} label="Blocked Users" value={blockedUsers} />
          </div>
        </CardContent>
      </Card>
    </>
  );
};
