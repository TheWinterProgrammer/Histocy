/**
 * Scene Generator Service Tests
 */

import { SceneGenerator, Scene, Character } from '../sceneGenerator';

// Mock Anthropic SDK
jest.mock('@anthropic-ai/sdk', () => {
  return jest.fn().mockImplementation(() => ({
    messages: {
      create: jest.fn().mockResolvedValue({
        content: [
          {
            type: 'text',
            text: `
{
  "setting": {
    "location": "Ancient Rome",
    "timeOfDay": "Afternoon",
    "weather": "Clear",
    "atmosphere": "Grand"
  },
  "characters": [
    {
      "name": "Marcus",
      "role": "Senator",
      "appearance": "Toga and laurel wreath",
      "personality": "Wise and cautious",
      "emotion": "Determined",
      "motivations": ["Power", "Justice"]
    }
  ],
  "plot": {
    "setup": "A tense gathering in the Senate",
    "conflict": "Political dispute",
    "resolution": "A decision is made"
  },
  "visualElements": {
    "lighting": "Golden afternoon light",
    "colors": ["#D4AF37", "#8B4513", "#FFD700"],
    "particleEffects": ["dust_motes", "light_rays"]
  }
}
            `
          }
        ]
      })
    }
  }));
});

describe('SceneGenerator', () => {
  let sceneGenerator: SceneGenerator;

  beforeEach(() => {
    sceneGenerator = new SceneGenerator();
  });

  describe('generateScene', () => {
    it('should generate a scene from document text', async () => {
      const input = {
        text: 'Ancient Rome in 44 BC. Julius Caesar is assassinated.',
        title: 'The Ides of March',
        tone: 'dramatic' as const
      };

      const scene = await sceneGenerator.generateScene(input);

      expect(scene).toBeDefined();
      expect(scene.id).toBeDefined();
      expect(scene.title).toBe('The Ides of March');
      expect(scene.setting).toBeDefined();
      expect(scene.characters).toBeDefined();
      expect(scene.plot).toBeDefined();
      expect(scene.visualElements).toBeDefined();
    });

    it('should include all required scene properties', async () => {
      const input = {
        text: 'A historical event occurs.',
        title: 'Test Scene'
      };

      const scene = await sceneGenerator.generateScene(input);

      expect(scene.id).toMatch(/^[0-9a-f-]{36}$/); // UUID format
      expect(scene.title).toBeTruthy();
      expect(scene.description).toBeTruthy();
      expect(scene.setting.location).toBeTruthy();
      expect(scene.setting.timeOfDay).toBeTruthy();
      expect(scene.setting.weather).toBeTruthy();
      expect(Array.isArray(scene.characters)).toBe(true);
      expect(Array.isArray(scene.dialogue)).toBe(true);
      expect(scene.generatedAt).toBeDefined();
      expect(scene.tone).toBeTruthy();
    });

    it('should handle different tone values', async () => {
      const tones = ['dramatic', 'documentary', 'narrative', 'poetic'] as const;
      
      for (const tone of tones) {
        const scene = await sceneGenerator.generateScene({
          text: 'Test text',
          title: 'Test',
          tone
        });

        expect(scene.tone).toBe(tone);
      }
    });

    it('should generate characters', async () => {
      const input = {
        text: 'Multiple people gather',
        title: 'Meeting'
      };

      const scene = await sceneGenerator.generateScene(input);

      expect(scene.characters.length).toBeGreaterThan(0);
      scene.characters.forEach(char => {
        expect(char.id).toBeDefined();
        expect(char.name).toBeTruthy();
        expect(char.role).toBeTruthy();
        expect(char.appearance).toBeTruthy();
        expect(char.personality).toBeTruthy();
        expect(char.emotion).toBeTruthy();
        expect(Array.isArray(char.motivations)).toBe(true);
      });
    });

    it('should generate visual elements', async () => {
      const input = {
        text: 'A vivid scene',
        title: 'Visual Test'
      };

      const scene = await sceneGenerator.generateScene(input);

      expect(scene.visualElements.lighting).toBeTruthy();
      expect(Array.isArray(scene.visualElements.colors)).toBe(true);
      expect(Array.isArray(scene.visualElements.particleEffects)).toBe(true);
    });

    it('should handle API errors gracefully', async () => {
      const Anthropic = require('@anthropic-ai/sdk');
      Anthropic.mockImplementationOnce(() => ({
        messages: {
          create: jest.fn().mockRejectedValueOnce(new Error('API Error'))
        }
      }));

      const failingGenerator = new SceneGenerator();

      await expect(
        failingGenerator.generateScene({
          text: 'Test',
          title: 'Test'
        })
      ).rejects.toThrow('Failed to generate scene');
    });
  });

  describe('generateCharacters', () => {
    it('should generate default characters on error', async () => {
      const characters = await sceneGenerator.generateCharacters(
        'Some context',
        2
      );

      expect(Array.isArray(characters)).toBe(true);
      expect(characters.length).toBeGreaterThan(0);
      characters.forEach(char => {
        expect(char.id).toBeDefined();
        expect(char.name).toBeTruthy();
      });
    });
  });

  describe('generateDialogue', () => {
    it('should generate dialogue for characters', async () => {
      const characters: Character[] = [
        {
          id: '1',
          name: 'Alice',
          role: 'Hero',
          appearance: 'Brave',
          personality: 'Bold',
          emotion: 'Determined',
          motivations: ['Victory']
        }
      ];

      const dialogue = await sceneGenerator.generateDialogue(
        characters,
        'A battle scene',
        'Battle tactics'
      );

      expect(Array.isArray(dialogue)).toBe(true);
    });
  });

  describe('generateVisuals', () => {
    it('should generate visual descriptions', async () => {
      const visuals = await sceneGenerator.generateVisuals(
        'A Renaissance palace'
      );

      expect(visuals.lighting).toBeTruthy();
      expect(Array.isArray(visuals.colors)).toBe(true);
      expect(Array.isArray(visuals.particleEffects)).toBe(true);
    });
  });
});
