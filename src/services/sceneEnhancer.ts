/**
 * Scene Enhancer Service
 * Enhances and refines generated scenes with additional details
 * v0.1.0+
 */

import { Anthropic } from '@anthropic-ai/sdk';
import { createLogger } from '../utils/logger';
import { Scene, Character } from './sceneGenerator';
import { getPromptTemplate } from './promptTemplates';

const logger = createLogger('SceneEnhancer');

/**
 * Enhancement options
 */
export interface EnhancementOptions {
  addDialogue?: boolean;
  addHistoricalNotes?: boolean;
  expandCharacterBackstories?: boolean;
  addSoundDesign?: boolean;
  addLocationDetails?: boolean;
}

/**
 * Enhanced scene output
 */
export interface EnhancedScene extends Scene {
  enhancedAt: string;
  historicalNotes?: string[];
  soundDesign?: SoundDesign;
  locationDetails?: LocationDetails;
}

/**
 * Sound design configuration
 */
export interface SoundDesign {
  ambience: string;
  effects: SoundEffect[];
  music?: string;
}

/**
 * Individual sound effect
 */
export interface SoundEffect {
  name: string;
  description: string;
  trigger: string;
  volume: number; // 0-1
}

/**
 * Location details
 */
export interface LocationDetails {
  name: string;
  period: string;
  geography: string;
  climate: string;
  architecture: string;
  population: string;
  landmarks: string[];
}

/**
 * Scene Enhancer Service
 */
export class SceneEnhancer {
  private anthropic: Anthropic;

  constructor() {
    this.anthropic = new Anthropic();
  }

  /**
   * Enhance a generated scene with additional details
   */
  async enhanceScene(
    scene: Scene,
    options: EnhancementOptions = {}
  ): Promise<EnhancedScene> {
    const {
      addDialogue = true,
      addHistoricalNotes = true,
      expandCharacterBackstories = false,
      addSoundDesign = true,
      addLocationDetails = true
    } = options;

    logger.info('Enhancing scene', {
      sceneId: scene.id,
      options
    });

    const enhancedScene: EnhancedScene = {
      ...scene,
      enhancedAt: new Date().toISOString()
    };

    // Add historical notes
    if (addHistoricalNotes) {
      try {
        enhancedScene.historicalNotes = await this.generateHistoricalNotes(scene);
      } catch (error) {
        logger.warn('Failed to generate historical notes', { error });
      }
    }

    // Add sound design
    if (addSoundDesign) {
      try {
        enhancedScene.soundDesign = await this.generateSoundDesign(scene);
      } catch (error) {
        logger.warn('Failed to generate sound design', { error });
      }
    }

    // Add location details
    if (addLocationDetails) {
      try {
        enhancedScene.locationDetails = await this.generateLocationDetails(scene);
      } catch (error) {
        logger.warn('Failed to generate location details', { error });
      }
    }

    // Expand character backstories
    if (expandCharacterBackstories) {
      try {
        enhancedScene.characters = await this.expandCharacterBackstories(
          scene.characters
        );
      } catch (error) {
        logger.warn('Failed to expand character backstories', { error });
      }
    }

    logger.info('Scene enhancement completed', {
      sceneId: scene.id,
      hasHistoricalNotes: !!enhancedScene.historicalNotes,
      hasSoundDesign: !!enhancedScene.soundDesign,
      hasLocationDetails: !!enhancedScene.locationDetails
    });

    return enhancedScene;
  }

  /**
   * Generate historical notes for a scene
   */
  private async generateHistoricalNotes(scene: Scene): Promise<string[]> {
    const prompt = `Generate 3-5 historically accurate notes about this scene:

Title: ${scene.title}
Setting: ${scene.setting.location}
Period: ${scene.setting.period}
Description: ${scene.description}

Provide notes about:
1. Historical accuracy of the setting
2. Relevant historical events of the time
3. Social/political context
4. Notable figures who lived during this period

Format as JSON array of strings.`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    try {
      const text =
        message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      logger.warn('Failed to parse historical notes', { error });
    }

    return [];
  }

