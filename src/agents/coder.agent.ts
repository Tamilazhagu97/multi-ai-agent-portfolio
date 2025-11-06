import { OpenAIService } from '../../dist/services/openai.service.js';
import type { AgentOutput, PortfolioState } from '../../dist/types/agent.types.ts';

// Helper to extract clean code from response
const extractCleanCode = (text: string): string => {
    // First try to extract from markdown code blocks
    const codeMatch = text.match(/```(?:jsx|tsx)?\s*([\s\S]*?)\s*```/);
    if (codeMatch?.[1]) {
        return codeMatch[1].trim();
    }

    // If no markdown, look for common code patterns
    if (text.includes('export default')) {
        return text;
    }

    // Fallback: return the text as is
    return text;
};

export class CoderAgent {
    static async generateCode(portfolioState: PortfolioState): Promise<AgentOutput> {
        try {
            const userInput = portfolioState.userInput;

            const systemPrompt = `You are an expert React component developer. Generate production-ready React code for a portfolio website. Use React hooks, Tailwind CSS for styling, and ensure responsive design.

IMPORTANT: Return the code in a markdown code block like this:
\`\`\`jsx
// Your code here
\`\`\`

Do NOT include explanations or additional text outside the code block.`;

            const userPrompt = `
        Generate a complete React portfolio component for:
        - Name: ${userInput.name}
        - Skills: ${userInput.skills.join(', ')}
        - Experiences: ${userInput.experiences.join(', ')}
        - Projects: ${userInput.projects.join(', ')}
        - Color Scheme: ${userInput.preferences.colorScheme}
        - Layout: ${userInput.preferences.layout}
        
        Include:
        1. Hero section with name
        2. About section
        3. Skills grid
        4. Projects showcase
        5. Contact form section
        
        Use Tailwind CSS classes. Make it visually appealing and responsive.`;

            const output = await OpenAIService.generateCompletion(systemPrompt, userPrompt);
            const cleanCode = extractCleanCode(output);

            return {
                agentName: 'Coder',
                status: 'completed',
                output: cleanCode,
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Coder Agent Error:', error);
            return {
                agentName: 'Coder',
                status: 'failed',
                output: {},
                timestamp: new Date().toISOString(),
                error: error instanceof Error ? error.message : 'Code generation failed',
            };
        }
    }
}
