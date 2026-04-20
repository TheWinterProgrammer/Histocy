/**
 * Scene Database Service
 * Handles CRUD operations for scenes using Prisma
 */

import { Prisma, Scene as PrismaScene } from '@prisma/client';
import { getPrismaClient } from './database';
import { createLogger } from '../utils/logger';
import { Scene, Character, DialogueLine } from './sceneGenerator';

const logger = createLogger('SceneService');

// Types for database operations
export interface CreateSceneInput {
  userId: string;
  title: string;
  description: string;
  setting: Scene['setting'];
  characters: Character[];
  plot: Scene['plot'];
  visualElements: Scene['visualElements'];
  dialogue: DialogueLine[];
  tone: string;
}

export interface UpdateSceneInput {
  title?: string;
  description?: string;
  setting?: Partial<Scene['setting']>;
  characters?: Character[];
  plot?: Partial<Scene['plot']>;
  visualElements?: Partial<Scene['visualElements']>;
  dialogue?: DialogueLine[];
  tone?: string;
}

/**
 * Convert Prisma scene to API Scene format
 */
function toApiScene(prismaScene: PrismaScene): Scene {
  return {
    id: prismaScene.id,
    title: prismaScene.title,
    description: prismaScene.description,
    setting: prismaScene.setting as Scene['setting'],
    characters: (prismaScene.characters as unknown as Character[]) || [],
    plot: prismaScene.plot as Scene['plot'],
    visualElements: prismaScene.visualElements as Scene['visualElements'],
    dialogue: (prismaScene.dialogue as unknown as DialogueLine[]) || [],
    generatedAt: prismaScene.generatedAt.toISOString(),
    tone: prismaScene.tone,
  };
}

/**
 * Create a new scene in the database
 */
export async function createScene(input: CreateSceneInput): Promise<Scene> {
  const prisma = getPrismaClient();

  try {
    const scene = await prisma.scene.create({
      data: {
        userId: input.userId,
        title: input.title,
        description: input.description,
        setting: input.setting as Prisma.InputJsonValue,
        characters: input.characters.map(c => c as Prisma.InputJsonValue),
        plot: input.plot as Prisma.InputJsonValue,
        visualElements: input.visualElements as Prisma.InputJsonValue,
        dialogue: input.dialogue.map(d => d as Prisma.InputJsonValue),
        tone: input.tone,
      },
    });

    logger.info('Scene created in database', { sceneId: scene.id, userId: input.userId });
    return toApiScene(scene);
  } catch (error) {
    logger.error('Error creating scene', { error, userId: input.userId });
    throw new Error('Failed to create scene');
  }
}

/**
 * Get a scene by ID
 */
export async function getSceneById(sceneId: string): Promise<Scene | null> {
  const prisma = getPrismaClient();

  try {
    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
    });

    if (!scene) {
      return null;
    }

    return toApiScene(scene);
  } catch (error) {
    logger.error('Error fetching scene', { error, sceneId });
    throw new Error('Failed to fetch scene');
  }
}

/**
 * Get scenes by user ID with pagination
 */
export async function getScenesByUserId(
  userId: string,
  options: { skip?: number; take?: number } = {}
): Promise<{ scenes: Scene[]; total: number }> {
  const prisma = getPrismaClient();
  const { skip = 0, take = 20 } = options;

  try {
    const [scenes, total] = await Promise.all([
      prisma.scene.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.scene.count({
        where: { userId },
      }),
    ]);

    return {
      scenes: scenes.map(toApiScene),
      total,
    };
  } catch (error) {
    logger.error('Error fetching user scenes', { error, userId });
    throw new Error('Failed to fetch scenes');
  }
}

/**
 * Update a scene (only if user owns it)
 */
export async function updateScene(
  sceneId: string,
  userId: string,
  input: UpdateSceneInput
): Promise<Scene | null> {
  const prisma = getPrismaClient();

  try {
    // First verify ownership
    const existing = await prisma.scene.findFirst({
      where: { id: sceneId, userId },
    });

    if (!existing) {
      return null;
    }

    // Build update data
    const updateData: Prisma.SceneUpdateInput = {};
    
    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.tone !== undefined) updateData.tone = input.tone;
    if (input.setting !== undefined) {
      updateData.setting = { ...existing.setting, ...input.setting } as Prisma.InputJsonValue;
    }
    if (input.characters !== undefined) {
      updateData.characters = input.characters.map(c => c as Prisma.InputJsonValue);
    }
    if (input.plot !== undefined) {
      updateData.plot = { ...existing.plot, ...input.plot } as Prisma.InputJsonValue;
    }
    if (input.visualElements !== undefined) {
      updateData.visualElements = { 
        ...existing.visualElements, 
        ...input.visualElements 
      } as Prisma.InputJsonValue;
    }
    if (input.dialogue !== undefined) {
      updateData.dialogue = input.dialogue.map(d => d as Prisma.InputJsonValue);
    }

    const scene = await prisma.scene.update({
      where: { id: sceneId },
      data: updateData,
    });

    logger.info('Scene updated', { sceneId, userId });
    return toApiScene(scene);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        // Record not found
        return null;
      }
    }
    logger.error('Error updating scene', { error, sceneId, userId });
    throw new Error('Failed to update scene');
  }
}

/**
 * Delete a scene (only if user owns it)
 */
export async function deleteScene(sceneId: string, userId: string): Promise<boolean> {
  const prisma = getPrismaClient();

  try {
    // Verify ownership and delete
    const result = await prisma.scene.deleteMany({
      where: { id: sceneId, userId },
    });

    if (result.count === 0) {
      return false;
    }

    logger.info('Scene deleted', { sceneId, userId });
    return true;
  } catch (error) {
    logger.error('Error deleting scene', { error, sceneId, userId });
    throw new Error('Failed to delete scene');
  }
}

/**
 * Check if user owns a scene
 */
export async function isSceneOwner(sceneId: string, userId: string): Promise<boolean> {
  const prisma = getPrismaClient();

  try {
    const scene = await prisma.scene.findFirst({
      where: { id: sceneId, userId },
      select: { id: true },
    });

    return !!scene;
  } catch (error) {
    logger.error('Error checking scene ownership', { error, sceneId, userId });
    return false;
  }
}

/**
 * Search scenes by user
 */
export async function searchScenes(
  userId: string,
  query: string,
  options: { skip?: number; take?: number } = {}
): Promise<{ scenes: Scene[]; total: number }> {
  const prisma = getPrismaClient();
  const { skip = 0, take = 20 } = options;

  try {
    const [scenes, total] = await Promise.all([
      prisma.scene.findMany({
        where: {
          userId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { tone: { contains: query, mode: 'insensitive' } },
          ],
        },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.scene.count({
        where: {
          userId,
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { tone: { contains: query, mode: 'insensitive' } },
          ],
        },
      }),
    ]);

    return {
      scenes: scenes.map(toApiScene),
      total,
    };
  } catch (error) {
    logger.error('Error searching scenes', { error, userId, query });
    throw new Error('Failed to search scenes');
  }
}