  /**
   * Generate sound design for a scene
   */
  private async generateSoundDesign(scene: Scene): Promise<SoundDesign> {
    const prompt = `Generate sound design for this historical scene:

Title: ${scene.title}
Location: ${scene.setting.location}
Atmosphere: ${scene.setting.atmosphere}
Time of Day: ${scene.setting.timeOfDay || 'unspecified'}

Provide:
1. Ambient sound (background)
2. 3-4 specific sound effects with triggers
3. Suggested period-appropriate music style

Format as JSON with structure:
{
  "ambience": "description of background sounds",
  "effects": [
    {
      "name": "sound name",
      "description": "what it sounds like",
      "trigger": "when it happens",
      "volume": 0.7
    }
  ],
  "music": "music style/description"
}`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 600,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    try {
      const text =
        message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      logger.warn('Failed to parse sound design', { error });
    }

    return {
      ambience: 'Period-appropriate ambient sounds',
      effects: []
    };
  }

  /**
   * Generate detailed location information
   */
  private async generateLocationDetails(scene: Scene): Promise<LocationDetails> {
    const prompt = `Generate detailed location information for this historical scene:

Location: ${scene.setting.location}
Period: ${scene.setting.period}
Atmosphere: ${scene.setting.atmosphere}

Provide accurate historical and geographical details as JSON:
{
  "name": "exact location name",
  "period": "time period",
  "geography": "geographical features",
  "climate": "climate description",
  "architecture": "architectural style",
  "population": "population info",
  "landmarks": ["landmark1", "landmark2", "landmark3"]
}`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 600,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    try {
      const text =
        message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      logger.warn('Failed to parse location details', { error });
    }

    return {
      name: scene.setting.location,
      period: scene.setting.period,
      geography: 'Unknown',
      climate: 'Unknown',
      architecture: 'Unknown',
      population: 'Unknown',
      landmarks: []
    };
  }

  /**
   * Expand character backstories with more detail
   */
  private async expandCharacterBackstories(
    characters: Character[]
  ): Promise<Character[]> {
    const expandedCharacters = await Promise.all(
      characters.map(character => this.expandCharacterBackstory(character))
    );
    return expandedCharacters;
  }

  /**
   * Expand a single character's backstory
   */
  private async expandCharacterBackstory(
    character: Character
  ): Promise<Character> {
    const prompt = `Expand and deepen the backstory for this historical character:

Name: ${character.name}
Role: ${character.role}
Appearance: ${character.appearance}
Current Backstory: ${character.backstory}
Motivations: ${character.motivations.join(', ')}

Create a more detailed, engaging backstory (2-3 sentences) that:
1. Adds emotional depth
2. Explains their motivations
3. Hints at hidden conflicts
4. Connects to the historical period

Return only the expanded backstory text, no JSON.`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    const expandedBackstory =
      message.content[0].type === 'text' ? message.content[0].text : character.backstory;

    return {
      ...character,
      backstory: expandedBackstory.trim()
    };
  }

  /**
   * Generate dialogue suggestions for characters
   */
  async generateDialogueSuggestions(
    scene: Scene,
    characterA: Character,
    characterB: Character
  ): Promise<string[]> {
    const prompt = `Generate 3-4 historically appropriate dialogue exchanges between these two characters:

Scene: ${scene.title}
Location: ${scene.setting.location}
Period: ${scene.setting.period}

Character A: ${characterA.name} (${characterA.role})
Character B: ${characterB.name} (${characterB.role})

Create short, natural exchanges that:
1. Are appropriate to the historical period
2. Reflect each character's personality
3. Move the narrative forward
4. Feel authentic to their roles

Format as JSON array of objects:
[
  {
    "speaker": "character name",
    "line": "dialogue"
  }
]`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 500,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    try {
      const text =
        message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const dialogues = JSON.parse(jsonMatch[0]);
        return dialogues.map(
          (d: { speaker: string; line: string }) =>
            `${d.speaker}: ${d.line}`
        );
      }
    } catch (error) {
      logger.warn('Failed to parse dialogue suggestions', { error });
    }

    return [];
  }

  /**
   * Generate scene title alternatives
   */
  async generateTitleAlternatives(scene: Scene): Promise<string[]> {
    const prompt = `Generate 3-4 alternative titles for this historical scene:

Current Title: ${scene.title}
Location: ${scene.setting.location}
Period: ${scene.setting.period}
Description: ${scene.description.substring(0, 200)}

Create titles that are:
1. Evocative and dramatic
2. Historically appropriate
3. Intriguing to potential readers

Return as JSON array of strings: ["title1", "title2", "title3"]`;

    const message = await this.anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    });

    try {
      const text =
        message.content[0].type === 'text' ? message.content[0].text : '';
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (error) {
      logger.warn('Failed to parse title alternatives', { error });
    }

    return [];
  }
}

export const createSceneEnhancer = () => new SceneEnhancer();
