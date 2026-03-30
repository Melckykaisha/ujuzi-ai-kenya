import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, Sparkles, TrendingUp, Users, RefreshCw, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ujuziLogo from "@/assets/ujuzi-logo.png";
import courseraLogo from "@/assets/coursera-logo.png";
import heroBanner from "@/assets/hero-banner.jpg";
import freecodecampLogo from "@/assets/freecodecamp-logo.svg";
import ajiraLogo from "@/assets/ajira-logo.png";
import mustLogo from "@/assets/must-logo.png";

// Error message mapping for user-friendly messages
const getErrorMessage = (error: any): { title: string; description: string; canRetry: boolean } => {
  const errorMessage = error?.message?.toLowerCase() || '';
  const errorCode = error?.code || '';

  // Network errors
  if (errorMessage.includes('failed to fetch') || errorMessage.includes('network')) {
    return {
      title: "Connection Error",
      description: "Unable to connect to the server. Please check your internet connection and try again.",
      canRetry: true
    };
  }

  // Invalid credentials
  if (errorMessage.includes('invalid login credentials') || errorCode === 'invalid_credentials') {
    return {
      title: "Invalid Credentials",
      description: "The email or password you entered is incorrect. Please try again.",
      canRetry: false
    };
  }

  // Email not confirmed
  if (errorMessage.includes('email not confirmed')) {
    return {
      title: "Email Not Verified",
      description: "Please check your email and click the verification link before signing in.",
      canRetry: false
    };
  }

  // User already registered
  if (errorMessage.includes('user already registered') || errorCode === 'user_already_exists') {
    return {
      title: "Account Exists",
      description: "An account with this email already exists. Try signing in instead.",
      canRetry: false
    };
  }

  // Password too short
  if (errorMessage.includes('password') && (errorMessage.includes('short') || errorMessage.includes('least'))) {
    return {
      title: "Weak Password",
      description: "Password must be at least 6 characters long.",
      canRetry: false
    };
  }

  // Invalid email
  if (errorMessage.includes('invalid email') || errorMessage.includes('valid email')) {
    return {
      title: "Invalid Email",
      description: "Please enter a valid email address.",
      canRetry: false
    };
  }

  // Rate limited
  if (errorMessage.includes('rate limit') || errorCode === 'over_request_rate_limit') {
    return {
      title: "Too Many Attempts",
      description: "You've made too many requests. Please wait a moment before trying again.",
      canRetry: true
    };
  }

  // Server error
  if (errorMessage.includes('server') || errorMessage.includes('500')) {
    return {
      title: "Server Error",
      description: "Something went wrong on our end. Please try again in a few moments.",
      canRetry: true
    };
  }

  // Default error
  return {
    title: "Authentication Error",
    description: error?.message || "An unexpected error occurred. Please try again.",
    canRetry: true
  };
};

const ALLOWED_EMAIL_DOMAINS = [
  "gmail.com", "googlemail.com",
  "yahoo.com", "yahoo.co.uk", "yahoo.co.ke", "yahoo.fr", "yahoo.de",
  "outlook.com", "hotmail.com", "live.com", "msn.com",
  "icloud.com", "me.com", "mac.com",
  "protonmail.com", "proton.me",
  "zoho.com",
  "aol.com",
  "yandex.com", "yandex.ru",
  "mail.com",
  "gmx.com", "gmx.net",
  "tutanota.com", "tuta.io",
  "fastmail.com",
  "ujuzi.com",
];

const isValidEmailDomain = (email: string): boolean => {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return false;
  // Allow known providers + any .ac.ke / .edu / .edu.xx educational domains
  if (ALLOWED_EMAIL_DOMAINS.includes(domain)) return true;
  if (domain.endsWith(".edu") || domain.endsWith(".ac.ke") || domain.endsWith(".edu.ke")) return true;
  // Allow corporate/org domains (has at least one dot and not a single-word TLD)
  const parts = domain.split(".");
  if (parts.length >= 2 && parts[0].length >= 2) return true;
  return false;
};

