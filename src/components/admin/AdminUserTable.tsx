import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Users, ShieldBan, ShieldCheck, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserRow {
  user_id: string;
  full_name: string;
  email: string;
  status: string;
  created_at: string;
  profile_completed: boolean;
}

interface AdminUserTableProps {
  users: UserRow[];
  onRefresh: () => void;
}

export const AdminUserTable = ({ users, onRefresh }: AdminUserTableProps) => {
  const { toast } = useToast();
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    setActionLoading(userId);
    const newStatus = currentStatus === "active" ? "blocked" : "active";
    const { error } = await supabase.rpc("admin_set_user_status", {
      _target_user_id: userId,
      _status: newStatus,
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `User ${newStatus === "blocked" ? "blocked" : "unblocked"}` });
      onRefresh();
    }
    setActionLoading(null);
  };

  const handleDelete = async (userId: string) => {
    setActionLoading(userId);
    const { error } = await supabase.rpc("admin_delete_user", { _target_user_id: userId });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "User deleted permanently" });
      onRefresh();
    }
    setActionLoading(null);
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString();

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          User Management
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Profile</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">No users found</TableCell>
                </TableRow>
              )}
              {users.map((u) => (
                <TableRow key={u.user_id}>
                  <TableCell className="font-medium">{u.full_name}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={u.status === "active" ? "default" : "destructive"} className="text-xs">
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.profile_completed ? "secondary" : "outline"} className="text-xs">
                      {u.profile_completed ? "Complete" : "Incomplete"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{formatDate(u.created_at)}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      size="sm"
                      variant={u.status === "active" ? "outline" : "secondary"}
                      onClick={() => handleToggleStatus(u.user_id, u.status)}
                      disabled={actionLoading === u.user_id}
                      className="h-7 px-2 text-xs"
                    >
                      {u.status === "active" ? (
                        <><ShieldBan className="h-3 w-3 mr-1" />Block</>
                      ) : (
                        <><ShieldCheck className="h-3 w-3 mr-1" />Unblock</>
                      )}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" disabled={actionLoading === u.user_id}>
                          <Trash2 className="h-3 w-3 mr-1" />Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete User</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete {u.full_name} ({u.email}) and all their data. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(u.user_id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
