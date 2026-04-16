/**
 * Character Chat Service
 * Enables conversations with historical characters using Claude API
 */

import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';

/**
 * A single message in conversation history
 */
export interface ConversationMessage {
  id: string;
  role: 'user' | 'character';
  characterName: string;
  content: string;
  timestamp: string;
  emotion?: string;
}

/**
 * Chat input from user
 */
export interface ChatInput {
  sceneId: string;
  characterName: string;
  userMessage: string;
  conversationHistory?: ConversationMessage[];
}

/**
 * Chat response
 */
export interface ChatResponse {
  id: string;
  message: string;
  metadata: {
    emotion: string;
    tone: string;
    timestamp: string;
    characterName: string;
  };
}

/**
 * Stream callback interface
 */
export interface StreamCallbacks {
  onChunk: (chunk: string) => void;
  onComplete: (metadata: any) => void;
  onError: (error: string) => void;
}

/**
 * CharacterChat class
 * Manages conversations with historical characters
 */
export class CharacterChat {
  private client: Anthropic;
  private model: string = 'claude-3-5-sonnet-20241022';
  private conversationMemory: Map<string, ConversationMessage[]> = new Map();

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    }
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Have a conversation with a character
   */
  async chat(input: ChatInput): Promise<ChatResponse> {
    const responseId = uuidv4();
    
    console.log(
      `[CharacterChat] New message from user to ${input.characterName} in scene ${input.sceneId}`
    );

    try {
      // Build conversation context
      const messages = this.buildMessages(input);

      // Get response from Claude
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 500,
        system: this.buildSystemPrompt(input.characterName, input.sceneId),
        messages
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';

      // Store in memory
      this.storeMessage(
        input.sceneId,
        input.characterName,
        'user',
        input.userMessage
      );
      this.storeMessage(
        input.sceneId,
        input.characterName,
        'character',
        responseText
      );

      // Parse emotion/metadata from response
      const metadata = this.parseMetadata(responseText, input.characterName);

      const response: ChatResponse = {
        id: responseId,
        message: responseText,
        metadata: {
          emotion: metadata.emotion,
          tone: metadata.tone,
          timestamp: new Date().toISOString(),
          characterName: input.characterName
        }
      };

      console.log(`[CharacterChat] Response generated for ${input.characterName}`);

      return response;
    } catch (error) {
      console.error('[CharacterChat] Error in chat:', error);
      throw new Error(
        `Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Stream a character's response
   */
  async chatStream(
    input: ChatInput,
    callbacks: StreamCallbacks
  ): Promise<void> {
    console.log(
      `[CharacterChat:Stream] Streaming response from ${input.characterName}`
    );

    try {
      const messages = this.buildMessages(input);
      let fullResponse = '';

      // Use streaming with Claude API
      const stream = await this.client.messages.create({
        model: this.model,
        max_tokens: 500,
        system: this.buildSystemPrompt(input.characterName, input.sceneId),
        messages,
        stream: true
      });

      // Process stream
      for await (const event of stream) {
        if (
          event.type === 'content_block_delta' &&
          event.delta.type === 'text_delta'
        ) {
          const chunk = event.delta.text;
          fullResponse += chunk;
          callbacks.onChunk(chunk);
        }
      }

      // Store messages
      this.storeMessage(
        input.sceneId,
        input.characterName,
        'user',
        input.userMessage
      );
      this.storeMessage(
        input.sceneId,
        input.characterName,
        'character',
        fullResponse
      );

      // Parse metadata and complete
      const metadata = this.parseMetadata(fullResponse, input.characterName);
      callbacks.onComplete(metadata);

      console.log(`[CharacterChat:Stream] Stream completed for ${input.characterName}`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error('[CharacterChat:Stream] Error:', errorMsg);
      callbacks.onError(errorMsg);
    }
  }

  /**
   * Get conversation history for a character in a scene
   */
  getHistory(sceneId: string, characterName: string): ConversationMessage[] {
    const key = this.getMemoryKey(sceneId, characterName);
    return this.conversationMemory.get(key) || [];
  }

  /**
   * Clear conversation history
   */
  clearHistory(sceneId: string, characterName?: string): void {
    if (characterName) {
      const key = this.getMemoryKey(sceneId, characterName);
      this.conversationMemory.delete(key);
      console.log(`[CharacterChat] Cleared history for ${characterName}`);
    } else {
      // Clear all conversations for this scene
      const keysToDelete: string[] = [];
      this.conversationMemory.forEach((_, key) => {
        if (key.startsWith(sceneId)) {
          keysToDelete.push(key);
        }
      });
      keysToDelete.forEach(key => this.conversationMemory.delete(key));
      console.log(`[CharacterChat] Cleared all history for scene ${sceneId}`);
    }
  }

  /**
   * Build system prompt for character
   */
  private buildSystemPrompt(characterName: string, sceneId: string): string {
    return `You are roleplaying as ${characterName}, a historical character. 

Your responses should:
1. Be authentic to the historical period and context
2. Reflect the character's perspective, values, and knowledge
3. Use appropriate language and speech patterns for the era
4. Stay in character while being conversational
5. Be informative and engaging
6. Show emotion and personality appropriate to the character

Respond naturally to the user's messages. Keep responses concise but meaningful.
When describing emotions or actions, use natural language that fits the character.`;
  }

  /**
   * Build messages array for API call
   */
  private buildMessages(input: ChatInput): Anthropic.MessageParam[] {
    const messages: Anthropic.MessageParam[] = [];

    // Add conversation history
    if (input.conversationHistory && input.conversationHistory.length > 0) {
      for (const msg of input.conversationHistory.slice(-10)) { // Last 10 messages for context
        messages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content
        });
      }
    }

    // Add current user message
    messages.push({
      role: 'user',
      content: input.userMessage
    });

    return messages;
  }

  /**
   * Store message in memory
   */
  private storeMessage(
    sceneId: string,
    characterName: string,
    role: 'user' | 'character',
    content: string
  ): void {
    const key = this.getMemoryKey(sceneId, characterName);
    
    if (!this.conversationMemory.has(key)) {
      this.conversationMemory.set(key, []);
    }

    const history = this.conversationMemory.get(key)!;
    history.push({
      id: uuidv4(),
      role,
      characterName,
      content,
      timestamp: new Date().toISOString()
    });

    // Keep conversation memory manageable (last 50 messages)
    if (history.length > 50) {
      this.conversationMemory.set(key, history.slice(-50));
    }
  }

  /**
   * Parse emotion and tone from response
   */
  private parseMetadata(
    response: string,
    characterName: string
  ): { emotion: string; tone: string } {
    // Simple heuristic-based emotion detection
    const emotionMap: { [key: string]: string } = {
      'sad|mourn|weep|grief|sorrow': 'sorrowful',
      'angry|rage|furious|outrage': 'angry',
      'happy|joyful|delight|glad': 'joyful',
      'fear|afraid|terrified|dread': 'fearful',
      'confused|uncertain|doubt': 'uncertain',
      'determined|resolute|steadfast': 'determined',
      'curious|wonder|intrigued': 'curious',
      'humble|modest|respectful': 'respectful'
    };

    let detectedEmotion = 'contemplative'; // default

    for (const [pattern, emotion] of Object.entries(emotionMap)) {
      const regex = new RegExp(pattern, 'i');
      if (regex.test(response)) {
        detectedEmotion = emotion;
        break;
      }
    }

    // Detect tone
    const tone = response.length > 200 ? 'thoughtful' : 'brief';

    return {
      emotion: detectedEmotion,
      tone
    };
  }

  /**
   * Get memory key for a character conversation
   */
  private getMemoryKey(sceneId: string, characterName: string): string {
    return `${sceneId}:${characterName}`;
  }
}
