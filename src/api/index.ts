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

// Load environment variables
dotenv.config();

const app: Express = express();
const port = process.env.PORT || 3000;

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Body parser middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://histocy.app'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Error handling middleware setup
const handleError = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[ERROR]', err.message, err.stack);
  res.status(err.statusCode || 500).json({
    error: err.message || 'Internal Server Error',
    requestId: req.id || 'unknown'
  });
};

// ============================================================================
// SERVICE INITIALIZATION
// ============================================================================

const sceneGenerator = new SceneGenerator();
const characterChat = new CharacterChat();

// ============================================================================
// REQUEST ID MIDDLEWARE
// ============================================================================

app.use((req: Request, res: Response, next: NextFunction) => {
  (req as any).id = uuidv4();
  res.setHeader('X-Request-ID', (req as any).id);
  next();
});

// ============================================================================
// ROUTES - HEALTH CHECK
// ============================================================================

/**
 * Health check endpoint
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    requestId: (req as any).id
  });
});

// ============================================================================
// ROUTES - SCENE GENERATION
// ============================================================================

/**
 * POST /api/scenes/generate
 * Generate a historical scene from document text
 * 
 * Body:
 *   - documentText: string - The historical document/text to generate a scene from
 *   - title?: string - Optional scene title
 *   - tone?: string - Optional tone/style for the scene
 */
app.post('/api/scenes/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { documentText, title, tone } = req.body;
    
    if (!documentText) {
      return res.status(400).json({
        error: 'documentText is required'
      });
    }

    console.log(`[SCENE] Generating scene from document...`);
    
    const scene = await sceneGenerator.generateScene({
      text: documentText,
      title: title || 'Untitled Scene',
      tone: tone || 'dramatic'
    });

    res.json({
      success: true,
      scene,
      requestId: (req as any).id
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/scenes/generate-video
 * Generate a Remotion video for a scene
 * 
 * Body:
 *   - sceneId: string - The scene ID to render
 *   - duration?: number - Optional video duration in seconds (default: 30)
 */
app.post('/api/scenes/generate-video', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sceneId, duration } = req.body;
    
    if (!sceneId) {
      return res.status(400).json({
        error: 'sceneId is required'
      });
    }

    console.log(`[VIDEO] Queuing video generation for scene: ${sceneId}`);
    
    // In production, this would queue a background job
    res.json({
      success: true,
      message: 'Video generation queued',
      sceneId,
      estimatedDuration: `${duration || 30} seconds`,
      requestId: (req as any).id
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// ROUTES - CHARACTER CHAT
// ============================================================================

/**
 * POST /api/chat
 * Chat with a character from a historical scene
 * 
 * Body:
 *   - sceneId: string - The scene ID
 *   - characterName: string - The character to chat with
 *   - message: string - User's message
 *   - conversationHistory?: Array - Previous messages for context
 */
app.post('/api/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sceneId, characterName, message, conversationHistory } = req.body;
    
    if (!sceneId || !characterName || !message) {
      return res.status(400).json({
        error: 'sceneId, characterName, and message are required'
      });
    }

    console.log(`[CHAT] Message from user to ${characterName} in scene ${sceneId}`);
    
    const response = await characterChat.chat({
      sceneId,
      characterName,
      userMessage: message,
      conversationHistory: conversationHistory || []
    });

    res.json({
      success: true,
      characterResponse: response.message,
      metadata: response.metadata,
      requestId: (req as any).id
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/chat/stream
 * Stream character chat response (SSE)
 */
app.post('/api/chat/stream', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sceneId, characterName, message, conversationHistory } = req.body;
    
    if (!sceneId || !characterName || !message) {
      return res.status(400).json({
        error: 'sceneId, characterName, and message are required'
      });
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    console.log(`[CHAT:STREAM] Streaming response for ${characterName}`);
    
    await characterChat.chatStream({
      sceneId,
      characterName,
      userMessage: message,
      conversationHistory: conversationHistory || [],
      onChunk: (chunk: string) => {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      },
      onComplete: (metadata: any) => {
        res.write(`data: ${JSON.stringify({ complete: true, metadata })}\n\n`);
        res.end();
      },
      onError: (error: string) => {
        res.write(`data: ${JSON.stringify({ error })}\n\n`);
        res.end();
      }
    });
  } catch (error) {
    next(error);
  }
});

// ============================================================================
// ROUTES - STATIC ASSETS
// ============================================================================

app.use('/public', express.static('public'));

// ============================================================================
// ROUTES - ROOT
// ============================================================================

app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'Histocy API',
    version: '0.1.0',
    description: 'AI Historical Scene Recreation & Character Chat',
    endpoints: {
      health: 'GET /health',
      sceneGeneration: 'POST /api/scenes/generate',
      videoGeneration: 'POST /api/scenes/generate-video',
      chat: 'POST /api/chat',
      chatStream: 'POST /api/chat/stream'
    },
    requestId: (req as any).id
  });
});

// ============================================================================
// 404 HANDLER
// ============================================================================

app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
    method: req.method,
    requestId: (req as any).id
  });
});

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use(handleError);

// ============================================================================
// SERVER STARTUP
// ============================================================================

const server = app.listen(port, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║           🎭 Histocy API Server Started 🎭                ║
║                                                            ║
║  Server:  http://localhost:${port}                           ║
║  Env:     ${process.env.NODE_ENV || 'development'}                    ║
║  Time:    ${new Date().toISOString()}           ║
║                                                            ║
║  Ready for scene generation & character chat ✨            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

export default app;
