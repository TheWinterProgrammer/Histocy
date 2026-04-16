/**
 * Histocy Express API Server
 * Handles scene generation, character chat, and media serving
 */

import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import { SceneGenerator } from '../services/sceneGenerator';
import { CharacterChat } from '../services/characterChat';
import { getSceneCache } from '../services/sceneCache';
import { createLogger } from '../utils/logger';
import { errorHandler, catchAsync, AppError } from '../utils/errorHandler';
import { createRateLimiter } from '../middleware/rateLimiter';
import { sendSuccess, sendError, createResponse } from '../utils/apiResponse';
import {
  sanitizeBody,
  validateSceneGeneration,
  validateChatRequest,
  validateVideoGeneration
} from '../middleware/validation';

// Load environment variables
dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;
const logger = createLogger('API');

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
// SERVICE INITIALIZATION
// ============================================================================

const sceneGenerator = new SceneGenerator();
const characterChat = new CharacterChat();
const sceneCache = getSceneCache();

logger.info('Services initialized', {
  sceneGenerator: 'Ready',
  characterChat: 'Ready',
  sceneCache: 'Ready'
});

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
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    })
    .requestId((req as any).id)
    .send(res);
});

// ============================================================================
// ROUTES - SCENE GENERATION
// ============================================================================

/**
 * POST /api/scenes/generate
 * Generate a historical scene from document text
 */
app.post(
  '/api/scenes/generate',
  validateSceneGeneration,
  catchAsync(async (req: Request, res: Response) => {
    const { documentText, title, tone } = req.body;

    logger.info('Generating scene', {
      title: title || 'Untitled',
      textLength: documentText.length,
      requestId: (req as any).id
    });

    const scene = await sceneGenerator.generateScene({
      text: documentText,
      title: title || 'Untitled Scene',
      tone: tone || 'dramatic'
    });

    // Cache the generated scene
    sceneCache.set(scene.id, scene);

    logger.info('Scene generated successfully', {
      sceneId: scene.id,
      characterCount: scene.characters.length,
      requestId: (req as any).id
    });

    return createResponse()
      .status(201)
      .data({
        scene,
        cached: true,
        cacheExpiration: '1 hour'
      })
      .requestId((req as any).id)
      .send(res);
  })
);

/**
 * POST /api/scenes/generate-video
 * Generate a Remotion video for a scene
 */
app.post(
  '/api/scenes/generate-video',
  validateVideoGeneration,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, duration } = req.body;

    logger.info('Queueing video generation', {
      sceneId,
      duration: duration || 30,
      requestId: (req as any).id
    });

    // In production, this would queue a background job
    return createResponse()
      .status(202)
      .data({
        message: 'Video generation queued',
        sceneId,
        duration: duration || 30,
        estimatedDuration: `${duration || 30} seconds`,
        status: 'queued'
      })
      .requestId((req as any).id)
      .send(res);
  })
);

// ============================================================================
// ROUTES - CHARACTER CHAT
// ============================================================================

/**
 * POST /api/chat
 * Chat with a character from a historical scene
 */
app.post(
  '/api/chat',
  validateChatRequest,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName, message, conversationHistory } = req.body;

    logger.info('Processing chat message', {
      sceneId,
      characterName,
      messageLength: message.length,
      requestId: (req as any).id
    });

    const response = await characterChat.chat({
      sceneId,
      characterName,
      userMessage: message,
      conversationHistory: conversationHistory || []
    });

    return createResponse()
      .status(200)
      .data({
        id: response.id,
        characterResponse: response.message,
        metadata: response.metadata
      })
      .requestId((req as any).id)
      .send(res);
  })
);

/**
 * POST /api/chat/stream
 * Stream character chat response (SSE)
 */
app.post(
  '/api/chat/stream',
  validateChatRequest,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName, message, conversationHistory } = req.body;

    logger.info('Starting chat stream', {
      sceneId,
      characterName,
      requestId: (req as any).id
    });

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let chunkCount = 0;

    // Call chatStream with input and callbacks as separate arguments
    await characterChat.chatStream(
      {
        sceneId,
        characterName,
        userMessage: message,
        conversationHistory: conversationHistory || []
      },
      {
        onChunk: (chunk: string) => {
          chunkCount++;
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        },
        onComplete: (metadata: any) => {
          logger.info('Chat stream completed', {
            characterName,
            chunksCount: chunkCount,
            requestId: (req as any).id
          });
          res.write(`data: ${JSON.stringify({ complete: true, metadata })}\n\n`);
          res.end();
        },
        onError: (error: string) => {
          logger.warn('Chat stream error', {
            error,
            characterName,
            requestId: (req as any).id
          });
          res.write(`data: ${JSON.stringify({ error })}\n\n`);
          res.end();
        }
      }
    );
  })
);

/**
 * GET /api/chat/history/:sceneId/:characterName
 * Get conversation history for a character
 */
app.get('/api/chat/history/:sceneId/:characterName', (req: Request, res: Response) => {
  const { sceneId, characterName } = req.params;

  logger.info('Fetching chat history', {
    sceneId,
    characterName,
    requestId: (req as any).id
  });

  const history = characterChat.getHistory(sceneId, characterName);

  return createResponse()
    .status(200)
    .data({
      sceneId,
      characterName,
      history,
      messageCount: history.length
    })
    .requestId((req as any).id)
    .send(res);
});

/**
 * DELETE /api/chat/history/:sceneId/:characterName
 * Clear conversation history
 */
app.delete(
  '/api/chat/history/:sceneId/:characterName',
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName } = req.params;

    logger.info('Clearing chat history', {
      sceneId,
      characterName,
      requestId: (req as any).id
    });

    characterChat.clearHistory(sceneId, characterName);

    return createResponse()
      .status(200)
      .data({
        message: `History cleared for ${characterName}`,
        sceneId,
        characterName
      })
      .requestId((req as any).id)
      .send(res);
  })
);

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
