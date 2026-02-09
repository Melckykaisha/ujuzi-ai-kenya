import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.78.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate a hash of profile data that affects recommendations
function generateProfileHash(profile: any, workExperiences: any[]): string {
  const relevantData = {
    degree: profile.degree,
    university: profile.university,
    gpa: profile.gpa,
    skills: profile.skills?.sort() || [],
    skills_with_proficiency: profile.skills_with_proficiency || [],
    interests: profile.interests?.sort() || [],
    career_goal: profile.career_goal,
    target_industry: profile.target_industry,
    work_experiences: workExperiences?.map(exp => ({
      title: exp.job_title,
      company: exp.company_name,
      description: exp.description
    })).sort((a, b) => (a.title || '').localeCompare(b.title || '')) || []
  };
  return JSON.stringify(relevantData);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, forceRefresh = false } = await req.json();
    
    if (!userId) {
      return new Response(JSON.stringify({ error: "User ID is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (profileError || !profile) {
      console.error("Profile fetch error:", profileError);
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch work experiences
    const { data: workExperiences } = await supabase
      .from('work_experiences')
      .select('*')
      .eq('user_id', userId);

    // Generate current profile hash
    const currentProfileHash = generateProfileHash(profile, workExperiences || []);

    // Check for cached recommendations (unless force refresh requested)
    if (!forceRefresh) {
      const { data: cachedRec } = await supabase
        .from('user_recommendations')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (cachedRec && cachedRec.profile_hash === currentProfileHash) {
        console.log("Returning cached recommendations for user:", userId);
        return new Response(JSON.stringify({ 
          recommendations: cachedRec.recommendations,
          cached: true 
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    console.log("Generating new recommendations for user:", userId);

    // Fetch all careers
    const { data: careers, error: careersError } = await supabase
      .from('careers')
      .select('*');

    if (careersError || !careers) {
      console.error("Careers fetch error:", careersError);
      return new Response(JSON.stringify({ error: "Failed to fetch careers" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prepare user context for AI - include skills with proficiency for better matching
    const skillsWithProficiency = profile.skills_with_proficiency || 
      (profile.skills?.map((s: string) => ({ name: s, proficiency: 'intermediate', score: 65 })) || []);
    
    const userContext = {
      degree: profile.degree,
      university: profile.university,
      gpa: profile.gpa,
      skills: profile.skills,
      skills_with_proficiency: skillsWithProficiency,
      interests: profile.interests,
      career_goal: profile.career_goal,
      target_industry: profile.target_industry,
      work_experiences: workExperiences?.map(exp => ({
        title: exp.job_title,
        company: exp.company_name,
        description: exp.description
      }))
    };

    // Use AI to match and rank careers
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a career intelligence system grounded in labor market analytics for Kenya. Your role is to match user profiles against career opportunities using skill overlap, estimated market demand, and user background.

MATCHING RULES:
- Score careers 0-100 based on skill overlap (weighted by proficiency: beginner=40%, intermediate=65%, advanced=85%), education alignment, and market demand.
- For non-technical users (no programming skills, business/arts degrees), prioritize Business & Management, Finance & Accounting, Marketing & Sales, Operations & Supply Chain, and Human Resources careers. Only recommend Technology & IT roles if justified by user skills.
- Ensure domain diversity: recommend careers from at least 3 different domains when possible.
- Avoid over-recommending software development or highly technical roles unless the user has strong technical skills.
- Use cautious language: "estimated match," "based on observed patterns," "market-aligned."

Return ONLY a JSON array of exactly 5 career IDs ranked by match score. Format: [{"career_id": "uuid", "match_score": 85, "reasoning": "brief evidence-based reason"}]`
          },
          {
            role: "user",
            content: `User Profile: ${JSON.stringify(userContext, null, 2)}\n\nAvailable Careers: ${JSON.stringify(careers.map(c => ({ id: c.id, title: c.title, required_skills: c.required_skills, typical_degrees: c.typical_degrees, category: c.category, description: c.description })), null, 2)}\n\nProvide top 5 career matches.`
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "rank_careers",
              description: "Return ranked career recommendations",
              parameters: {
                type: "object",
                properties: {
                  recommendations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        career_id: { type: "string" },
                        match_score: { type: "number" },
                        reasoning: { type: "string" }
                      },
                      required: ["career_id", "match_score", "reasoning"],
                      additionalProperties: false
                    }
                  }
                },
                required: ["recommendations"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "rank_careers" } }
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "AI service payment required." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errorText);
      return new Response(JSON.stringify({ error: "AI matching failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    console.log("AI response:", JSON.stringify(aiData));

    // Extract rankings from AI response
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    const rankings = toolCall ? JSON.parse(toolCall.function.arguments).recommendations : [];

    // Map rankings to full career data
    const recommendations = rankings.map((rank: any) => {
      const career = careers.find(c => c.id === rank.career_id);
      return career ? {
        id: career.id,
        title: career.title,
        match: rank.match_score,
        skills: career.required_skills,
        salary: career.salary_range,
        reasoning: rank.reasoning,
        category: career.category,
        companies: career.kenyan_companies
      } : null;
    }).filter(Boolean);

    // Cache the recommendations
    const { error: upsertError } = await supabase
      .from('user_recommendations')
      .upsert({
        user_id: userId,
        recommendations: recommendations,
        profile_hash: currentProfileHash,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (upsertError) {
      console.error("Failed to cache recommendations:", upsertError);
      // Don't fail the request, just log the error
    } else {
      console.log("Recommendations cached successfully for user:", userId);
    }

    return new Response(JSON.stringify({ recommendations, cached: false }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in recommend-careers function:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
