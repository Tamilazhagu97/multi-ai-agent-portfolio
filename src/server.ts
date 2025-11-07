import { fileURLToPath } from "url";
import path from "path";

// ESM-safe version of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import dotenv from "dotenv";
// Force-load .env with an absolute path
dotenv.config({
    path: path.resolve(__dirname, "../.env"),
});

import express from 'express';
import type { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import * as Sentry from '@sentry/node';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { createServer } from 'http';
import mongoose from 'mongoose';

// Import agents
import { PlannerAgent } from './agents/planner.agent.js';
import { CoderAgent } from './agents/coder.agent.js';
import { TesterAgent } from './agents/tester.agent.js';
import { ReviewerAgent } from './agents/reviewer.agent.js';
import { DeployerAgent } from './agents/deployer.agent.js';

// Import types
import type { AgentOutput, PortfolioState, UserInput } from './types/agent.types.js';
import portfolioRoutes from "./routes/portfolio.routes.js";

// ============================================================================
// TYPES
// ============================================================================

interface ValidatedPortfolioState extends PortfolioState {
    sessionId: string;
    userInput: UserInput;
}

// ============================================================================
// INITIALIZATION
// ============================================================================

const app: Express = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'https://chimerical-lollipop-c0c623.netlify.app'],
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Initialize Sentry for error tracking
if (process.env.SENTRY_DSN) {
    Sentry.init({ dsn: process.env.SENTRY_DSN, environment: NODE_ENV, tracesSampleRate: 1.0, });
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// Type guard for sessionId validation
const validateSessionId = (sessionId: string | undefined): sessionId is string => {
    return typeof sessionId === 'string' && sessionId.length > 0;
};

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        const statusCode = res.statusCode;
        const method = req.method;
        const path = req.path;

        const log = `[${new Date().toISOString()}] ${method} ${path} - ${statusCode} (${duration}ms)`;

        if (statusCode >= 400) {
            console.error(log);
        } else {
            console.log(log);
        }
    });

    next();
});

// CORS middleware
app.use(
    cors({
        origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'https://chimerical-lollipop-c0c623.netlify.app'],
        credentials: true,
    })
);

// Body parser middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));


// Rate limiting middleware
const limiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 100,
    message: "Too many requests, please try again later.",
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
});

const generateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    message: "Too many portfolio generations. Please wait before trying again.",
    skipSuccessfulRequests: false,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ""),
});
app.use('/api/', limiter);
app.use('/api/portfolio/generate', generateLimiter);

// ============================================================================
// STORAGE & STATE MANAGEMENT
// ============================================================================

// In-memory storage for portfolio states
const portfolioStates = new Map<string, PortfolioState>();

// Connected WebSocket clients
const connectedClients = new Map<string, Socket>();

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

// Optional: MongoDB connection for persistence
async function connectDatabase() {
    if (!process.env.MONGODB_URI) {
        console.log('⚠️  MongoDB URI not provided. Using in-memory storage.');
        return;
    }

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        // Continue with in-memory storage as fallback
    }
}

// ============================================================================
// WEBSOCKET EVENT HANDLERS
// ============================================================================

