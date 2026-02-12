import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { skillGap, matchedCareers, userProfile } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build structured context
    const skillContext = `
Skill: ${skillGap.skill}
User Proficiency: ${skillGap.userProficiency}%
Market Threshold: ${skillGap.threshold}%
Quantified Gap: ${skillGap.gapSize}%
Market Frequency: ${skillGap.frequency}% of target job postings
Demand Level: ${skillGap.demandLevel}
Status: ${skillGap.isMissing ? "Missing from user profile" : "Below market threshold"}
Estimated Learning Time: ~${skillGap.estimatedWeeks} weeks
`;

    // Build career context
    let careerContext = "";
    if (matchedCareers && matchedCareers.length > 0) {
      careerContext = `
Matched Careers Requiring This Skill:
${matchedCareers.map((c: any) => `- ${c.title} (Match Score: ${c.match}%) — Required Skills: ${c.skills?.join(", ") || "N/A"}`).join("\n")}
`;
    }

    let userContext = "";
    if (userProfile) {
      userContext = `
User Background:
- Degree: ${userProfile.degree || "Not specified"}
- Skills: ${userProfile.skills?.join(", ") || "None listed"}
- Interests: ${userProfile.interests?.join(", ") || "None listed"}
`;
    }

    const systemPrompt = `You are an Explainable Skill Gap Analyst for Kenya's labor market. Your role is to interpret quantified skill gap data and explain WHY a specific skill was recommended, using only the structured inputs provided. Do NOT invent data. Use cautious, academic language (e.g., "estimated," "based on observed patterns," "quantified gap").

This is a decision-support tool. Do NOT guarantee employment outcomes.

RESPONSE FORMAT (use these exact headers with emojis):

📊 **Why This Skill Was Recommended**
Explain the recommendation using the market frequency, user proficiency, and quantified gap. Reference specific numbers. Use phrases like "based on observed job posting patterns" and "quantified skill gap of X%."

🎯 **Career Impact Analysis**
Identify which matched careers require this skill. Estimate how improving this skill could increase career match alignment. Use language like "estimated improvement" and "potential alignment increase." If no matched careers are provided, note this limitation.

📈 **Labor Market Signal**
Describe the demand level (High/Medium/Low) and what it indicates. Mention sector relevance where inferable from the career matches. Reference the posting frequency as evidence.

🔬 **Strategic Learning Focus Areas**
Suggest 3-4 specific subtopics or focus areas within this skill to prioritize. Emphasize practical application relevant to the Kenyan market. Frame as guidance, not instructions.

Keep each section concise (2-3 sentences). Reference actual numbers from the data. Present all insights as guidance for decision-making.`;

    const userMessage = `Using the following quantified skill gap data, provide an explainable analysis of why this skill development is recommended:

${skillContext}
${careerContext}
${userContext}

Explain the market rationale, career impact, and strategic learning priorities based strictly on the provided data.`;

    console.log("Generating skill explanation for:", skillGap.skill);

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
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required." }),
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
    console.error("skill-explain error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
