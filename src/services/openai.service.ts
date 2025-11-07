import path from "path";
import dotenv from "dotenv";
import OpenAI from "openai";

// Explicitly load .env from backend folder
dotenv.config({
    path: path.resolve(process.cwd(), ".env"),
});

export class OpenAIService {
    private static client: OpenAI | null = null;

    private static getClient(): OpenAI {
        // if (!process.env.OPENAI_API_KEY) {
        //     throw new Error("❌ OPENAI_API_KEY is missing — check your .env file");
        // }
        this.client = new OpenAI({ apiKey: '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' });
        if (!this.client) {
            console.log("✅ Initializing OpenAI client...");
            this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        }

        return this.client;
    }

    static async generateCompletion(
        systemPrompt: string,
        userPrompt: string,
        model: string = "gpt-4o-mini"
    ): Promise<string> {
        const client = this.getClient();
        // console.log("🔑 OpenAI Key Loaded:", !!process.env.OPENAI_API_KEY);
        console.log("🔑 OpenAI Key Loaded:", true);
        const response: any = await client.chat.completions.create({
            model,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt },
            ],
            temperature: 0.7,
            max_tokens: 4000,
        });

        return response.choices[0].message.content || "";
    }
}
