import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, Sparkles, TrendingUp, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
const Landing = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    // Check if user is already logged in and has completed profile
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Check if user has completed their profile
        const { data: profile } = await supabase
          .from("profiles")
          .select("university, degree, graduation_year")
          .eq("user_id", session.user.id)
          .single();

        // If profile exists and has required fields, go to main page
        if (profile && profile.university && profile.degree && profile.graduation_year) {
          navigate("/");
        } else {
          // Otherwise, go to profile builder
          navigate("/profile-builder");
        }
      }
    };

    checkSession();
  }, [navigate]);

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      toast({
        title: "Sign in failed",
        description: error.message,
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Check if user has a profile
    if (data.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", data.user.id)
        .single();

      if (profile) {
        toast({
          title: "Welcome back!",
          description: "You've successfully signed in."
        });
        navigate("/");
      } else {
        toast({
          title: "Welcome!",
          description: "Let's complete your profile."
        });
        navigate("/profile-builder");
      }
    }
    
    setIsLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    // First, ensure we're signed out to avoid conflicts
    await supabase.auth.signOut();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: name,
        },
      },
    });

    if (error) {
      toast({
        title: "Sign up failed",
        description: error.message,
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Only navigate if we actually created a new user
    if (data.user) {
      toast({
        title: "Account created!",
        description: "Welcome to Ujuzi-AI. Let's build your profile."
      });
      // Wait a moment for the profile to be created by the trigger
      setTimeout(() => {
        navigate("/profile-builder");
      }, 500);
    }
    
    setIsLoading(false);
  };
  return <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Conversion Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="mb-8 text-center lg:text-left">
            <Link to="/" className="inline-flex items-center gap-3 lg:mx-0 mx-[130px]">
              <img src="/src/assets/ujuzi-logo.png" alt="Ujuzi-AI" className="h-12 rounded-lg" />
              <span className="text-2xl font-bold gradient-text">Ujuzi-AI</span>
            </Link>
          </div>

          {/* Auth Forms */}
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            {/* Sign In Form */}
            <TabsContent value="signin">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome Back</CardTitle>
                  <CardDescription>
                    Sign in to continue your career journey
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">Email</Label>
                      <Input 
                        id="signin-email" 
                        type="email" 
                        placeholder="john@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="signin-password">Password</Label>
                        <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                          Forgot Password?
                        </Link>
                      </div>
                      <PasswordInput 
                        id="signin-password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Signing In..." : "Sign In"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Sign Up Form */}
            <TabsContent value="signup">
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>
                    Start your personalized career guidance today
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">Full Name</Label>
                      <Input 
                        id="signup-name" 
                        type="text" 
                        placeholder="John Kamau" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">Email</Label>
                      <Input 
                        id="signup-email" 
                        type="email" 
                        placeholder="john@example.com" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <PasswordInput 
                        id="signup-password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required 
                        minLength={6}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? "Creating Account..." : "Create Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Privacy Notice */}
          <p className="mt-4 text-xs text-center text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>

      {/* Right Side - Value Proposition Panel */}
      <div className="w-full lg:w-1/2 bg-gradient-to-br from-primary/10 via-primary/5 to-background flex items-center justify-center p-8 lg:p-12">
        <div className="max-w-xl">
          {/* Compelling Headline */}
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              AI-Powered Career Guidance
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold mb-4 leading-tight gradient-text">
              Your Future Career Starts Here
            </h1>
            <p className="text-lg text-muted-foreground">
              Get personalized career recommendations, skill assessments, and learning paths tailored specifically for Kenyan graduates.
            </p>
          </div>

          {/* Hero Image */}
          <div className="mb-8 rounded-lg overflow-hidden shadow-lg">
            <img src="/src/assets/hero-banner.jpg" alt="Career Success" className="w-full h-64 object-cover" />
          </div>

          {/* Key Features/Benefits */}
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-3">
              <div className="mt-1 p-1 rounded-full bg-primary/10">
                <CheckCircle className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Personalized Career Paths</h3>
                <p className="text-sm text-muted-foreground">
                  AI-driven recommendations based on your skills, interests, and the Kenyan job market
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-1 p-1 rounded-full bg-primary/10">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Real-Time Market Insights</h3>
                <p className="text-sm text-muted-foreground">
                  Stay updated with the latest job trends and in-demand skills in Kenya
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-1 p-1 rounded-full bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Curated Learning Resources</h3>
                <p className="text-sm text-muted-foreground">
                  Access courses and materials from Google and Coursera to upskill quickly
                </p>
              </div>
            </div>
          </div>

          {/* Social Proof */}
          <div className="pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground mb-3">Trusted partners:</p>
            <div className="flex items-center gap-6">
              <img src="https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_92x30dp.png" alt="Google" className="h-8 opacity-70" />
              <img src="/src/assets/coursera-logo.png" alt="Coursera" className="h-8 opacity-70" />
            </div>
          </div>
        </div>
      </div>
    </div>;
};
export default Landing;