io.on('connection', (socket: Socket) => {
    console.log(`📡 Client connected: ${socket.id}`);
    connectedClients.set(socket.id, socket);

    // Handle start-generation event
    socket.on('start-generation', async (userInput: UserInput) => {
        const sessionId = uuidv4();

        try {
            // Initialize portfolio state
            const portfolioState: PortfolioState = {
                sessionId,
                userInput,
            };
            portfolioStates.set(sessionId, portfolioState);

            socket.emit('session-created', { sessionId });
            console.log(`🚀 Generation started for session: ${sessionId}`);

            // Run agents sequentially
            const agents: Array<{
                name: string;
                agent: (input: UserInput | PortfolioState) => Promise<AgentOutput>;
            }> = [
                    { name: 'Planner', agent: (input) => PlannerAgent.plan(input as UserInput) },
                    { name: 'Coder', agent: (input) => CoderAgent.generateCode(input as PortfolioState) },
                    { name: 'Tester', agent: (input) => TesterAgent.testCode(input as PortfolioState) },
                    { name: 'Reviewer', agent: (input) => ReviewerAgent.review(input as PortfolioState) },
                    { name: 'Deployer', agent: (input) => DeployerAgent.deploy(input as PortfolioState) },
                ];

            for (const { name, agent } of agents) {
                try {
                    // Emit processing status
                    socket.emit('agent-update', {
                        agent: name,
                        status: 'processing',
                        progress: 25,
                    });

                    // Execute agent
                    let agentOutput: AgentOutput | undefined;

                    if (name === 'Planner') {
                        agentOutput = await agent(userInput);
                        portfolioState.plan = agentOutput;
                    } else if (name === 'Coder') {
                        agentOutput = await agent(portfolioState);
                        portfolioState.code = agentOutput;
                    } else if (name === 'Tester') {
                        agentOutput = await agent(portfolioState);
                        portfolioState.tests = agentOutput;
                    } else if (name === 'Reviewer') {
                        agentOutput = await agent(portfolioState);
                        portfolioState.review = agentOutput;
                    } else if (name === 'Deployer') {
                        agentOutput = await agent(portfolioState);
                        portfolioState.deployment = agentOutput;

                        // Extract live URL
                        if (agentOutput?.output?.url) {
                            portfolioState.liveUrl = agentOutput.output.url;
                        }
                    }

                    // Emit completion status
                    socket.emit('agent-update', {
                        agent: name,
                        status: 'completed',
                        progress: 100,
                        output: agentOutput?.output,
                    });

                    console.log(`✅ ${name} Agent completed`);
                } catch (agentError) {
                    const errorMessage =
                        agentError instanceof Error ? agentError.message : 'Unknown error';

                    socket.emit('agent-update', {
                        agent: name,
                        status: 'failed',
                        progress: 0,
                        error: errorMessage,
                    });

                    socket.emit('error', {
                        agent: name,
                        message: `${name} agent failed: ${errorMessage}`,
                    });

                    console.error(`❌ ${name} Agent failed:`, errorMessage);
                    throw agentError;
                }
            }

            // All agents completed successfully
            socket.emit('generation-complete', {
                sessionId,
                liveUrl: portfolioState.liveUrl,
                generatedCode: portfolioState.code?.output,
            });

            console.log(`🎉 Generation completed for session: ${sessionId}`);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            socket.emit('error', { message: `Generation pipeline failed: ${errorMessage}` });

            if (process.env.SENTRY_DSN) {
                Sentry.captureException(error);
            }

            console.error('❌ Generation pipeline error:', error);
        }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        console.log(`📡 Client disconnected: ${socket.id}`);
        connectedClients.delete(socket.id);
    });
});

// ============================================================================
// REST API ROUTES
// ============================================================================

// Health check
app.get('/api/health', (req: Request, res: Response) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: NODE_ENV,
    });
});

app.use("/api/portfolio", portfolioRoutes);


// ============================================================================
// ERROR HANDLING
// ============================================================================

// 404 handler
app.use((req: Request, res: Response) => {
    res.status(404).json({
        error: 'Not found',
        path: req.path,
        method: req.method,
    });
});

// Global error handler
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
    console.error('❌ Error:', error);

    if (process.env.SENTRY_DSN) {
        Sentry.captureException(error);
    }

    const statusCode = res.statusCode !== 200 ? res.statusCode : 500;

    res.status(statusCode).json({
        error: {
            message: error.message || 'Internal server error',
            status: statusCode,
            timestamp: new Date().toISOString(),
            ...(NODE_ENV === 'development' && { stack: error.stack }),
        },
    });
});

// Sentry error handler (must be after other handlers)
// if (process.env.SENTRY_DSN) {
//     app.use(Sentry.Handlers.errorHandler());
// }

// ============================================================================
// SERVER STARTUP
// ============================================================================

async function startServer() {
    try {
        // Connect to database
        await connectDatabase();

        // Start HTTP server
        httpServer.listen(PORT, () => {
            console.log(`
  🤖 AI Portfolio Generator Server                         
  ✅ Server running on port ${PORT}                           
  🌍 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:5173'}
  🔌 WebSocket: ws://localhost:${PORT}                         
  📊 Health: http://localhost:${PORT}/api/health               
  🏪 Sessions: http://localhost:${PORT}/api/portfolio/sessions 
  Environment: ${NODE_ENV}                                      
      `);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('📋 SIGTERM signal received: closing HTTP server');
    httpServer.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('📋 SIGINT signal received: closing HTTP server');
    httpServer.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
    });
});

// ============================================================================
// START SERVER
// ============================================================================

startServer();