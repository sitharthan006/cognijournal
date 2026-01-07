
const fs = require('fs');
const path = require('path');
const https = require('https');

async function testKey() {
    try {
        const envPath = path.join(__dirname, '.env.local');
        const envContent = fs.readFileSync(envPath, 'utf8');
        const match = envContent.match(/GEMINI_API_KEY=(.*)/);

        if (!match) {
            console.error("❌ Could not find GEMINI_API_KEY in .env.local");
            return;
        }

        const apiKey = match[1].trim();
        console.log(`Checking key: ${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`);

        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

        https.get(url, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                if (res.statusCode === 200) {
                    const models = JSON.parse(data).models;
                    console.log("✅ API Key works. Available Models:");
                    models.forEach(m => {
                        if (m.supportedGenerationMethods.includes("generateContent")) {
                            console.log(` - ${m.name}`);
                        }
                    });
                } else {
                    console.error(`❌ API Failed with status ${res.statusCode}: ${data}`);
                }
            });
        }).on('error', (e) => {
            console.error("❌ Network error:", e);
        });

    } catch (error) {
        console.error("❌ Script Error:", error.message);
    }
}

testKey();
