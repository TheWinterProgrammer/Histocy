/**
 * Character Chat Routes
 * Handles chat conversations with historical characters
 */

import { Router, Request, Response } from 'express';
import { createResponse } from '../../utils/apiResponse';
import { catchAsync } from '../../utils/errorHandler';
import { requireAuth } from '../../middleware/auth';
import { CharacterChat } from '../../services/characterChat';
import {
  getOrCreateConversation,
  addMessage,
  clearConversationHistory,
  getUserConversations,
  getConversationStats,
  getConversationHistory,
} from '../../services/conversationService';
import { isSceneOwner } from '../../services/sceneService';
import { createLogger } from '../../utils/logger';

const router = Router();
const logger = createLogger('ChatRoutes');
const characterChat = new CharacterChat();

/**
 * POST /api/chat
 * Send a message to a character (requires authentication)
 */
router.post(
  '/',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName, message, conversationHistory } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    // Validation
    if (!sceneId || typeof sceneId !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'sceneId is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (!characterName || typeof characterName !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'characterName is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (!message || typeof message !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'message is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (message.length < 1 || message.length > 2000) {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'message must be between 1 and 2000 characters')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check scene ownership
      const owns = await isSceneOwner(sceneId, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      logger.info('Processing chat message', {
        sceneId,
        characterName,
        userId,
        messageLength: message.length,
      });

      // Get conversation history from database
      const historyData = await getConversationHistory(sceneId, userId, characterName);

      // Call character chat service
      const response = await characterChat.chat({
        sceneId,
        characterName,
        userMessage: message,
        conversationHistory: historyData,
      });

      // Store messages in database
      await addMessage(sceneId, userId, characterName, 'user', message);
      await addMessage(
        sceneId,
        userId,
        characterName,
        'character',
        response.message,
        response.metadata.emotion
      );

      logger.info('Chat message processed', {
        sceneId,
        characterName,
        userId,
      });

      return createResponse()
        .status(200)
        .data({
          id: response.id,
          characterResponse: response.message,
          metadata: response.metadata,
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Chat error', { error, sceneId, characterName, userId });
      throw error;
    }
  })
);

/**
 * POST /api/chat/stream
 * Stream a character's response using SSE (requires authentication)
 */
router.post(
  '/stream',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName, message, conversationHistory } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'User not found' },
        requestId: (req as any).id,
      });
      return;
    }

    // Validation
    if (!sceneId || !characterName || !message) {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Missing required fields' },
        requestId: (req as any).id,
      });
      return;
    }

    try {
      // Check scene ownership
      const owns = await isSceneOwner(sceneId, userId);
      if (!owns) {
        res.status(403).json({
          error: { code: 'FORBIDDEN', message: 'You do not have access to this scene' },
          requestId: (req as any).id,
        });
        return;
      }

      logger.info('Starting chat stream', {
        sceneId,
        characterName,
        userId,
      });

      // Set SSE headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      // Get conversation history from database
      const historyData = await getConversationHistory(sceneId, userId, characterName);

      let chunkCount = 0;

      // Stream chat response
      await characterChat.chatStream(
        {
          sceneId,
          characterName,
          userMessage: message,
          conversationHistory: historyData,
        },
        {
          onChunk: (chunk: string) => {
            chunkCount++;
            res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
          },
          onComplete: async (metadata: any) => {
            logger.info('Chat stream completed', {
              sceneId,
              characterName,
              userId,
              chunkCount,
            });

            // Store messages in database
            await addMessage(sceneId, userId, characterName, 'user', message);
            await addMessage(
              sceneId,
              userId,
              characterName,
              'character',
              metadata.message || '',
              metadata.emotion
            );

            res.write(`data: ${JSON.stringify({ complete: true, metadata })}\n\n`);
            res.end();
          },
          onError: (error: string) => {
            logger.warn('Chat stream error', {
              error,
              sceneId,
              characterName,
              userId,
            });
            res.write(`data: ${JSON.stringify({ error })}\n\n`);
            res.end();
          },
        }
      );
    } catch (error) {
      logger.error('Chat stream setup error', { error, sceneId, characterName, userId });
      res.write(
        `data: ${JSON.stringify({ error: 'Failed to start streaming' })}\n\n`
      );
      res.end();
    }
  })
);

/**
 * GET /api/chat/history/:sceneId/:characterName
 * Get conversation history (requires ownership)
 */
router.get(
  '/history/:sceneId/:characterName',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check scene ownership
      const owns = await isSceneOwner(sceneId, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      logger.info('Fetching chat history', {
        sceneId,
        characterName,
        userId,
      });

      const history = await getConversationHistory(sceneId, userId, characterName);

      return createResponse()
        .status(200)
        .data({
          sceneId,
          characterName,
          messageCount: history.length,
          history,
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error fetching chat history', { error, sceneId, characterName, userId });
      throw error;
    }
  })
);

/**
 * DELETE /api/chat/history/:sceneId/:characterName
 * Clear conversation history (requires ownership)
 */
router.delete(
  '/history/:sceneId/:characterName',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { sceneId, characterName } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check scene ownership
      const owns = await isSceneOwner(sceneId, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      logger.info('Clearing chat history', {
        sceneId,
        characterName,
        userId,
      });

      await clearConversationHistory(sceneId, userId, characterName);

      return createResponse()
        .status(200)
        .data({
          message: `History cleared for ${characterName}`,
          sceneId,
          characterName,
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error clearing chat history', { error, sceneId, characterName, userId });
      throw error;
    }
  })
);

/**
 * GET /api/chat/conversations
 * Get all conversations for the user (requires authentication)
 */
router.get(
  '/conversations',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const sceneId = req.query.sceneId as string | undefined;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const conversations = await getUserConversations(userId, sceneId);

      logger.info('Fetched user conversations', {
        userId,
        count: conversations.length,
      });

      return createResponse()
        .status(200)
        .data({
          conversations,
          count: conversations.length,
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error fetching conversations', { error, userId });
      throw error;
    }
  })
);

/**
 * GET /api/chat/stats
 * Get conversation statistics (requires authentication)
 */
router.get(
  '/stats',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const stats = await getConversationStats(userId);

      logger.info('Fetched conversation stats', {
        userId,
        totalConversations: stats.totalConversations,
        totalMessages: stats.totalMessages,
      });

      return createResponse()
        .status(200)
        .data(stats)
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error fetching conversation stats', { error, userId });
      throw error;
    }
  })
);

export default router;
