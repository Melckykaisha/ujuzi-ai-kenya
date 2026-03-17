import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminRole } from "@/hooks/useAdminRole";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminStatsCards } from "@/components/admin/AdminStatsCards";
import { AdminUserTable } from "@/components/admin/AdminUserTable";
import { AdminActivityLogs } from "@/components/admin/AdminActivityLogs";
import { AdminCharts } from "@/components/admin/AdminCharts";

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
  top_skills: { skill: string; count: number }[] | null;
  recent_profiles: { full_name: string; email: string; created_at: string }[] | null;
  recent_conversations: { title: string; created_at: string }[] | null;
}

interface UserRow {
  user_id: string;
  full_name: string;
  email: string;
  status: string;
  created_at: string;
  profile_completed: boolean;
}

interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  details: string | null;
  created_at: string;
  full_name: string;
  email: string;
}

const Admin = () => {
  const navigate = useNavigate();
  const { isAdmin, loading: roleLoading } = useAdminRole();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    const [statsRes, usersRes, logsRes] = await Promise.all([
      supabase.rpc("admin_get_stats"),
      supabase.rpc("admin_get_users"),
      supabase.rpc("admin_get_activity_logs", { _limit: 50 }),
    ]);

    if (!statsRes.error && statsRes.data) setStats(statsRes.data as unknown as AdminStats);
    if (!usersRes.error && usersRes.data) setUsers((usersRes.data as unknown as UserRow[]) || []);
    if (!logsRes.error && logsRes.data) setActivityLogs((logsRes.data as unknown as ActivityLog[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (roleLoading) return;
    if (isAdmin === false) {
      navigate("/", { replace: true });
      return;
    }
    if (isAdmin) fetchAll();
  }, [isAdmin, roleLoading, navigate, fetchAll]);

  if (roleLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!stats) return null;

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

        <AdminStatsCards stats={stats} />

        <Tabs defaultValue="users">
          <TabsList>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="activity">Activity Logs</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-4">
            <AdminUserTable users={users} onRefresh={fetchAll} />
          </TabsContent>

          <TabsContent value="activity" className="mt-4">
            <AdminActivityLogs logs={activityLogs} />
          </TabsContent>

          <TabsContent value="analytics" className="mt-4 space-y-4">
            <AdminCharts
              topSkills={stats.top_skills}
              totalUsers={stats.total_users}
              completedProfiles={stats.completed_profiles}
              totalMessages={stats.total_messages}
              expiredConversations={stats.expired_conversations}
              blockedUsers={stats.blocked_users}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Admin;
