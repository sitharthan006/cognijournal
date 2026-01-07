
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function main() {
    let apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        try {
            const envContent = fs.readFileSync(path.join(__dirname, '.env.local'), 'utf8');
            const match = envContent.match(/GEMINI_API_KEY=(.+)/);
            if (match) {
                apiKey = match[1].trim();
            }
        } catch (e) {
            console.log("Could not read .env.local");
        }
    }

    if (!apiKey) {
        console.error("No API KEY found");
        return;
    }
    console.log("Using Key:", apiKey.substring(0, 5) + "...");

    const genAI = new GoogleGenerativeAI(apiKey);

    try {
        console.log("Listing models...");
        // This relies on the raw request as the SDK might not expose listModels directly in the simplified client?
        // Actually the python SDK has list_models, the JS SDK usually doesn't expose it easily on the main entry.
        // But we can try a generateContent on a few standard names to see what works.

        const models = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro", "gemini-1.0-pro"];

        for (const modelName of models) {
            console.log(`Testing model: ${modelName}`);
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent("Hello, are you working?");
                const response = await result.response;
                console.log(`✅ SUCCESS: ${modelName}`);
                console.log("Response:", response.text());
                return; // Found one!
            } catch (e) {
                console.log(`❌ FAILED: ${modelName} - ${e.message.split('\n')[0]}`);
            }
        }
        console.log("All models failed.");
    } catch (error) {
        console.error("Global error:", error);
    }
}

main();
