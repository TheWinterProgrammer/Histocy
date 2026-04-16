/**
 * Scene Generator Service
 * Uses Claude API to generate detailed historical scenes from documents
 */

import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';

/**
 * Input for scene generation
 */
export interface SceneGenerationInput {
  text: string;
  title: string;
  tone?: 'dramatic' | 'documentary' | 'narrative' | 'poetic';
}

/**
 * Generated scene output
 */
export interface Scene {
  id: string;
  title: string;
  description: string;
  setting: {
    location: string;
    timeOfDay: string;
    weather: string;
    atmosphere: string;
  };
  characters: Character[];
  plot: {
    setup: string;
    conflict: string;
    resolution: string;
  };
  visualElements: {
    lighting: string;
    colors: string[];
    particleEffects: string[];
  };
  dialogue: DialogueLine[];
  generatedAt: string;
  tone: string;
}

/**
 * Character in a scene
 */
export interface Character {
  id: string;
  name: string;
  role: string;
  appearance: string;
  personality: string;
  emotion: string;
  motivations: string[];
}

/**
 * Dialogue in a scene
 */
export interface DialogueLine {
  characterId: string;
  characterName: string;
  text: string;
  emotion: string;
  timestamp?: number;
}

/**
 * SceneGenerator class
 * Handles generation of historical scenes using Claude API
 */
