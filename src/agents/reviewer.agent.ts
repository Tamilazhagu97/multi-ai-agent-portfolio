import { OpenAIService } from '../../dist/services/openai.service.js';
import type { AgentOutput, PortfolioState } from '../../dist/types/agent.types.ts';

const extractCleanCode = (text: string): string => {
    const codeMatch = text.match(/```(?:jsx|tsx)?\s*([\s\S]*?)\s*```/);
    if (codeMatch?.[1]) {
        return codeMatch[1].trim();
    }
    return text;
};

export class ReviewerAgent {
    static async review(portfolioState: PortfolioState): Promise<AgentOutput> {
        try {
            const code = portfolioState.code?.output;

            if (!code || typeof code !== 'string') {
                return {
                    agentName: 'Reviewer',
                    status: 'failed',
                    output: {},
                    timestamp: new Date().toISOString(),
                    error: 'No code to review',
                };
            }

            const tests = portfolioState.tests?.output;

            const systemPrompt = `You are a senior React/UI engineer code reviewer. Review the given code and suggest improvements for performance, accessibility, and UX.

Return the improved code in a markdown code block like this:
\`\`\`jsx
// Your improved code here
\`\`\``;

            const userPrompt = `
        Review and improve this React portfolio code:
        \`\`\`jsx
        ${code}
        \`\`\`
        
        Test results: ${JSON.stringify(tests)}
        
        Provide improved code with better practices.`;

            const output = await OpenAIService.generateCompletion(systemPrompt, userPrompt);
            const improvedCode = extractCleanCode(output);

            return {
                agentName: 'Reviewer',
                status: 'completed',
                output: {
                    suggestions: 'Code improved for performance and accessibility',
                    improvedCode,
                },
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Reviewer Agent Error:', error);
            return {
                agentName: 'Reviewer',
                status: 'failed',
                output: {},
                timestamp: new Date().toISOString(),
                error: error instanceof Error ? error.message : 'Review failed',
            };
        }
    }
}