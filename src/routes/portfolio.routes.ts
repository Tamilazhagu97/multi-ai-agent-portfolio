import { Router, type NextFunction, type Request, type Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { PortfolioState, UserInput } from '../../dist/types/agent.types.js';
import { PlannerAgent } from '../agents/planner.agent.js';
import { CoderAgent } from '../agents/coder.agent.js';
import { TesterAgent } from '../agents/tester.agent.js';
import { ReviewerAgent } from '../agents/reviewer.agent.js';
import { DeployerAgent } from '../agents/deployer.agent.js';
import { AgentOrchestratorService } from '../../dist/services/agent-orchestrator.service.js';

const router = Router();
const portfolioStates = new Map<string, PortfolioState>();

// Helper function to validate sessionId - FIX TYPE ISSUE
const validateSessionId = (sessionId: string | undefined): sessionId is string => {
    return typeof sessionId === 'string' && sessionId.length > 0;
};

// Helper function to get portfolio state with validation - FIX TYPE ISSUE
const getPortfolioState = (sessionId: string | undefined, res: Response): PortfolioState | null => {
    if (!validateSessionId(sessionId)) {
        res.status(400).json({ error: 'Invalid or missing sessionId' });
        return null;
    }

    const state = portfolioStates.get(sessionId);
    if (!state) {
        res.status(404).json({ error: 'Session not found' });
        return null;
    }

    return state;
};

// Initialize portfolio generation
router.post('/generate', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userInput: UserInput = req.body;
        // Validate input
        if (!userInput.name || !userInput.skills || userInput.skills.length === 0) {
            return res.status(400).json({
                error: 'Invalid input. Name and at least one skill required.',
            });
        }

        const sessionId = uuidv4();

        const portfolioState: PortfolioState = {
            sessionId,
            userInput,
        };

        portfolioStates.set(sessionId, portfolioState);

        res.json({
            success: true,
            sessionId,
            message: 'Portfolio generation initialized',
            nextSteps: ['Use sessionId to fetch progress', 'Or connect via WebSocket for real-time updates'],
        });

        console.log(`📝 New portfolio session: ${sessionId}`);
    } catch (error) {
        next(error);
    }
});

// ============================================================================
// AUTO-GENERATE (Full Pipeline) - NEW ENDPOINT
// ============================================================================

router.post('/auto-generate/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        // Type guard: ensure sessionId exists
        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        console.log(`🤖 Starting auto-pipeline for session: ${sessionId}`);

        // Run full pipeline automatically
        const updatedState = await AgentOrchestratorService.runFullPipeline(
            portfolioState,
            {
                onAgentStart: (agentName) => {
                    console.log(`  → ${agentName} Agent started`);
                },
                onAgentComplete: (agentName, success) => {
                    console.log(`  → ${agentName} Agent ${success ? '✅ completed' : '❌ failed'}`);
                },
                onPipelineComplete: (state) => {
                    console.log(`✅ Pipeline completed for session: ${sessionId}`);
                },
                onError: (error) => {
                    console.error(`❌ Pipeline error:`, error.message);
                },
            }
        );

        // Update stored state
        portfolioStates.set(sessionId, updatedState);

        res.json({
            success: true,
            message: 'Pipeline completed successfully',
            sessionId,
            liveUrl: updatedState.liveUrl,
            generatedCode: updatedState.generatedCode,
            agents: {
                planner: updatedState.plan?.status,
                coder: updatedState.code?.status,
                tester: updatedState.tests?.status,
                reviewer: updatedState.review?.status,
                deployer: updatedState.deployment?.status,
            },
        });
    } catch (error) {
        console.error('Pipeline error:', error);
        res.status(500).json({
            error: 'Pipeline execution failed',
            message: error instanceof Error ? error.message : 'Unknown error',
        });
    }
});

// Plan stage
router.post('/plan/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        const plan = await PlannerAgent.plan(portfolioState.userInput);
        portfolioState.plan = plan;

        res.json(plan);
    } catch (error) {
        next(error);
    }
});

