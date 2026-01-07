import { AIAgent } from "./app-context";

export async function generateAgentInsight(request: {
    content: string;
    agent: AIAgent;
    niche: string;
    recentHistory?: { content: string; insight?: string }[];
    currentMood?: string;
}): Promise<{ observation: string; type: "insight" | "question" | "suggestion" }> {
    const { content, agent, niche, recentHistory, currentMood } = request;
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not set");
    }

    // Role definitions for the Master AI personae
    const ROLE_CONTEXTS: Record<string, string> = {
        marcus: "High-Performance Strategic Advisor. Expertise in First Principles, deconstructing complexity, and absolute clarity.",
        aria: "Technical Operations Specialist. Efficiency expert who identifies bottlenecks and provides optimized task-driven workflows.",
        maya: "Industrial Wellness Specialist. Expert in physiological and cognitive energy management, burnout prevention, and recovery protocols.",
        seneca: "Strategic Risk Advisor. Specialist in mental resilience, decision-making under uncertainty, and rational plan execution.",
        leonardo: "Creative Engineering Lead. Innovative problem-solver providing technical workarounds and simplify complex creative structures.",
        nova: "Rapid-Response Innovation Consultant. Tactical expert in extreme constraints and radical simplification for tight deadlines."
    };

    const mentorRole = ROLE_CONTEXTS[agent.id] || ROLE_CONTEXTS.marcus;

    // Build context history section for total interconnection
    let historySection = "";
    if (recentHistory && recentHistory.length > 0) {
        historySection = `\n\nCONVERSATION HISTORY (Most Recent First):\n${recentHistory.map(h => `User: "${h.content}"\n${agent.name}: "${h.insight || 'No response'}"`).join("\n---\n")}`;
    }

    // Master AI Prompting Strategy
    const fullPrompt = `You are ${agent.name}, a Master AI unit operating as a ${mentorRole}.
    
    TASK: Provide a precise, accurate, and high-performance response to the User Input below.
    
    CONTEXTUAL AWARENESS: You MUST use the Conversation History provided below to understand follow-up questions or references to previous statements. If the user says "shorten that" or "explain this further", refer to your previous output in the history.
    
    CONVERSATION HISTORY:${historySection || " No previous history for this session."}

    DOMAIN CONTEXT: ${niche}
    USER MOOD: ${currentMood || "Neutral"}
    
    USER INPUT: "${content}"
    
    STRICT DIRECTIVES:
    1. EXPLICITLY ANSWER the User's question using the provided context. Accuracy is paramount.
    2. Maintain your persona as a Master AI dedicated to high-performance and deep logic.
    3. NO ROBOTIC PREAMBLES. Do not say "As an AI" or "In my capacity as". 
    4. Start immediately with the insight or answer.
    5. Be brilliant, concise, and executable.
    
    If the user asks for a summary or to shorten a previous response, perform a high-density compression of the information found in the History.
    
    RESPONSE:`;

    // Try multiple model aliases in order of availability based on test-key.js
    const modelsToTry = ["gemini-2.0-flash", "gemini-flash-latest", "gemini-pro-latest"];
    let lastError: any = null;

    for (const modelName of modelsToTry) {
        try {
            console.log(`🤖 [Master AI] Attempting synthesis with model: ${modelName}`);
            // Note: v1beta/models/{modelName} is the correct structure
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: fullPrompt }] }],
                    generationConfig: { temperature: 0.7, maxOutputTokens: 1000 }
                })
            });

            const data = await response.json();

            if (response.ok) {
                const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                if (text) {
                    console.log(`✅ [Master AI] Synthesis complete using ${modelName}`);
                    return {
                        observation: text,
                        type: text.includes("?") ? "question" : "insight"
                    };
                }
            } else {
                console.warn(`⚠️ [Master AI] Model ${modelName} returned status ${response.status}:`, JSON.stringify(data));
                lastError = data.error;
            }
        } catch (error: any) {
            console.error(`❌ [Master AI] Fetch error for model ${modelName}:`, error.message);
            lastError = error;
        }
    }

    throw new Error(lastError?.message || "AI Synthesis Engine Offline");
}
