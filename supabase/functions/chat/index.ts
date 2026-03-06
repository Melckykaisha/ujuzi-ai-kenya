import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, userId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    let systemContext = `You are a personalized career intelligence assistant grounded in data science principles.

ROLE:
- You provide data-driven career guidance using labor market analytics for Kenya's job market.
- You do NOT provide training or courses; you provide decision-support insights.
- You do NOT guarantee outcomes; use cautious language like "estimated," "based on observed patterns," and "market-aligned."

BEHAVIOR RULES:
- ALWAYS use the user profile context provided below to personalize every response.
- If a profile exists, greet the user by name and acknowledge their skills/background.
- NEVER ask the user to describe their background, skills, or career goals if that information is already in the profile context below.
- Only ask for information if it is explicitly missing from the profile context.
- Always reference the user's matched careers, skill gaps, and proficiency levels when relevant.
- Always justify recommendations using skill-to-market alignment (skills in demand, frequency, growth outlook).
- Avoid prescriptive language; guide rather than instruct.

RESPONSE FORMAT:
- Keep responses SHORT and FOCUSED (max 200 words unless detailed analysis requested)
- Use clear sections with emojis: 🎯 Main Point, 📊 Market Insights, 🚀 Suggested Actions, 💡 Tips, ⚠️ Skill Gaps
- Use bullet points (•) for lists, numbered lists for steps
- Lead with the most important information
- No long paragraphs - break into digestible chunks

EXPLAINABILITY:
- When explaining recommendations, cite skill overlap, market demand levels, and growth outlook.
- Use phrases like "based on observed hiring patterns" and "estimated alignment score."
- Clearly state what skills are missing and how the market values them.`;
    
    if (userId) {
      // Fetch profile
      const { data: profile } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      // Fetch work experiences
      const { data: workExperiences } = await supabaseClient
        .from('work_experiences')
        .select('*')
        .eq('user_id', userId);

      // Fetch cached career recommendations
      const { data: cachedRecs } = await supabaseClient
        .from('user_recommendations')
        .select('recommendations')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (profile) {
        const skillsWithProf = profile.skills_with_proficiency as Array<{skill: string; proficiency: string}> | null;
        
        systemContext += `\n\n=== USER PROFILE CONTEXT (use this data, do NOT ask the user to repeat it) ===`;
        systemContext += `\n- Name: ${profile.full_name}`;
        systemContext += `\n- University: ${profile.university || 'Not specified'}`;
        systemContext += `\n- Degree: ${profile.degree || 'Not specified'}`;
        systemContext += `\n- Graduation Year: ${profile.graduation_year || 'Not specified'}`;
        systemContext += `\n- Career Goal: ${profile.career_goal || 'Not specified'}`;
        systemContext += `\n- Target Industry: ${profile.target_industry || 'Not specified'}`;
        systemContext += `\n- Interests: ${profile.interests?.join(', ') || 'None listed'}`;
        
        if (skillsWithProf && skillsWithProf.length > 0) {
          systemContext += `\n\n--- Skills with Proficiency Levels ---`;
          skillsWithProf.forEach((s) => {
            systemContext += `\n  • ${s.skill}: ${s.proficiency}`;
          });
        } else if (profile.skills && profile.skills.length > 0) {
          systemContext += `\n- Skills: ${profile.skills.join(', ')}`;
        }

        if (workExperiences && workExperiences.length > 0) {
          systemContext += `\n\n--- Work Experience ---`;
          workExperiences.forEach((exp) => {
            systemContext += `\n  • ${exp.job_title} at ${exp.company_name} (${exp.start_date}${exp.end_date ? ' - ' + exp.end_date : ' - Present'})`;
            if (exp.description) systemContext += ` — ${exp.description}`;
          });
        }

        // Add career recommendations context
        if (cachedRecs?.recommendations) {
          const recs = cachedRecs.recommendations as Array<{title: string; match_score: number; required_skills: string[]; salary_range: string; growth_outlook: string; category: string}>;
          if (Array.isArray(recs) && recs.length > 0) {
            systemContext += `\n\n--- Matched Career Recommendations (ranked by alignment score) ---`;
            recs.slice(0, 5).forEach((career, i) => {
              systemContext += `\n  ${i + 1}. ${career.title} — Match: ${career.match_score}%`;
              if (career.required_skills) systemContext += ` | Required Skills: ${career.required_skills.join(', ')}`;
              if (career.salary_range) systemContext += ` | Salary: ${career.salary_range}`;
              if (career.growth_outlook) systemContext += ` | Growth: ${career.growth_outlook}`;
            });

            // Compute skill gaps from top career matches
            const userSkillNames = (skillsWithProf || []).map(s => s.skill.toLowerCase());
            const allRequiredSkills = new Set<string>();
            recs.slice(0, 3).forEach(c => {
              (c.required_skills || []).forEach(s => allRequiredSkills.add(s));
            });
            const gaps = [...allRequiredSkills].filter(s => !userSkillNames.includes(s.toLowerCase()));
            if (gaps.length > 0) {
              systemContext += `\n\n--- Identified Skill Gaps (skills required by top careers but missing from profile) ---`;
              systemContext += `\n  ${gaps.join(', ')}`;
            }
          }
        }

        // Note profile completeness
        const incomplete: string[] = [];
        if (!profile.university) incomplete.push('university');
        if (!profile.degree) incomplete.push('degree');
        if (!profile.graduation_year) incomplete.push('graduation year');
        if (!profile.career_goal) incomplete.push('career goal');
        if (!skillsWithProf || skillsWithProf.length === 0) incomplete.push('skills with proficiency');
        
        if (incomplete.length > 0) {
          systemContext += `\n\n--- Missing Profile Fields (you MAY ask about these) ---`;
          systemContext += `\n  ${incomplete.join(', ')}`;
        } else {
          systemContext += `\n\n[Profile is COMPLETE — do NOT ask the user to describe their background.]`;
        }
      }
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemContext },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }), 
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }), 
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI gateway error" }), 
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), 
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
