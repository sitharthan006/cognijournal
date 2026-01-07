const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
const path = require('path');

async function listModels() {
    let apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        try {
            const envPath = path.resolve(__dirname, '.env.local');
            if (fs.existsSync(envPath)) {
                const envContent = fs.readFileSync(envPath, 'utf8');
                const match = envContent.match(/GEMINI_API_KEY=(.*)/);
                if (match) {
                    apiKey = match[1].trim();
                }
            }
        } catch (e) {
            console.error("Error reading .env.local", e);
        }
    }

    if (!apiKey) {
        console.error("No API Key found.");
        return;
    }

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
        const data = await response.json();

        if (data.models) {
            const geminiModels = data.models.filter(m => m.name.includes('gemini'));
            console.log("Gemini Models:");
            geminiModels.forEach(m => console.log(`- ${m.name} [${m.supportedGenerationMethods.join(', ')}]`));

            // Recommend the best one
            const best = geminiModels.find(m => m.name.includes('1.5-flash')) || geminiModels.find(m => m.name.includes('pro'));
            if (best) console.log(`\nRecommended: ${best.name}`);
        } else {
            console.log("No models found in response:", JSON.stringify(data));
            if (data.error) console.error("API Error:", data.error);
        }
    } catch (error) {
        console.error("Error listing models:", error);
    }
}

listModels();
