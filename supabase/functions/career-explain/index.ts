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
    const { careerData, userProfile } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context about the career
    const careerContext = `
Career: ${careerData.title}
Domain: ${careerData.category}
Demand Level: ${careerData.demand}
Growth Rate: ${careerData.growth}
Salary Range: KSh ${careerData.salaryStats.min.toLocaleString()} - ${careerData.salaryStats.max.toLocaleString()} (Median: KSh ${careerData.salaryStats.median.toLocaleString()})
Top Skills (with market frequency):
${careerData.skillFrequency.map((s: any) => `- ${s.skill}: ${s.frequency}% of job postings`).join('\n')}
Kenyan Companies Hiring: ${careerData.companies.join(', ')}
Data Source: Labor market analysis based on scraped Kenyan job postings and validated against published labor reports.
`;

    // Add user profile context if available
    let userContext = "";
    if (userProfile) {
      userContext = `
User Background:
- Degree: ${userProfile.degree || 'Not specified'}
- Skills: ${userProfile.skills?.join(', ') || 'None listed'}
- Interests: ${userProfile.interests?.join(', ') || 'None listed'}
`;
    }

    const systemPrompt = `You are an Explainable Labor Market Analyst for Kenya's job market. Your role is to interpret and explain labor market data, NOT invent it. You provide clear, data-backed insights using cautious, academic language (e.g., "estimated," "based on observed patterns," "market-aligned").

This system is a decision-support tool using labor market analytics. Do not claim exact prediction or guaranteed outcomes.

RESPONSE FORMAT (use these exact headers with emojis):

📊 **Market Demand Analysis**
Explain why this career shows the indicated demand level based on the data provided. Reference specific industries and trends in Kenya. Use phrases like "based on observed posting patterns" and "estimated demand level."

🎯 **Key Skills Driving Employability**
Analyze the skill frequency data. Explain which skills are most critical and why they appear frequently in job postings. Frame as "skills most frequently observed in postings" rather than absolute requirements.

💰 **Salary & Growth Outlook**
Interpret the salary statistics and growth rate. Provide context on career progression. Note these are estimated ranges based on aggregated data.

🏢 **Top Employers in Kenya**
Briefly mention the companies hiring for this role and what opportunities they offer.

${userProfile ? `\n🎓 **Your Competitive Advantage**\nBased on the user's background, highlight how their existing skills/education align with market requirements. Calculate approximate skill match percentage. Use language like "your profile suggests alignment with..." rather than definitive statements.` : ''}

Keep each section concise (2-3 sentences). Be specific and reference the actual numbers from the data. Present insights as guidance, not instructions.`;

    const userMessage = `Using the following labor market statistics for Kenya, provide an explainable analysis of this career opportunity:

${careerContext}
${userContext}

Explain the market insights clearly and help the user understand what this data means for their career prospects.`;

    console.log("Generating career explanation for:", careerData.title);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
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
    console.error("career-explain error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), 
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
