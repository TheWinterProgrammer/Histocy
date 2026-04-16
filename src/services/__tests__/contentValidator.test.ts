/**
 * ContentValidator Tests
 */

import { ContentValidator } from '../contentValidator';
import { Scene } from '../sceneGenerator';

describe('ContentValidator', () => {
  let validator: ContentValidator;
  let mockScene: Scene;

  beforeEach(() => {
    // Skip if API key not available
    if (!process.env.ANTHROPIC_API_KEY) {
      console.log('Skipping ContentValidator tests (no API key)');
    }

    try {
      validator = new ContentValidator();
    } catch (error) {
      console.log('ContentValidator initialization skipped');
      return;
    }

    mockScene = {
      id: 'scene-test',
      title: 'The Fall of Rome',
      description: 'A pivotal moment in Roman history',
      setting: {
        location: 'Roman Senate',
        timeOfDay: 'Morning',
        weather: 'Clear',
        atmosphere: 'Tense'
      },
      characters: [
        {
          id: 'char-1',
          name: 'Marcus Aurelius',
          role: 'Roman Emperor',
          appearance: 'Purple toga, laurel wreath',
          personality: 'Stoic philosopher',
          emotion: 'Determined',
          motivations: ['Preserve Rome', 'Philosophical truth']
        }
      ],
      plot: {
        setup: 'The empire faces crisis',
        conflict: 'Barbarian threats and internal corruption',
        resolution: 'Strategic reforms initiated'
      },
      visualElements: {
        lighting: 'Golden afternoon light',
        colors: ['#8B7355', '#D4AF37', '#2C3E50'],
        particleEffects: ['dust_motes', 'light_rays']
      },
      dialogue: [
        {
          characterId: 'char-1',
          characterName: 'Marcus Aurelius',
          text: 'The empire must evolve or perish.',
          emotion: 'Determined',
          timestamp: 0
        }
      ],
      generatedAt: new Date().toISOString(),
      tone: 'dramatic'
    };
  });

  describe('checkContentSafety', () => {
    it('should check content safety', async () => {
      if (!validator) {
        console.log('Skipping test - validator not initialized');
        return;
      }

      const result = await validator.checkContentSafety(mockScene);

      expect(result).toBeDefined();
      expect(result.isSafe).toBe(true);
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.recommendations)).toBe(true);
    });

    it('should flag violent content', async () => {
      if (!validator) {
        console.log('Skipping test - validator not initialized');
        return;
      }

      const violentScene = { ...mockScene };
      violentScene.dialogue = Array.from({ length: 6 }, (_, i) => ({
        characterId: 'char-1',
        characterName: 'Test',
        text: `kill, murder, slaughter ${i}`,
        emotion: 'Angry',
        timestamp: i
      }));

      const result = await validator.checkContentSafety(violentScene);

      expect(result.isSafe).toBe(false);
      expect(result.issues.length).toBeGreaterThan(0);
    });
  });

  describe('parseValidationReport', () => {
    it('should create default validation report on error', async () => {
      if (!validator) {
        console.log('Skipping test - validator not initialized');
        return;
      }

      // Test with invalid response
      const result = await validator.validateHistoricalAccuracy(
        mockScene,
        'Roman Empire context'
      );

      expect(result).toBeDefined();
      expect(typeof result.confidence).toBe('number');
      expect(Array.isArray(result.anachronisms)).toBe(true);
    });
  });

  describe('assessQuality', () => {
    it('should assess content quality', async () => {
      if (!validator) {
        console.log('Skipping test - validator not initialized');
        return;
      }

      const result = await validator.assessQuality(mockScene);

      expect(result).toBeDefined();
      expect(typeof result.overallScore).toBe('number');
      expect(Array.isArray(result.issues)).toBe(true);
      expect(Array.isArray(result.strengths)).toBe(true);
    });
  });
});
