import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { User, Settings, LogOut, Moon, Sun, Menu } from "lucide-react";
import { useTheme } from "next-themes";
import { supabase } from "@/integrations/supabase/client";
import ujuziLogo from "@/assets/ujuzi-logo.png";

const Header = ({ showNavigation = true }: { showNavigation?: boolean }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [userInitials, setUserInitials] = useState("U");

  useEffect(() => {
    const fetchUserName = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("user_id", user.id)
          .maybeSingle();
        
        if (data?.full_name) {
          const nameParts = data.full_name.split(" ");
          const initials = nameParts
            .slice(0, 2)
            .map((n: string) => n[0])
            .join("")
            .toUpperCase();
          setUserInitials(initials);
        }
      }
    };

    fetchUserName();
  }, []);
  
  const navItems = [
    { name: "Home", path: "/" },
    { name: "Career Paths", path: "/career-paths" },
    { name: "Market-Aligned skill Development", path: "/learning" },
    { name: "Profile", path: "/profile" },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/landing");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-card border-b border-border">
      <div className="container mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Mobile hamburger menu */}
          {showNavigation && (
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="p-4 border-b border-border">
                  <SheetTitle className="flex items-center gap-2">
                    <img src={ujuziLogo} alt="Ujuzi-AI" className="h-8 w-8 rounded-lg" />
                    <span className="gradient-text font-bold">Ujuzi-AI</span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col p-2">
                  {navItems.map((item) => (
                    <SheetClose asChild key={item.path}>
                      <Link to={item.path}>
                        <Button
                          variant={isActive(item.path) ? "default" : "ghost"}
                          className="w-full justify-start font-medium"
                        >
                          {item.name}
                        </Button>
                      </Link>
                    </SheetClose>
                  ))}
                  <div className="border-t border-border my-2" />
                  <SheetClose asChild>
                    <Link to="/settings">
                      <Button variant="ghost" className="w-full justify-start font-medium">
                        <Settings className="mr-2 h-4 w-4" />
                        Settings
                      </Button>
                    </Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button variant="ghost" className="w-full justify-start font-medium text-destructive" onClick={handleLogout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Log out
                    </Button>
                  </SheetClose>
                </nav>
              </SheetContent>
            </Sheet>
          )}

          <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <img src={ujuziLogo} alt="Ujuzi-AI" className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-background dark:bg-muted p-0.5 sm:p-1" />
            <span className="text-lg sm:text-xl font-bold gradient-text">Ujuzi-AI</span>
          </Link>
        </div>

        {showNavigation && (
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path}>
                <Button
                  variant={isActive(item.path) ? "default" : "ghost"}
                  className="font-medium"
                >
                  {item.name}
                </Button>
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-1 sm:gap-2">
            <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
            />
            <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-full">
                <Avatar className="h-8 w-8 sm:h-10 sm:w-10">
                  <AvatarImage src="" alt="User" />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs sm:text-sm">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/profile" className="flex items-center">
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/settings" className="flex items-center">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export default Header;
