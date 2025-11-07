import type { PortfolioState, UserInput, AgentOutput } from '../types/agent.types.js';
import { PlannerAgent } from '../agents/planner.agent.js';
import { CoderAgent } from '../agents/coder.agent.js';
import { TesterAgent } from '../agents/tester.agent.js';
import { ReviewerAgent } from '../agents/reviewer.agent.js';
import { DeployerAgent } from '../agents/deployer.agent.js';

interface AgentPipelineOptions {
  onAgentStart?: (agentName: string) => void;
  onAgentComplete?: (agentName: string, success: boolean) => void;
  onPipelineComplete?: (state: PortfolioState) => void;
  onError?: (error: Error) => void;
}

export class AgentOrchestratorService {
  static async runFullPipeline(
    portfolioState: PortfolioState,
    options: AgentPipelineOptions = {}
  ): Promise<PortfolioState> {
    try {
      const agents: Array<{
        name: string;
        execute: () => Promise<AgentOutput>;
      }> = [
          {
            name: 'Planner',
            execute: () => PlannerAgent.plan(portfolioState.userInput),
          },
          {
            name: 'Coder',
            execute: () => CoderAgent.generateCode(portfolioState),
          },
          {
            name: 'Tester',
            execute: () => TesterAgent.testCode(portfolioState),
          },
          {
            name: 'Reviewer',
            execute: () => ReviewerAgent.review(portfolioState),
          },
          {
            name: 'Deployer',
            execute: () => DeployerAgent.deploy(portfolioState),
          },
        ];

      for (const agent of agents) {
        try {
          console.log(`🚀 Starting ${agent.name} Agent...`);
          options.onAgentStart?.(agent.name);

          // Execute agent
          const result = await agent.execute();

          // Store result in portfolio state
          if (agent.name === 'Planner') {
            portfolioState.plan = result;
          } else if (agent.name === 'Coder') {
            portfolioState.code = result;
            portfolioState.generatedCode = result.output as string;
          } else if (agent.name === 'Tester') {
            portfolioState.tests = result;
          } else if (agent.name === 'Reviewer') {
            portfolioState.review = result;
          } else if (agent.name === 'Deployer') {
            portfolioState.deployment = result;
            if (result.output?.url) {
              portfolioState.liveUrl = result.output.url;
            }
          }

          console.log(`✅ ${agent.name} Agent completed`);
          options.onAgentComplete?.(agent.name, result.status === 'completed');
        } catch (agentError) {
          console.error(`❌ ${agent.name} Agent failed:`, agentError);
          options.onAgentComplete?.(agent.name, false);
          throw agentError;
        }
      }

      console.log('🎉 Full pipeline completed successfully');
      options.onPipelineComplete?.(portfolioState);

      return portfolioState;
    } catch (error) {
      console.error('Pipeline Error:', error);
      options.onError?.(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  }

  static async runSingleAgent(
    agentName: string,
    portfolioState: PortfolioState
  ): Promise<PortfolioState> {
    try {
      console.log(`🚀 Running ${agentName} Agent...`);

      let result: AgentOutput;

      switch (agentName.toLowerCase()) {
        case 'planner':
          result = await PlannerAgent.plan(portfolioState.userInput);
          portfolioState.plan = result;
          break;

        case 'coder':
          result = await CoderAgent.generateCode(portfolioState);
          portfolioState.code = result;
          portfolioState.generatedCode = result.output as string;
          break;

        case 'tester':
          result = await TesterAgent.testCode(portfolioState);
          portfolioState.tests = result;
          break;

        case 'reviewer':
          result = await ReviewerAgent.review(portfolioState);
          portfolioState.review = result;
          break;

        case 'deployer':
          result = await DeployerAgent.deploy(portfolioState);
          portfolioState.deployment = result;
          if (result.output?.url) {
            portfolioState.liveUrl = result.output.url;
          }
          break;

        default:
          throw new Error(`Unknown agent: ${agentName}`);
      }

      console.log(`✅ ${agentName} Agent completed`);
      return portfolioState;
    } catch (error) {
      console.error('Agent Error:', error);
      throw error;
    }
  }
}