// Code generation stage
router.post('/code/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        if (!portfolioState.plan) {
            return res.status(400).json({
                error: 'Plan stage must be completed first',
            });
        }

        const code = await CoderAgent.generateCode(portfolioState);
        portfolioState.code = code;

        res.json(code);
    } catch (error) {
        next(error);
    }
});

// Testing stage
router.post('/test/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        if (!portfolioState.code) {
            return res.status(400).json({
                error: 'Code generation stage must be completed first',
            });
        }

        const tests = await TesterAgent.testCode(portfolioState);
        portfolioState.tests = tests;

        res.json(tests);
    } catch (error) {
        next(error);
    }
});

// Review stage
router.post('/review/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        if (!portfolioState.tests) {
            return res.status(400).json({
                error: 'Testing stage must be completed first',
            });
        }

        const review = await ReviewerAgent.review(portfolioState);
        portfolioState.review = review;

        res.json(review);
    } catch (error) {
        next(error);
    }
});

// Deploy stage
router.post('/deploy/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionId } = req.params;

        if (!sessionId) {
            return res.status(400).json({ error: 'sessionId is required' });
        }

        const portfolioState = getPortfolioState(sessionId, res);
        if (!portfolioState) return;

        if (!portfolioState.review) {
            return res.status(400).json({
                error: 'Review stage must be completed first',
            });
        }

        const deployment = await DeployerAgent.deploy(portfolioState);
        portfolioState.deployment = deployment;

        if (deployment.output?.url) {
            portfolioState.liveUrl = deployment.output.url;
        }

        res.json(deployment);
    } catch (error) {
        next(error);
    }
});

// Get progress
router.get('/progress/:sessionId', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    if (!sessionId) {
        return res.status(400).json({ error: 'sessionId is required' });
    }

    const portfolioState = getPortfolioState(sessionId, res);
    if (!portfolioState) return;

    res.json({
        sessionId: portfolioState.sessionId,
        plan: {
            status: portfolioState.plan?.status || 'pending',
            progress: portfolioState.plan ? 100 : 0,
        },
        code: {
            status: portfolioState.code?.status || 'pending',
            progress: portfolioState.code ? 100 : 0,
        },
        tests: {
            status: portfolioState.tests?.status || 'pending',
            progress: portfolioState.tests ? 100 : 0,
        },
        review: {
            status: portfolioState.review?.status || 'pending',
            progress: portfolioState.review ? 100 : 0,
        },
        deployment: {
            status: portfolioState.deployment?.status || 'pending',
            progress: portfolioState.deployment ? 100 : 0,
        },
        liveUrl: portfolioState.liveUrl || null,
        overall: {
            status:
                portfolioState.deployment?.status ||
                portfolioState.review?.status ||
                portfolioState.tests?.status ||
                'pending',
            completedAgents: [
                portfolioState.plan ? 'Planner' : null,
                portfolioState.code ? 'Coder' : null,
                portfolioState.tests ? 'Tester' : null,
                portfolioState.review ? 'Reviewer' : null,
                portfolioState.deployment ? 'Deployer' : null,
            ].filter(Boolean),
        },
    });
});

// Get all sessions (admin endpoint)
router.get('/sessions', (req: Request, res: Response) => {
    const sessions = Array.from(portfolioStates.values()).map((state) => ({
        sessionId: state.sessionId,
        userName: state.userInput.name,
        createdAt: new Date().toISOString(),
        status: state.deployment?.status || state.review?.status || 'generating',
        liveUrl: state.liveUrl,
    }));

    res.json({
        totalSessions: sessions.length,
        sessions,
    });
});

// Get portfolio details
router.get('/:sessionId', (req: Request, res: Response) => {
    const { sessionId } = req.params;

    if (!sessionId) {
        return res.status(400).json({ error: 'sessionId is required' });
    }

    const portfolioState = getPortfolioState(sessionId, res);
    if (!portfolioState) return;

    res.json({
        sessionId: portfolioState.sessionId,
        userInput: portfolioState.userInput,
        outputs: {
            plan: portfolioState.plan?.output,
            code: portfolioState.code?.output,
            tests: portfolioState.tests?.output,
            review: portfolioState.review?.output,
            deployment: portfolioState.deployment?.output,
        },
        liveUrl: portfolioState.liveUrl,
    });
});

export default router;