const Landing = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [authError, setAuthError] = useState<{ title: string; description: string; canRetry: boolean } | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [lastAction, setLastAction] = useState<'signin' | 'signup' | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const MAX_RETRIES = 3;

  const clearError = () => setAuthError(null);

  const validateEmail = (value: string): boolean => {
    setEmailError(null);
    if (!value.includes("@")) {
      setEmailError("Please enter a valid email address.");
      return false;
    }
    if (!isValidEmailDomain(value)) {
      setEmailError("Please use a valid email provider (e.g. Gmail, Outlook, Yahoo).");
      return false;
    }
    return true;
  };

  const handleRetry = async () => {
    if (retryCount >= MAX_RETRIES) {
      toast({
        title: "Max Retries Reached",
        description: "Please wait a moment before trying again or contact support.",
        variant: "destructive",
      });
      return;
    }

    setRetryCount(prev => prev + 1);
    clearError();

    if (lastAction === 'signin') {
      await performSignIn();
    } else if (lastAction === 'signup') {
      await performSignUp();
    }
  };

  const performSignIn = async () => {
    setIsLoading(true);
    clearError();

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const errorInfo = getErrorMessage(error);
        setAuthError(errorInfo);
        toast({
          title: errorInfo.title,
          description: errorInfo.description,
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Reset retry count on success
      setRetryCount(0);

      // Check if user has completed their profile
      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("university, degree, graduation_year")
          .eq("user_id", data.user.id)
          .single();

        // If profile exists and has required fields, go to main page
        if (profile && profile.university && profile.degree && profile.graduation_year) {
          toast({
            title: "Welcome back!",
            description: "You've successfully signed in."
          });
          navigate("/");
        } else {
          // Profile incomplete, go to profile builder
          toast({
            title: "Welcome!",
            description: "Let's complete your profile."
          });
          navigate("/profile-builder");
        }
      }
    } catch (err: any) {
      const errorInfo = getErrorMessage(err);
      setAuthError(errorInfo);
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateEmail(email)) return;
    setLastAction('signin');
    setRetryCount(0);
    await performSignIn();
  };

  const performSignUp = async () => {
    setIsLoading(true);
    clearError();

    try {
      // First, ensure we're signed out to avoid conflicts
      await supabase.auth.signOut();

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/profile-builder`,
          data: {
            full_name: name,
          },
        },
      });

      if (error) {
        const errorInfo = getErrorMessage(error);
        setAuthError(errorInfo);
        toast({
          title: errorInfo.title,
          description: errorInfo.description,
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Reset retry count on success
      setRetryCount(0);

      // Always navigate new users to profile builder
      if (data.user) {
        toast({
          title: "Account created!",
          description: "Welcome to Ujuzi-AI. Let's build your profile."
        });
        navigate("/profile-builder");
      }
    } catch (err: any) {
      const errorInfo = getErrorMessage(err);
      setAuthError(errorInfo);
      toast({
        title: errorInfo.title,
        description: errorInfo.description,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateEmail(email)) return;
    setLastAction('signup');
    setRetryCount(0);
    await performSignUp();
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Conversion Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 bg-background">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="mb-6 sm:mb-8 text-center lg:text-left">
            <Link to="/" className="inline-flex items-center gap-3">
              <img src={ujuziLogo} alt="Ujuzi-AI" className="h-12 rounded-lg" />
              <span className="text-2xl font-bold gradient-text">Ujuzi-AI</span>
            </Link>
          </div>

          {/* Error Alert with Retry */}
          {authError && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>{authError.description}</span>
                {authError.canRetry && retryCount < MAX_RETRIES && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                    disabled={isLoading}
                    className="ml-2 shrink-0"
                  >
                    <RefreshCw className={`h-3 w-3 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
                    Retry
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Auth Forms */}
          <Tabs defaultValue="signin" className="w-full" onValueChange={clearError}>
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
                        onChange={(e) => { setEmail(e.target.value); clearError(); setEmailError(null); }}
                        required 
                      />
                      {emailError && <p className="text-sm text-destructive">{emailError}</p>}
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
                        onChange={(e) => { setPassword(e.target.value); clearError(); }}
                        required 
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Signing In...
                        </>
                      ) : "Sign In"}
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
                        onChange={(e) => { setName(e.target.value); clearError(); }}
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
                        onChange={(e) => { setEmail(e.target.value); clearError(); setEmailError(null); }}
                        required 
                      />
                      {emailError && <p className="text-sm text-destructive">{emailError}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Password</Label>
                      <PasswordInput 
                        id="signup-password" 
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); clearError(); }}
                        required 
                        minLength={6}
                      />
                      <p className="text-xs text-muted-foreground">
                        Password must be at least 6 characters
                      </p>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Creating Account...
                        </>
                      ) : "Create Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Disclaimer */}
          <p className="mt-4 text-xs text-center text-muted-foreground">
            This platform provides career guidance using data analysis of job market trends. It does not provide training or courses.
          </p>
          <p className="mt-2 text-xs text-center text-muted-foreground">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>

      {/* Right Side - Value Proposition Panel */}
      <div className="w-full lg:w-1/2 bg-gradient-to-br from-primary/10 via-primary/5 to-background flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="max-w-xl">
          {/* Compelling Headline */}
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              AI-Powered Career Guidance
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold mb-4 leading-tight gradient-text">
              Your Future Career Starts Here
            </h1>
            <p className="text-lg text-muted-foreground">
              Get personalized career recommendations, skill gap analysis, and labor market insights tailored to Kenya's job market.
            </p>
          </div>

          {/* Hero Image */}
          <div className="mb-8 rounded-lg overflow-hidden shadow-lg">
            <img src={heroBanner} alt="Career Success" className="w-full h-64 object-cover" />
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
                <h3 className="font-semibold mb-1">Explainable Skill Recommendations</h3>
                <p className="text-sm text-muted-foreground">
                  Understand why each skill matters based on real job demand data and market analytics
                </p>
              </div>
            </div>
          </div>

          {/* Social Proof */}
          <div className="pt-6 border-t border-border">
            <p className="text-sm text-muted-foreground mb-3">Trusted partners:</p>
            <div className="flex flex-wrap items-center gap-4">
              <img src="https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_92x30dp.png" alt="Google" className="h-6 opacity-70" />
              <img src={courseraLogo} alt="Coursera" className="h-6 opacity-70" />
              <img src={freecodecampLogo} alt="freeCodeCamp" className="h-6 opacity-70 bg-black rounded px-1" />
              <img src={ajiraLogo} alt="Ajira Digital" className="h-6 opacity-70" />
              <img src={mustLogo} alt="Meru University of Science and Technology" className="h-8 opacity-70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
