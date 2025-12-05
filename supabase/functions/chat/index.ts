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

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    );

    // Fetch user profile and career recommendations for context
    let systemContext = `You are a concise AI career companion for Kenya's job market. 

RESPONSE FORMAT RULES:
- Keep responses SHORT and FOCUSED (max 200 words unless detailed analysis requested)
- Use clear sections with emojis: 🎯 Main Point, 📊 Insights, 🚀 Actions, 💡 Tips, ⚠️ Gaps
- Use bullet points (•) for lists, numbered lists for steps
- Lead with the most important information
- No long paragraphs - break into digestible chunks
- Be direct and actionable

Example structure:
🎯 **Key Recommendation**
• Point 1
• Point 2

📊 **Quick Insights**
• Insight 1

🚀 **Next Steps**
1. Action 1
2. Action 2`;
    
    if (userId) {
      const { data: profile } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      const { data: workExperiences } = await supabaseClient
        .from('work_experiences')
        .select('*')
        .eq('user_id', userId);

      if (profile) {
        systemContext += `\n\nUser Profile Context:
- Name: ${profile.full_name}
- University: ${profile.university || 'Not specified'}
- Degree: ${profile.degree || 'Not specified'}
- Graduation Year: ${profile.graduation_year || 'Not specified'}
- Skills: ${profile.skills?.join(', ') || 'None listed'}
- Interests: ${profile.interests?.join(', ') || 'None listed'}
- Career Goal: ${profile.career_goal || 'Not specified'}
- Target Industry: ${profile.target_industry || 'Not specified'}`;

        if (workExperiences && workExperiences.length > 0) {
          systemContext += `\n- Work Experience: ${workExperiences.map(exp => `${exp.job_title} at ${exp.company_name}`).join(', ')}`;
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
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds to your Lovable AI workspace." }), 
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "AI gateway error" }), 
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), 
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
