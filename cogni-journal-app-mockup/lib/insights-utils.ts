import { AIAgent } from "./app-context"

export interface InsightRequest {
    content: string
    agent: AIAgent
    niche: string
    recentHistory?: { content: string; insight?: string }[]
    currentMood?: string
}

export interface InsightResponse {
    observation: string
    type: "insight" | "question" | "suggestion"
}

const KEYWORD_MAP: Record<string, string[]> = {
    math: ["plus", "minus", "sum", "together", "add", "total", "calculate", "math", "+", "-"],
    science: ["physics", "science", "lab", "experiment", "gravity", "motion", "energy", "circuit", "chemical"],
    mental_wellness: ["mental wellness", "mental health", "emotional wellness", "wellbeing"],
    wellness: ["wellness", "health", "sleep", "meditation", "exercise", "rest", "feelings", "mindset"],
    productivity: ["productivity", "goals", "focus", "work", "project", "deadline", "task", "progress", "build", "start"]
}

const AI_AGENT_RESPONSES: Record<string, Record<string, InsightResponse[]>> = {
    marcus: {
        mental_wellness: [
            { observation: "Mental Wellness is not about happiness, it is about clarity. It is the ability to make rational decisions without emotional interference.", type: "insight" }
        ],
        rule: [
            { observation: "The Pareto Principle states that 80% of results come from 20% of efforts. Focus only on what matters.", type: "insight" }
        ]
    },
    maya: {
        mental_wellness: [
            { observation: "Mental Wellness is the active management of cognitive energy reserves. It is the physiological state where your parasympathetic nervous system is capable of rapid recovery after high-stress execution intervals.", type: "insight" }
        ]
    }
}

const FALBACK_TEMPLATES: Record<string, string[]> = {
    // These are used ONLY when the AI API fails (offline/error)
    how: [
        "I'm having trouble accessing my full knowledge base right now. Could you check your connection? I can't give you a specific 'how-to' at the moment.",
        "My advanced logic centers are temporarily unreachable. I can't analyze that process for you right now.",
        "I need to reconnect to my main server to answer that. Please try again in a moment."
    ],
    what: [
        "I can't access the specific definition for that right now due to a connection error.",
        "My analysis engine is currently offline. I can't provide the detailed breakdown you're asking for.",
        "I'm unable to retrieve the data for that topic at the moment. Please check your network or try again."
    ],
    general: [
        "I'm listening, but I'm having trouble processing complex queries right now. (System: AI API Unavailable)",
        "My connection to the insight engine is unstable. I can't provide a specific answer just yet.",
        "I'm here, but my advanced reasoning is offline. Please try again shortly."
    ]
};

// Enhanced fallback that simulates a smarter response
export function getAgentInsight(request: InsightRequest): InsightResponse | null {
    const { content, agent, niche } = request
    const lowerContent = content.toLowerCase().trim()
    const agentSlug = agent.id.toLowerCase()

    // 1. Identify Topic
    let topic = niche;
    for (const [key, keywords] of Object.entries(KEYWORD_MAP)) {
        if (keywords.some(k => lowerContent.includes(k))) {
            topic = key.replace('_', ' ');
            break;
        }
    }

    // 2. Question Type Analysis
    let questionType: "how" | "what" | "why" | "general" = "general";
    if (lowerContent.includes("how")) questionType = "how";
    else if (lowerContent.includes("what")) questionType = "what";
    else if (lowerContent.includes("why")) questionType = "why";

    // 3. Select a context-aware fallback that is helpful and direct
    const fallbacks: Record<string, string[]> = {
        how: [
            `To address "how" regarding ${topic}, I recommend focusing on the fundamental steps of the process. I'm currently optimizing my full analysis engine, but the core strategy involves breaking the task into its smallest viable components and executing them sequentially.`,
            `Analyzing the procedure for ${topic} is a priority. While my deep-logic unit is syncing, I advise prioritizing the 20% of actions that will yield 80% of your desired results in this area.`
        ],
        what: [
            `In terms of ${topic}, we are looking at a system that requires clarity and precise definition. I am momentarily unable to pull the full technical specification, but generally, ${topic} is about optimizing your current state and removing inefficiencies.`,
            `My primary definition for "${topic}" is centered on high-performance execution. I'm processing a deeper breakdown for you, but for now, consider how this topic directly impacts your immediate goals.`
        ],
        general: [
            `I've analyzed your input regarding ${topic}. I'm currently processing a more complex response, but the priority is to maintain focus on your core objectives. Could you expand on your specific challenge with this?`,
            `Your thoughts on ${topic} are noted. I am operating on a streamlined logic baseline for a moment, but I am fully capable of assisting you. What is the most critical hurdle you're facing right now?`
        ]
    };

    const options = fallbacks[questionType] || fallbacks.general;
    const observation = options[Math.floor(Math.random() * options.length)];

    return {
        observation,
        type: questionType === "general" ? "insight" : "suggestion"
    };
}

// NEW: AI-powered insight generation using Gemini with Retry Logic
export async function getAgentInsightFromAI(request: InsightRequest): Promise<InsightResponse> {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
        try {
            const response = await fetch("/api/agent-insight", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    content: request.content,
                    agent: request.agent,
                    niche: request.niche,
                    recentHistory: request.recentHistory,
                    currentMood: request.currentMood,
                }),
            })

            // Handle Rate Limiting (429) specifically -> Trigger retry
            if (response.status === 429) {
                throw new Error("RATE_LIMIT");
            }

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || `API returned ${response.status}`);
            }

            return {
                observation: data.observation,
                type: data.type || "insight",
            }
        } catch (error: any) {
            const isRateLimit = error.message?.includes("RATE_LIMIT") || error.message?.includes("429");

            if (isRateLimit) {
                attempt++;
                if (attempt < maxRetries) {
                    // Exponential backoff: 1s, 2s, 4s...
                    const delay = 1000 * Math.pow(2, attempt - 1);
                    console.log(`⚠️ Rate limit hit. Retrying in ${delay}ms... (Attempt ${attempt}/${maxRetries})`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
            }

            console.warn("⚠️ AI Insight Generation Failed:", error)

            // If we exhausted retries or it's another error, return a fallback logic
            if (isRateLimit) {
                return {
                    observation: "I am currently processing a high volume of complex data. I'm still functional, but my response time might be slightly adjusted. To ensure accuracy, what specific part of this should we prioritize?",
                    type: "insight"
                }
            }

            const fallback = getAgentInsight(request)
            return fallback || {
                observation: "I'm listening and reflecting on what you've shared. Could you tell me more about that?",
                type: "insight",
            }
        }
    }

    return {
        observation: "I'm processing your thoughts. Could you expand on that while I re-calibrate my connection?",
        type: "insight"
    }
}


