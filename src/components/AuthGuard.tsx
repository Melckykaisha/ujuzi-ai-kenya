import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

const PUBLIC_ROUTES = ["/landing"];

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [checkedAdmin, setCheckedAdmin] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setCheckedAdmin(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;

    const isPublicRoute = PUBLIC_ROUTES.includes(location.pathname);

    if (!session && !isPublicRoute) {
      navigate("/landing", { replace: true });
      return;
    }

    if (session && isPublicRoute && !checkedAdmin) {
      // Check admin role on login
      setCheckedAdmin(true);
      supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle()
        .then(({ data }) => {
          navigate(data ? "/admin" : "/", { replace: true });
        });
      return;
    }

    if (!session && !isPublicRoute) {
      navigate("/landing", { replace: true });
    }
  }, [session, location.pathname, navigate, checkedAdmin]);

  // Still loading auth state
  if (session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return <>{children}</>;
};

export default AuthGuard;
