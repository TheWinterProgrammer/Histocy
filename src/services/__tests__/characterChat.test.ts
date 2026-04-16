/**
 * Character Chat Service Tests
 */

import { CharacterChat, ChatInput, ConversationMessage } from '../characterChat';

// Mock Anthropic SDK
jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn().mockResolvedValue({
        content: [
          {
            type: 'text',
            text: 'This is a response from the historical character.'
          }
        ]
      })
    }
  }));
});

describe('CharacterChat', () => {
  let characterChat: CharacterChat;

  beforeEach(() => {
    characterChat = new CharacterChat();
  });

  describe('chat', () => {
    it('should handle a basic chat message', async () => {
      const input: ChatInput = {
        sceneId: 'scene-1',
        characterName: 'Julius Caesar',
        userMessage: 'What are your thoughts on the Senate?'
      };

      const response = await characterChat.chat(input);

      expect(response.id).toBeDefined();
      expect(response.message).toBeTruthy();
      expect(response.metadata).toBeDefined();
      expect(response.metadata.characterName).toBe('Julius Caesar');
      expect(response.metadata.timestamp).toBeDefined();
    });

    it('should include emotion metadata', async () => {
      const input: ChatInput = {
        sceneId: 'scene-1',
        characterName: 'Cleopatra',
        userMessage: 'Tell me about your kingdom'
      };

      const response = await characterChat.chat(input);

      expect(response.metadata.emotion).toBeDefined();
      expect(response.metadata.tone).toBeDefined();
    });

    it('should handle conversation history', async () => {
      const history: ConversationMessage[] = [
        {
          id: '1',
          role: 'user',
          characterName: 'Character',
          content: 'Hello',
          timestamp: new Date().toISOString()
        },
        {
          id: '2',
          role: 'character',
          characterName: 'Character',
          content: 'Greetings!',
          timestamp: new Date().toISOString()
        }
      ];

      const input: ChatInput = {
        sceneId: 'scene-1',
        characterName: 'Character',
        userMessage: 'How are you?',
        conversationHistory: history
      };

      const response = await characterChat.chat(input);

      expect(response.message).toBeTruthy();
    });

    it('should store messages in memory', async () => {
      const input: ChatInput = {
        sceneId: 'scene-1',
        characterName: 'Test Character',
        userMessage: 'Test message'
      };

      await characterChat.chat(input);

      const history = characterChat.getHistory('scene-1', 'Test Character');
      expect(history.length).toBeGreaterThan(0);
    });

    it('should handle API errors', async () => {
      const Anthropic = require('@anthropic-ai/sdk');
      Anthropic.mockImplementationOnce(() => ({
        messages: {
          create: jest.fn().mockRejectedValueOnce(new Error('API Error'))
        }
      }));

      const failingChat = new CharacterChat();

      const input: ChatInput = {
        sceneId: 'scene-1',
        characterName: 'Character',
        userMessage: 'Test'
      };

      await expect(failingChat.chat(input)).rejects.toThrow('Chat failed');
    });
  });

  describe('getHistory', () => {
    it('should retrieve conversation history', async () => {
      const input: ChatInput = {
        sceneId: 'scene-2',
        characterName: 'Aristotle',
        userMessage: 'What is wisdom?'
      };

      await characterChat.chat(input);
      await characterChat.chat({
        ...input,
        userMessage: 'How do we achieve it?'
      });

      const history = characterChat.getHistory('scene-2', 'Aristotle');
      expect(history.length).toBeGreaterThanOrEqual(4); // 2 user + 2 character responses
    });

    it('should return empty array for non-existent history', () => {
      const history = characterChat.getHistory('non-existent', 'non-existent');
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(0);
    });
  });

  describe('clearHistory', () => {
    it('should clear history for specific character', async () => {
      const input: ChatInput = {
        sceneId: 'scene-3',
        characterName: 'Socrates',
        userMessage: 'Know thyself'
      };

      await characterChat.chat(input);
      let history = characterChat.getHistory('scene-3', 'Socrates');
      expect(history.length).toBeGreaterThan(0);

      characterChat.clearHistory('scene-3', 'Socrates');
      history = characterChat.getHistory('scene-3', 'Socrates');
      expect(history.length).toBe(0);
    });

    it('should clear all history for a scene', async () => {
      const input1: ChatInput = {
        sceneId: 'scene-4',
        characterName: 'Plato',
        userMessage: 'What is justice?'
      };

      const input2: ChatInput = {
        sceneId: 'scene-4',
        characterName: 'Aristotle',
        userMessage: 'What is virtue?'
      };

      await characterChat.chat(input1);
      await characterChat.chat(input2);

      let history1 = characterChat.getHistory('scene-4', 'Plato');
      let history2 = characterChat.getHistory('scene-4', 'Aristotle');
      expect(history1.length).toBeGreaterThan(0);
      expect(history2.length).toBeGreaterThan(0);

      characterChat.clearHistory('scene-4');
      history1 = characterChat.getHistory('scene-4', 'Plato');
      history2 = characterChat.getHistory('scene-4', 'Aristotle');
      expect(history1.length).toBe(0);
      expect(history2.length).toBe(0);
    });
  });

  describe('emotion detection', () => {
    it('should detect emotional content in responses', async () => {
      const Anthropic = require('@anthropic-ai/sdk');
      Anthropic.mockImplementationOnce(() => ({
        messages: {
          create: jest.fn().mockResolvedValueOnce({
            content: [
              {
                type: 'text',
                text: 'I am deeply sad about this loss.'
              }
            ]
          })
        }
      }));

      const emotionalChat = new CharacterChat();
      const response = await emotionalChat.chat({
        sceneId: 'scene-1',
        characterName: 'Mourner',
        userMessage: 'How do you feel?'
      });

      expect(response.metadata.emotion).toMatch(/sad|sorrowful|mourn/i);
    });
  });
});
