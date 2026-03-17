import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

const PUBLIC_ROUTES = ["/landing"];
const ADMIN_ONLY_ROUTES = ["/admin"];
const USER_ONLY_ROUTES = ["/", "/career-paths", "/learning", "/profile", "/profile-builder", "/settings"];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [roleChecked, setRoleChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setRoleChecked(false);
        setIsAdmin(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check role and blocked status once we have a session
  useEffect(() => {
    if (session === undefined || !session || roleChecked) return;

    const checkAccess = async () => {
      // Check if user is blocked
      const { data: profile } = await supabase
        .from("profiles")
        .select("status")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (profile?.status === "blocked") {
        await supabase.auth.signOut();
        setSession(null);
        setRoleChecked(true);
        return;
      }

      // Check admin role
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      setIsAdmin(!!roleData);
      setRoleChecked(true);
    };

    checkAccess();
  }, [session, roleChecked]);

  // Handle routing based on role
  useEffect(() => {
    if (session === undefined || !roleChecked) return;

    const path = location.pathname;
    const isPublicRoute = PUBLIC_ROUTES.includes(path);

    if (!session && !isPublicRoute) {
      navigate("/landing", { replace: true });
      return;
    }

    if (session && isPublicRoute) {
      navigate(isAdmin ? "/admin" : "/", { replace: true });
      return;
    }

    if (session && isAdmin && USER_ONLY_ROUTES.includes(path)) {
      navigate("/admin", { replace: true });
      return;
    }

    if (session && !isAdmin && ADMIN_ONLY_ROUTES.includes(path)) {
      navigate("/", { replace: true });
      return;
    }
  }, [session, roleChecked, isAdmin, location.pathname, navigate]);

  if (session === undefined || (session && !roleChecked)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
