import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity } from "lucide-react";

interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  details: string | null;
  created_at: string;
  full_name: string;
  email: string;
}

const formatTimeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const actionBadgeVariant = (action: string) => {
  if (action.includes("profile")) return "secondary";
  if (action.includes("skill")) return "default";
  if (action.includes("conversation") || action.includes("message")) return "outline";
  return "secondary";
};

export const AdminActivityLogs = ({ logs }: { logs: ActivityLog[] }) => (
  <Card>
    <CardHeader className="pb-2">
      <CardTitle className="text-base flex items-center gap-2">
        <Activity className="h-4 w-4 text-primary" />
        Activity Logs
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-2 max-h-[350px] overflow-y-auto">
        {logs.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">No activity logged yet</p>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50 text-sm">
            <div className="flex items-center gap-2 min-w-0">
              <Badge variant={actionBadgeVariant(log.action)} className="text-xs shrink-0">
                {log.action}
              </Badge>
              <span className="text-foreground font-medium truncate">{log.full_name || "Unknown"}</span>
              {log.details && <span className="text-muted-foreground truncate max-w-[200px]">— {log.details}</span>}
            </div>
            <span className="text-muted-foreground text-xs shrink-0 ml-2">{formatTimeAgo(log.created_at)}</span>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);
