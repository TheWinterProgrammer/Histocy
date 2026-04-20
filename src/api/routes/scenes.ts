/**
 * Scene Management Routes
 * Handles scene CRUD operations with user authentication
 */

import { Router, Request, Response } from 'express';
import { createResponse } from '../../utils/apiResponse';
import { catchAsync } from '../../utils/errorHandler';
import { requireAuth } from '../../middleware/auth';
import { SceneGenerator } from '../../services/sceneGenerator';
import { getSceneCache } from '../../services/sceneCache';
import {
  createScene,
  getSceneById,
  getScenesByUserId,
  updateScene,
  deleteScene,
  isSceneOwner,
  searchScenes,
} from '../../services/sceneService';
import { deleteSceneConversations } from '../../services/conversationService';
import { createLogger } from '../../utils/logger';

const router = Router();
const logger = createLogger('SceneRoutes');
const sceneGenerator = new SceneGenerator();
const sceneCache = getSceneCache();

/**
 * POST /api/scenes/generate
 * Generate a new historical scene (requires authentication)
 */
router.post(
  '/generate',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { documentText, title, tone } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    // Validation
    if (!documentText || typeof documentText !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'documentText is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (documentText.length < 10 || documentText.length > 50000) {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'documentText must be between 10 and 50000 characters')
        .requestId((req as any).id)
        .send(res);
    }

    if (!title || typeof title !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'title is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (title.length > 200) {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'title must be less than 200 characters')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      logger.info('Generating scene', {
        userId,
        title,
        textLength: documentText.length,
        requestId: (req as any).id,
      });

      // Generate scene using Claude
      const generatedScene = await sceneGenerator.generateScene({
        text: documentText,
        title: title || 'Untitled Scene',
        tone: (tone || 'dramatic') as any,
      });

      // Save to database
      const dbScene = await createScene({
        userId,
        title: generatedScene.title,
        description: generatedScene.description,
        setting: generatedScene.setting,
        characters: generatedScene.characters,
        plot: generatedScene.plot,
        visualElements: generatedScene.visualElements,
        dialogue: generatedScene.dialogue,
        tone: generatedScene.tone,
      });

      // Also cache for quick access
      sceneCache.set(dbScene.id, dbScene);

      logger.info('Scene generated and saved', {
        sceneId: dbScene.id,
        userId,
      });

      return createResponse()
        .status(201)
        .data({
          scene: dbScene,
          cached: true,
          cacheExpiration: '1 hour',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Scene generation error', { error, userId });
      return createResponse()
        .status(502)
        .error('GENERATION_ERROR', 'Failed to generate scene')
        .requestId((req as any).id)
        .send(res);
    }
  })
);

/**
 * GET /api/scenes
 * Get user's scenes with pagination (requires authentication)
 */
router.get(
  '/',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const search = req.query.search as string | undefined;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const skip = (page - 1) * limit;

      let result;
      if (search && search.trim()) {
        result = await searchScenes(userId, search, { skip, take: limit });
      } else {
        result = await getScenesByUserId(userId, { skip, take: limit });
      }

      logger.info('Fetched user scenes', {
        userId,
        count: result.scenes.length,
        total: result.total,
      });

      return createResponse()
        .status(200)
        .data({
          scenes: result.scenes,
          pagination: {
            page,
            limit,
            total: result.total,
            pages: Math.ceil(result.total / limit),
          },
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error fetching scenes', { error, userId });
      throw error;
    }
  })
);

/**
 * GET /api/scenes/:id
 * Get a specific scene (requires ownership)
 */
router.get(
  '/:id',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Try cache first
      let scene = sceneCache.get(id);

      // If not in cache, get from database
      if (!scene) {
        scene = await getSceneById(id);
      }

      if (!scene) {
        return createResponse()
          .status(404)
          .error('NOT_FOUND', 'Scene not found')
          .requestId((req as any).id)
          .send(res);
      }

      // Check ownership
      const owns = await isSceneOwner(id, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      logger.info('Fetched scene', { sceneId: id, userId });

      return createResponse()
        .status(200)
        .data({ scene })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error fetching scene', { error, sceneId: id, userId });
      throw error;
    }
  })
);

/**
 * PUT /api/scenes/:id
 * Update a scene (requires ownership)
 */
router.put(
  '/:id',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id;
    const updates = req.body;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check ownership
      const owns = await isSceneOwner(id, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      // Update scene
      const updatedScene = await updateScene(id, userId, updates);

      if (!updatedScene) {
        return createResponse()
          .status(404)
          .error('NOT_FOUND', 'Scene not found')
          .requestId((req as any).id)
          .send(res);
      }

      // Update cache
      sceneCache.set(id, updatedScene);

      logger.info('Scene updated', { sceneId: id, userId });

      return createResponse()
        .status(200)
        .data({ scene: updatedScene })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error updating scene', { error, sceneId: id, userId });
      throw error;
    }
  })
);

/**
 * DELETE /api/scenes/:id
 * Delete a scene (requires ownership)
 */
router.delete(
  '/:id',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check ownership
      const owns = await isSceneOwner(id, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      // Delete scene
      const deleted = await deleteScene(id, userId);

      if (!deleted) {
        return createResponse()
          .status(404)
          .error('NOT_FOUND', 'Scene not found')
          .requestId((req as any).id)
          .send(res);
      }

      // Delete associated conversations
      await deleteSceneConversations(id);

      // Clear from cache
      sceneCache.clear(id);

      logger.info('Scene deleted', { sceneId: id, userId });

      return createResponse()
        .status(200)
        .data({ message: 'Scene deleted successfully' })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error deleting scene', { error, sceneId: id, userId });
      throw error;
    }
  })
);

/**
 * POST /api/scenes/:id/generate-video
 * Queue video generation for a scene (requires ownership)
 */
router.post(
  '/:id/generate-video',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { duration } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      // Check ownership
      const owns = await isSceneOwner(id, userId);
      if (!owns) {
        return createResponse()
          .status(403)
          .error('FORBIDDEN', 'You do not have access to this scene')
          .requestId((req as any).id)
          .send(res);
      }

      logger.info('Queueing video generation', {
        sceneId: id,
        userId,
        duration: duration || 30,
      });

      // In production, this would queue a background job
      return createResponse()
        .status(202)
        .data({
          message: 'Video generation queued',
          sceneId: id,
          duration: duration || 30,
          estimatedDuration: `${duration || 30} seconds`,
          status: 'queued',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error queuing video generation', { error, sceneId: id, userId });
      throw error;
    }
  })
);

export default router;
