/**
 * Conversation Database Service
 * Handles CRUD operations for character conversations using Prisma
 * Replaces in-memory storage with persistent database storage
 */

import { Prisma } from '@prisma/client';
import { getPrismaClient } from './database';
import { createLogger } from '../utils/logger';
import { ConversationMessage } from './characterChat';

const logger = createLogger('ConversationService');

// Maximum messages per conversation (same as original limit)
const MAX_MESSAGES = 50;

interface MessageData {
  id: string;
  role: 'user' | 'character';
  characterName: string;
  content: string;
  timestamp: string;
  emotion?: string;
}

/**
 * Get or create a conversation for a user and character
 */
export async function getOrCreateConversation(
  sceneId: string,
  userId: string,
  characterName: string
): Promise<{ id: string; messages: ConversationMessage[] }> {
  const prisma = getPrismaClient();

  try {
    let conversation = await prisma.conversation.findUnique({
      where: {
        sceneId_userId_characterName: {
          sceneId,
          userId,
          characterName,
        },
      },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          sceneId,
          userId,
          characterName,
          messages: [],
        },
      });
      logger.debug('Created new conversation', { sceneId, userId, characterName });
    }

    // Convert messages to ConversationMessage format
    const messages: ConversationMessage[] = (conversation.messages as unknown as MessageData[])
      .map(msg => ({
        id: msg.id,
        role: msg.role,
        characterName: msg.characterName,
        content: msg.content,
        timestamp: msg.timestamp,
        emotion: msg.emotion,
      }));

    return {
      id: conversation.id,
      messages,
    };
  } catch (error) {
    logger.error('Error getting/creating conversation', { error, sceneId, userId, characterName });
    throw new Error('Failed to get conversation');
  }
}

/**
 * Get conversation history for a user and character
 */
export async function getConversationHistory(
  sceneId: string,
  userId: string,
  characterName: string
): Promise<ConversationMessage[]> {
  const conversation = await getOrCreateConversation(sceneId, userId, characterName);
  return conversation.messages;
}

/**
 * Add a message to the conversation
 * Automatically maintains the message limit
 */
export async function addMessage(
  sceneId: string,
  userId: string,
  characterName: string,
  role: 'user' | 'character',
  content: string,
  emotion?: string
): Promise<void> {
  const prisma = getPrismaClient();

  try {
    const conversation = await getOrCreateConversation(sceneId, userId, characterName);
    
    // Create new message
    const newMessage: MessageData = {
      id: crypto.randomUUID(),
      role,
      characterName,
      content,
      timestamp: new Date().toISOString(),
      emotion,
    };

    // Get current messages and add new one
    const currentMessages = conversation.messages.map(m => ({
      id: m.id,
      role: m.role,
      characterName: m.characterName,
      content: m.content,
      timestamp: m.timestamp,
      emotion: m.emotion,
    }));

    // Add new message and trim to max
    const updatedMessages = [...currentMessages, newMessage].slice(-MAX_MESSAGES);

    // Update in database
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        messages: updatedMessages as Prisma.InputJsonValue[],
      },
    });

    logger.debug('Added message to conversation', { 
      sceneId, 
      userId, 
      characterName, 
      role,
      messageCount: updatedMessages.length 
    });
  } catch (error) {
    logger.error('Error adding message', { error, sceneId, userId, characterName });
    throw new Error('Failed to add message');
  }
}

/**
 * Clear conversation history
 * If characterName is provided, clears only that character's conversation
 * Otherwise clears all conversations for the scene
 */
export async function clearConversationHistory(
  sceneId: string,
  userId: string,
  characterName?: string
): Promise<void> {
  const prisma = getPrismaClient();

  try {
    if (characterName) {
      // Clear specific character conversation
      await prisma.conversation.deleteMany({
        where: {
          sceneId,
          userId,
          characterName,
        },
      });
      logger.info('Cleared conversation for character', { sceneId, userId, characterName });
    } else {
      // Clear all conversations for the scene
      await prisma.conversation.deleteMany({
        where: {
          sceneId,
          userId,
        },
      });
      logger.info('Cleared all conversations for scene', { sceneId, userId });
    }
  } catch (error) {
    logger.error('Error clearing conversation history', { error, sceneId, userId, characterName });
    throw new Error('Failed to clear conversation history');
  }
}

/**
 * Get all conversations for a user (optionally filtered by scene)
 */
export async function getUserConversations(
  userId: string,
  sceneId?: string
): Promise<Array<{
  id: string;
  sceneId: string;
  characterName: string;
  messageCount: number;
  lastMessageAt: string | null;
  createdAt: string;
}>> {
  const prisma = getPrismaClient();

  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        userId,
        ...(sceneId ? { sceneId } : {}),
      },
      orderBy: { updatedAt: 'desc' },
    });

    return conversations.map(conv => {
      const messages = conv.messages as unknown as MessageData[];
      const lastMessage = messages[messages.length - 1];

      return {
        id: conv.id,
        sceneId: conv.sceneId,
        characterName: conv.characterName,
        messageCount: messages.length,
        lastMessageAt: lastMessage?.timestamp || null,
        createdAt: conv.createdAt.toISOString(),
      };
    });
  } catch (error) {
    logger.error('Error fetching user conversations', { error, userId, sceneId });
    throw new Error('Failed to fetch conversations');
  }
}

/**
 * Delete all conversations for a scene (used when scene is deleted)
 */
export async function deleteSceneConversations(sceneId: string): Promise<void> {
  const prisma = getPrismaClient();

  try {
    await prisma.conversation.deleteMany({
      where: { sceneId },
    });
    logger.info('Deleted all conversations for scene', { sceneId });
  } catch (error) {
    logger.error('Error deleting scene conversations', { error, sceneId });
    throw new Error('Failed to delete scene conversations');
  }
}

/**
 * Get conversation stats for a user
 */
export async function getConversationStats(userId: string): Promise<{
  totalConversations: number;
  totalMessages: number;
  conversationsByScene: Record<string, number>;
}> {
  const prisma = getPrismaClient();

  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId },
    });

    const totalMessages = conversations.reduce((sum, conv) => {
      const messages = conv.messages as unknown as MessageData[];
      return sum + messages.length;
    }, 0);

    const conversationsByScene: Record<string, number> = {};
    conversations.forEach(conv => {
      conversationsByScene[conv.sceneId] = (conversationsByScene[conv.sceneId] || 0) + 1;
    });

    return {
      totalConversations: conversations.length,
      totalMessages,
      conversationsByScene,
    };
  } catch (error) {
    logger.error('Error fetching conversation stats', { error, userId });
    throw new Error('Failed to fetch conversation stats');
  }
}
