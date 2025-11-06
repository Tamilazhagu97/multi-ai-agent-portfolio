import { OpenAIService } from '../../dist/services/openai.service.js';
import type { UserInput, AgentOutput } from '../../dist/types/agent.types.ts';

// Helper to safely parse JSON responses
const safeJsonParse = (text: string): Record<string, unknown> => {
    try {
        return JSON.parse(text);
    } catch {
        // Extract JSON from markdown code blocks
        const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (jsonMatch?.[1]) {
            try {
                return JSON.parse(jsonMatch[1]);
            } catch {
                return {};
            }
        }
        return {};
    }
};

export class PlannerAgent {
    static async plan(userInput: UserInput): Promise<AgentOutput> {
        try {
            const systemPrompt = `You are a portfolio architect AI. Create a detailed portfolio structure plan based on user info. Return ONLY valid JSON (no markdown, no code blocks) with sections, layout strategy, and tech stack recommendations.`;

            const userPrompt = `
        User Name: ${userInput.name}
        Skills: ${userInput.skills.join(', ')}
        Experience: ${userInput.experiences.join(', ')}
        Projects: ${userInput.projects.join(', ')}
        Color Scheme: ${userInput.preferences.colorScheme}
        Layout Style: ${userInput.preferences.layout}
        
        Create a detailed portfolio plan. Return as valid JSON with structure, animations, and component breakdown.`;

            const output = await OpenAIService.generateCompletion(systemPrompt, userPrompt);
            const parsedOutput = safeJsonParse(output);

            return {
                agentName: 'Planner',
                status: 'completed',
                output: parsedOutput,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Planner Agent Error:', error);
            return {
                agentName: 'Planner',
                status: 'failed',
                output: {},
                timestamp: new Date().toISOString(),
                error: error instanceof Error ? error.message : 'Planning failed',
            };
        }
    }
}
