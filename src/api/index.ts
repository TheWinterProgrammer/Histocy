/**
 * Histocy Express API Server
 * Handles scene generation, character chat, and media serving with authentication
 */

import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import { createLogger } from '../utils/logger';
import { errorHandler } from '../utils/errorHandler';
import { createRateLimiter } from '../middleware/rateLimiter';
import { sanitizeBody } from '../middleware/validation';
import { createResponse } from '../utils/apiResponse';
import { checkDatabaseConnection, disconnectDatabase } from '../services/database';

// Route imports
import usersRouter from './routes/users';
import scenesRouter from './routes/scenes';
import chatRouter from './routes/chat';

// Load environment variables
dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;
const logger = createLogger('API');

// Database initialization
let dbReady = false;

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Body parser middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// CORS configuration
app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? ['https://histocy.app']
        : ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Rate limiting middleware
const rateLimiter = createRateLimiter({
  windowMs: 60000, // 1 minute
  maxRequests: 100,
  message: 'Too many requests, please try again later'
});
app.use(rateLimiter);

// Request ID middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  (req as any).id = uuidv4();
  res.setHeader('X-Request-ID', (req as any).id);
  next();
});

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.path}`, {
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      requestId: (req as any).id
    });
  });
  next();
});

// Sanitization middleware
app.use(sanitizeBody);

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

(async () => {
  try {
    const connected = await checkDatabaseConnection();
    if (connected) {
      dbReady = true;
      logger.info('Database connected successfully');
    } else {
      logger.warn('Database connection check failed - will retry');
    }
  } catch (error) {
    logger.error('Database initialization error', { error });
  }
})();

// ============================================================================
// ROUTES - HEALTH CHECK
// ============================================================================

/**
 * Health check endpoint
 */
app.get('/health', (req: Request, res: Response) => {
  return createResponse()
    .status(200)
    .data({
      status: 'ok',
      database: dbReady ? 'connected' : 'connecting',
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    })
    .requestId((req as any).id)
    .send(res);
});

// ============================================================================
// ROUTES - MOUNTED ROUTERS
// ============================================================================

// Mount route handlers
app.use('/api/users', usersRouter);
app.use('/api/scenes', scenesRouter);
app.use('/api/chat', chatRouter);

// ============================================================================
// ROUTES - STATIC ASSETS
// ============================================================================

app.use('/public', express.static('public'));

// ============================================================================
// ROUTES - ROOT
// ============================================================================

app.get('/', (req: Request, res: Response) => {
  return createResponse()
    .status(200)
    .data({
      name: 'Histocy API',
      version: '0.1.0',
      description: 'AI Historical Scene Recreation & Character Chat',
      endpoints: {
        health: 'GET /health',
        sceneGeneration: 'POST /api/scenes/generate',
        videoGeneration: 'POST /api/scenes/generate-video',
        chat: 'POST /api/chat',
        chatStream: 'POST /api/chat/stream',
        chatHistory: 'GET /api/chat/history/:sceneId/:characterName',
        clearHistory: 'DELETE /api/chat/history/:sceneId/:characterName'
      },
      documentation: 'https://github.com/TheWinterProgrammer/Histocy',
      openapi: '/openapi.yaml'
    })
    .requestId((req as any).id)
    .send(res);
});

// ============================================================================
// 404 HANDLER
// ============================================================================

app.use((req: Request, res: Response) => {
  logger.warn('Not found', {
    path: req.path,
    method: req.method,
    requestId: (req as any).id
  });

  return sendError(
    res,
    'NOT_FOUND',
    'Endpoint not found',
    404,
    { path: req.path, method: req.method },
    (req as any).id
  );
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use(errorHandler);

// ============================================================================
// SERVER STARTUP
// ============================================================================

const server = app.listen(port, () => {
  logger.info(
    `
╔════════════════════════════════════════════════════════════╗
║           🎭 Histocy API Server Started 🎭                ║
║                                                            ║
║  Server:  http://localhost:${port}                           ║
║  Env:     ${process.env.NODE_ENV || 'development'}                    ║
║  Time:    ${new Date().toISOString()}           ║
║                                                            ║
║  Ready for scene generation & character chat ✨            ║
╚════════════════════════════════════════════════════════════╝
    `
  );
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received: shutting down gracefully');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received: shutting down gracefully');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

export default app;
