import { NextRequest, NextResponse } from "next/server";
import { generateAgentInsight } from "@/lib/gemini";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        console.log("Mentor insight request body:", JSON.stringify(body, null, 2));

        const { content, agent, niche, recentHistory, currentMood } = body;

        // Validate required fields
        if (!content) {
            console.error("Missing content in request");
            return NextResponse.json({
                observation: "I'm listening. Please share your thoughts with me.",
                type: "insight",
            });
        }

        if (!agent || !agent.id) {
            console.error("Missing or invalid agent in request:", agent);
            return NextResponse.json({
                observation: "AI unit unrecognized. Please re-engage with a valid agent profile.",
                type: "insight",
            });
        }

        // Generate insight using Gemini
        const insight = await generateAgentInsight({
            content,
            agent,
            niche: niche || "productivity",
            recentHistory,
            currentMood,
        });

        console.log("Gemini generated insight:", insight);
        return NextResponse.json(insight);
    } catch (error: any) {
        console.error("Mentor insight API error:", JSON.stringify(error, Object.getOwnPropertyNames(error), 2));

        // Return a graceful fallback
        let observation = "Signal integrity compromised. Maintaining local operational baseline until uplink restores.";
        let errorType = "AI_UNAVAILABLE";
        let statusCode = 500;

        // Handle Rate Limiting specifically
        if (error.status === 429 || (error.message && error.message.includes("429"))) {
            observation = "I'm currently processing a heavy volume of inquiries. I am still here and ready to help, but please allow a brief moment for my full synthesis to complete.";
            errorType = "RATE_LIMIT";
            statusCode = 429;
        }

        return NextResponse.json(
            {
                observation,
                type: "insight" as const,
                error: errorType
            },
            { status: statusCode }
        );
    }
}
