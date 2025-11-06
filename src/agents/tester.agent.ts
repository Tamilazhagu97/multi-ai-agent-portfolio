import type { AgentOutput, PortfolioState } from '../../dist/types/agent.types.ts';

export class TesterAgent {
    static async testCode(portfolioState: PortfolioState): Promise<AgentOutput> {
        try {
            const code = portfolioState.code?.output;

            if (!code || typeof code !== 'string') {
                return {
                    agentName: 'Tester',
                    status: 'failed',
                    output: { passed: false, issuesFound: ['No code generated'] },
                    timestamp: new Date().toISOString(),
                    error: 'No code to test',
                };
            }

            const issues: string[] = [];

            // Basic syntax validations
            if (!code.includes('export')) {
                issues.push('Missing export statement');
            }
            if (!code.includes('return')) {
                issues.push('No JSX return statement found');
            }
            if ((code.match(/</g) || []).length !== (code.match(/>/g) || []).length) {
                issues.push('Mismatched JSX brackets');
            }
            if (!code.includes('className')) {
                issues.push('Warning: No Tailwind classes found');
            }

            const testsPassed = issues.length === 0;

            return {
                agentName: 'Tester',
                status: 'completed',
                output: {
                    passed: testsPassed,
                    issuesFound: issues,
                    totalTests: 4,
                    passedTests: 4 - issues.length,
                },
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            console.error('Tester Agent Error:', error);
            return {
                agentName: 'Tester',
                status: 'failed',
                output: {},
                timestamp: new Date().toISOString(),
                error: error instanceof Error ? error.message : 'Testing failed',
            };
        }
    }
}