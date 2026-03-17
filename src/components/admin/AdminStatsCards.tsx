import { Card, CardContent } from "@/components/ui/card";
import { Users, MessageSquare, Brain, TrendingUp, ShieldBan, UserCheck } from "lucide-react";

interface AdminStats {
  total_users: number;
  new_users_today: number;
  new_users_week: number;
  completed_profiles: number;
  blocked_users: number;
  active_users: number;
  total_conversations: number;
  total_messages: number;
  active_ai_users: number;
  expired_conversations: number;
}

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

export const AdminStatsCards = ({ stats }: { stats: AdminStats }) => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
    <StatCard icon={Users} label="Total Users" value={stats.total_users} sub={`+${stats.new_users_today} today`} />
    <StatCard icon={TrendingUp} label="New This Week" value={stats.new_users_week} sub="Last 7 days" />
    <StatCard icon={UserCheck} label="Active Users" value={stats.active_users} sub="Active accounts" />
    <StatCard icon={ShieldBan} label="Blocked" value={stats.blocked_users} sub="Blocked accounts" />
    <StatCard icon={MessageSquare} label="Conversations" value={stats.total_conversations} sub={`${stats.total_messages} messages`} />
    <StatCard icon={Brain} label="AI Users" value={stats.active_ai_users} sub="Last 7 days" />
  </div>
);
