import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminRole } from "@/hooks/useAdminRole";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, MessageSquare, Brain, Activity, TrendingUp, BarChart3, Clock, AlertTriangle } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface AdminStats {
  total_users: number;
  new_users_today: number;
  new_users_week: number;
  completed_profiles: number;
  total_conversations: number;
  total_messages: number;
  active_ai_users: number;
  expired_conversations: number;
  top_skills: { skill: string; count: number }[] | null;
  recent_profiles: { full_name: string; email: string; created_at: string }[] | null;
  recent_conversations: { title: string; created_at: string }[] | null;
}

const CHART_COLORS = [
  "hsl(217 89% 61%)",
  "hsl(142 71% 45%)",
  "hsl(45 100% 51%)",
  "hsl(0 84% 60%)",
  "hsl(280 65% 60%)",
  "hsl(190 80% 50%)",
  "hsl(330 70% 55%)",
  "hsl(160 60% 45%)",
];

const Admin = () => {
  const navigate = useNavigate();
  const { isAdmin, loading: roleLoading } = useAdminRole();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (roleLoading) return;
    if (isAdmin === false) {
      navigate("/", { replace: true });
      return;
    }
    if (isAdmin) fetchStats();
  }, [isAdmin, roleLoading, navigate]);

  const fetchStats = async () => {
    const { data, error } = await supabase.rpc("admin_get_stats");
    if (!error && data) {
      setStats(data as unknown as AdminStats);
    }
    setLoading(false);
  };

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!stats) return null;

  const skillsChartData = (stats.top_skills || []).slice(0, 8).map((s) => ({
    name: s.skill.length > 12 ? s.skill.slice(0, 12) + "…" : s.skill,
    value: s.count,
  }));

  const skillsChartConfig = Object.fromEntries(
    skillsChartData.map((s, i) => [s.name, { label: s.name, color: CHART_COLORS[i % CHART_COLORS.length] }])
  );

  const userPieData = [
    { name: "Completed", value: stats.completed_profiles, fill: "hsl(142 71% 45%)" },
    { name: "Incomplete", value: Math.max(0, stats.total_users - stats.completed_profiles), fill: "hsl(220 14% 80%)" },
  ];

  const pieConfig = {
    Completed: { label: "Completed", color: "hsl(142 71% 45%)" },
    Incomplete: { label: "Incomplete", color: "hsl(220 14% 80%)" },
  };

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header showNavigation={false} />
      <main className="container mx-auto px-4 pt-20 pb-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-1">Ujuzi AI Platform Analytics</p>
          </div>
          <Badge variant="outline" className="border-primary text-primary">Admin</Badge>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <StatCard icon={Users} label="Total Users" value={stats.total_users} sub={`+${stats.new_users_today} today`} />
          <StatCard icon={TrendingUp} label="New This Week" value={stats.new_users_week} sub="Last 7 days" />
          <StatCard icon={MessageSquare} label="Conversations" value={stats.total_conversations} sub={`${stats.total_messages} messages`} />
          <StatCard icon={Brain} label="Active AI Users" value={stats.active_ai_users} sub="Last 7 days" />
        </div>

        {/* Charts Row */}
        <div className="grid md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                Top Skills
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
                <Users className="h-4 w-4 text-secondary" />
                Profile Completion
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

        {/* System + Activity Row */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                System Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SystemRow icon={MessageSquare} label="Total Messages" value={stats.total_messages} />
              <SystemRow icon={Clock} label="Expired Conversations" value={stats.expired_conversations} />
              <SystemRow icon={Users} label="Completed Profiles" value={stats.completed_profiles} />
              <SystemRow icon={AlertTriangle} label="Pending Profiles" value={Math.max(0, stats.total_users - stats.completed_profiles)} />
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {(stats.recent_profiles || []).map((p, i) => (
                  <div key={`p-${i}`} className="flex items-center justify-between p-2 rounded-md bg-muted/50 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-xs">Profile</Badge>
                      <span className="text-foreground font-medium">{p.full_name}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">{formatTimeAgo(p.created_at)}</span>
                  </div>
                ))}
                {(stats.recent_conversations || []).map((c, i) => (
                  <div key={`c-${i}`} className="flex items-center justify-between p-2 rounded-md bg-muted/50 text-sm">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">Chat</Badge>
                      <span className="text-foreground font-medium truncate max-w-[200px]">{c.title}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">{formatTimeAgo(c.created_at)}</span>
                  </div>
                ))}
                {!(stats.recent_profiles?.length || stats.recent_conversations?.length) && (
                  <p className="text-sm text-muted-foreground text-center py-4">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, sub }: { icon: any; label: string; value: number; sub: string }) => (
  <Card>
    <CardContent className="p-4 sm:p-6">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="h-4 w-4 text-primary" />
        <span className="text-xs sm:text-sm text-muted-foreground">{label}</span>
      </div>
      <p className="text-xl sm:text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </CardContent>
  </Card>
);

const SystemRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: number }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </div>
    <span className="text-sm font-semibold text-foreground">{value}</span>
  </div>
);

export default Admin;