export class SceneGenerator {
  private client: Anthropic;
  private model: string = 'claude-3-5-sonnet-20241022';

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    }
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Generate a historical scene from document text
   */
  async generateScene(input: SceneGenerationInput): Promise<Scene> {
    const sceneId = uuidv4();
    
    console.log(`[SceneGenerator] Starting scene generation: ${sceneId}`);
    
    const prompt = this.buildPrompt(input);
    
    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      const parsedScene = this.parseSceneResponse(responseText, sceneId, input);
      
      console.log(`[SceneGenerator] Scene generated successfully: ${sceneId}`);
      
      return parsedScene;
    } catch (error) {
      console.error('[SceneGenerator] Error generating scene:', error);
      throw new Error(`Failed to generate scene: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate character descriptions for a scene
   */
  async generateCharacters(sceneContext: string, numCharacters: number = 3): Promise<Character[]> {
    const prompt = `Based on this historical context: "${sceneContext}"
    
Generate ${numCharacters} historically accurate characters that would be present in this scene.
For each character, provide:
- Name (historically appropriate)
- Role/title
- Physical appearance
- Personality traits
- Current emotion
- Motivations (2-3 goals)

Format as JSON array.`;

    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 1500,
        messages: [{ role: 'user', content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      return this.parseCharacters(responseText);
    } catch (error) {
      console.error('[SceneGenerator] Error generating characters:', error);
      return this.generateDefaultCharacters(numCharacters);
    }
  }

  /**
   * Generate dialogue for characters in a scene
   */
  async generateDialogue(
    characters: Character[],
    sceneContext: string,
    topic: string
  ): Promise<DialogueLine[]> {
    const charNames = characters.map(c => c.name).join(', ');
    
    const prompt = `In a scene with these characters: ${charNames}
    
Context: ${sceneContext}
Topic to discuss: ${topic}

Generate 4-6 lines of natural, period-appropriate dialogue between these characters.
For each line, include:
- Character name (one of: ${charNames})
- The dialogue text
- The emotion/tone of the speaker

Make it conversational and authentic to the historical period.`;

    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 1000,
        messages: [{ role: 'user', content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      return this.parseDialogue(responseText, characters);
    } catch (error) {
      console.error('[SceneGenerator] Error generating dialogue:', error);
      return this.generateDefaultDialogue(characters);
    }
  }

  /**
   * Generate visual descriptions for a scene
   */
  async generateVisuals(sceneContext: string): Promise<{
    lighting: string;
    colors: string[];
    particleEffects: string[];
  }> {
    const prompt = `For this historical scene: "${sceneContext}"
    
Describe the visual aesthetics:
1. Lighting - describe the light quality and source
2. Color palette - list 4-6 dominant colors
3. Particle effects - list 3-4 atmospheric effects that would enhance the scene

Format as JSON with keys: lighting, colors (array), particleEffects (array)`;

    try {
      const message = await this.client.messages.create({
        model: this.model,
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }]
      });

      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      return this.parseVisuals(responseText);
    } catch (error) {
      console.error('[SceneGenerator] Error generating visuals:', error);
      return this.generateDefaultVisuals();
    }
  }

  /**
   * Build the main prompt for scene generation
   */
  private buildPrompt(input: SceneGenerationInput): string {
    const tone = input.tone || 'dramatic';
    
    return `You are a historical scene writer. Analyze this historical document and generate a vivid, immersive scene.

DOCUMENT:
"${input.text}"

TITLE: ${input.title}
TONE: ${tone}

Generate a complete historical scene with:
1. Setting - location, time of day, weather, atmosphere
2. Characters - 2-4 main characters with names, roles, appearances, personalities, emotions, motivations
3. Plot structure - setup, conflict, resolution
4. Visual elements - lighting description, color palette (4-6 colors), particle effects (3-4 effects)
5. Dialogue - 4-6 lines of authentic period-appropriate conversation

Format your response as a detailed scene breakdown. Be specific and immersive.
Include actual character names and dialogue.
Make it feel authentic to the historical period and context.`;
  }

  /**
   * Parse Claude's response into a Scene object
   */
  private parseSceneResponse(
    response: string,
    sceneId: string,
    input: SceneGenerationInput
  ): Scene {
    try {
      // Try to extract JSON if present
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonData = jsonMatch ? JSON.parse(jsonMatch[0]) : null;

      // Build scene from response
      const scene: Scene = {
        id: sceneId,
        title: input.title,
        description: response.substring(0, 500),
        setting: {
          location: jsonData?.setting?.location || 'Historical location',
          timeOfDay: jsonData?.setting?.timeOfDay || 'During the day',
          weather: jsonData?.setting?.weather || 'Clear',
          atmosphere: jsonData?.setting?.atmosphere || 'Tense'
        },
        characters: this.extractCharactersFromResponse(response),
        plot: {
          setup: jsonData?.plot?.setup || 'The scene opens with historical context',
          conflict: jsonData?.plot?.conflict || 'Tension develops between parties',
          resolution: jsonData?.plot?.resolution || 'The situation unfolds'
        },
        visualElements: {
          lighting: jsonData?.visualElements?.lighting || 'Warm, natural light',
          colors: jsonData?.visualElements?.colors || ['#8B7355', '#D4A574', '#2C3E50'],
          particleEffects: jsonData?.visualElements?.particleEffects || ['dust_motes', 'light_rays']
        },
        dialogue: this.extractDialogueFromResponse(response),
        generatedAt: new Date().toISOString(),
        tone: input.tone || 'dramatic'
      };

      return scene;
    } catch (error) {
      console.error('[SceneGenerator] Error parsing response:', error);
      // Return a basic scene structure if parsing fails
      return this.generateFallbackScene(sceneId, input);
    }
  }

  /**
   * Extract characters from response text
   */
  private extractCharactersFromResponse(response: string): Character[] {
    const characters: Character[] = [];
    
    // Simple pattern matching for character definitions
    const charPattern = /(?:Character|name):\s*([A-Za-z\s]+)/gi;
    const matches = response.matchAll(charPattern);
    
    for (const match of matches) {
      if (characters.length < 4) { // Limit to 4 characters
        characters.push({
          id: uuidv4(),
          name: match[1].trim(),
          role: 'Historical figure',
          appearance: 'Period-appropriate clothing',
          personality: 'Historically contextual',
          emotion: 'Engaged',
          motivations: ['Survive', 'Understand the situation']
        });
      }
    }

    // Fallback if no characters found
    if (characters.length === 0) {
      return this.generateDefaultCharacters(2);
    }

    return characters;
  }

  /**
   * Extract dialogue from response text
   */
  private extractDialogueFromResponse(response: string): DialogueLine[] {
    const dialogue: DialogueLine[] = [];
    
    // Look for quoted dialogue
    const dialoguePattern = /[""]([^""]*)[""]/g;
    const matches = response.matchAll(dialoguePattern);
    
    let charIndex = 0;
    for (const match of matches) {
      if (dialogue.length < 6) {
        dialogue.push({
          characterId: uuidv4(),
          characterName: `Character ${charIndex % 3 + 1}`,
          text: match[1].trim(),
          emotion: 'Speaking',
          timestamp: dialogue.length * 5
        });
        charIndex++;
      }
    }

    return dialogue.length > 0 ? dialogue : this.generateDefaultDialogue([]);
  }

  /**
   * Parse characters from JSON response
   */
  private parseCharacters(response: string): Character[] {
    try {
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (!jsonMatch) return this.generateDefaultCharacters(3);
      
      const chars = JSON.parse(jsonMatch[0]) as any[];
      return chars.map(c => ({
        id: uuidv4(),
        name: c.name || 'Unknown',
        role: c.role || 'Character',
        appearance: c.appearance || 'Indistinct',
        personality: c.personality || 'Reserved',
        emotion: c.emotion || 'Neutral',
        motivations: c.motivations || []
      }));
    } catch {
      return this.generateDefaultCharacters(3);
    }
  }

  /**
   * Parse dialogue from response
   */
  private parseDialogue(response: string, characters: Character[]): DialogueLine[] {
    const dialogue: DialogueLine[] = [];
    const dialoguePattern = /([A-Za-z\s]+):\s*[""]([^""]*)[""]/g;
    const matches = response.matchAll(dialoguePattern);

    for (const match of matches) {
      const charName = match[1].trim();
      const char = characters.find(c => c.name.toLowerCase().includes(charName.toLowerCase()));
      
      dialogue.push({
        characterId: char?.id || uuidv4(),
        characterName: char?.name || charName,
        text: match[2].trim(),
        emotion: 'Speaking',
        timestamp: dialogue.length * 5
      });
    }

    return dialogue;
  }

  /**
   * Parse visual elements from response
   */
  private parseVisuals(response: string): {
    lighting: string;
    colors: string[];
    particleEffects: string[];
  } {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return this.generateDefaultVisuals();
      
      const visuals = JSON.parse(jsonMatch[0]);
      return {
        lighting: visuals.lighting || 'Warm, ambient light',
        colors: Array.isArray(visuals.colors) ? visuals.colors : ['#8B7355', '#D4A574'],
        particleEffects: Array.isArray(visuals.particleEffects) ? visuals.particleEffects : ['dust_motes']
      };
    } catch {
      return this.generateDefaultVisuals();
    }
  }

  /**
   * Generate default characters as fallback
   */
  private generateDefaultCharacters(count: number): Character[] {
    const baseNames = ['Elizabeth', 'Thomas', 'Margaret', 'William', 'Catherine'];
    const roles = ['Noble', 'Servant', 'Merchant', 'Scholar', 'Guard'];
    
    return Array.from({ length: count }, (_, i) => ({
      id: uuidv4(),
      name: baseNames[i % baseNames.length],
      role: roles[i % roles.length],
      appearance: 'Period-appropriate attire',
      personality: 'Thoughtful and deliberate',
      emotion: 'Engaged',
      motivations: ['Understand the truth', 'Survive with honor']
    }));
  }

  /**
   * Generate default dialogue as fallback
   */
  private generateDefaultDialogue(characters: Character[]): DialogueLine[] {
    const defaultLines = [
      "What brings you to this place?",
      "The times are uncertain, my friend.",
      "We must act with caution.",
      "History will judge our choices.",
      "There is much to discuss."
    ];

    return defaultLines.map((text, i) => ({
      characterId: characters[i % characters.length]?.id || uuidv4(),
      characterName: characters[i % characters.length]?.name || `Character ${i + 1}`,
      text,
      emotion: 'Contemplative',
      timestamp: i * 5
    }));
  }

  /**
   * Generate default visual elements as fallback
   */
  private generateDefaultVisuals(): {
    lighting: string;
    colors: string[];
    particleEffects: string[];
  } {
    return {
      lighting: 'Soft, diffused daylight',
      colors: ['#8B7355', '#D4A574', '#2C3E50', '#ECF0F1'],
      particleEffects: ['dust_motes', 'light_rays', 'fog']
    };
  }

  /**
   * Generate a fallback scene if parsing fails
   */
  private generateFallbackScene(sceneId: string, input: SceneGenerationInput): Scene {
    return {
      id: sceneId,
      title: input.title,
      description: input.text.substring(0, 500),
      setting: {
        location: 'A historical location',
        timeOfDay: 'During daylight',
        weather: 'Clear and calm',
        atmosphere: 'Contemplative'
      },
      characters: this.generateDefaultCharacters(2),
      plot: {
        setup: 'The scene begins with historical context',
        conflict: 'Events unfold as they did in history',
        resolution: 'The moment concludes with significance'
      },
      visualElements: this.generateDefaultVisuals(),
      dialogue: this.generateDefaultDialogue([]),
      generatedAt: new Date().toISOString(),
      tone: input.tone || 'dramatic'
    };
  }
}
