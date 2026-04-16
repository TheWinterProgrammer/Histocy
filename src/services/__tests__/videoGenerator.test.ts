/**
 * VideoGenerator Tests
 */

import { VideoGenerator, VideoGenerationRequest } from '../videoGenerator';
import { Scene } from '../sceneGenerator';

describe('VideoGenerator', () => {
  let generator: VideoGenerator;
  let mockScene: Scene;

  beforeEach(() => {
    generator = new VideoGenerator();

    mockScene = {
      id: 'scene-test',
      title: 'Test Scene',
      description: 'A test historical scene',
      setting: {
        location: 'Test Location',
        timeOfDay: 'Morning',
        weather: 'Clear',
        atmosphere: 'Calm'
      },
      characters: [
        {
          id: 'char-1',
          name: 'Character One',
          role: 'Test Role',
          appearance: 'Test appearance',
          personality: 'Test personality',
          emotion: 'Happy',
          motivations: ['Test motivation']
        }
      ],
      plot: {
        setup: 'Test setup',
        conflict: 'Test conflict',
        resolution: 'Test resolution'
      },
      visualElements: {
        lighting: 'Test lighting',
        colors: ['#ffffff'],
        particleEffects: ['dust_motes']
      },
      dialogue: [],
      generatedAt: new Date().toISOString(),
      tone: 'dramatic'
    };
  });

  describe('generateVideo', () => {
    it('should generate a video from a scene', async () => {
      const request: VideoGenerationRequest = {
        sceneId: 'scene-test',
        scene: mockScene,
        duration: 30
      };

      const result = await generator.generateVideo(request);

      expect(result).toBeDefined();
      expect(result.sceneId).toBe('scene-test');
      expect(result.duration).toBe(30);
      expect(result.videoPath).toBeDefined();
      expect(result.fileSize).toBeGreaterThan(0);
    });

    it('should reject duration below minimum', async () => {
      const request: VideoGenerationRequest = {
        sceneId: 'scene-test',
        scene: mockScene,
        duration: 2 // Below 5 second minimum
      };

      await expect(generator.generateVideo(request)).rejects.toThrow();
    });

    it('should reject duration above maximum', async () => {
      const request: VideoGenerationRequest = {
        sceneId: 'scene-test',
        scene: mockScene,
        duration: 600 // Above 300 second maximum
      };

      await expect(generator.generateVideo(request)).rejects.toThrow();
    });

    it('should accept valid duration range', async () => {
      for (const duration of [5, 30, 60, 300]) {
        const request: VideoGenerationRequest = {
          sceneId: 'scene-test',
          scene: mockScene,
          duration
        };

        const result = await generator.generateVideo(request);
        expect(result.duration).toBe(duration);
      }
    });
  });

  describe('getStatus', () => {
    it('should return video status', async () => {
      const status = await generator.getStatus('/path/to/video.mp4');

      expect(status).toBeDefined();
      expect(status.status).toBe('queued');
      expect(status.progress).toBe(0);
    });
  });

  describe('cancelGeneration', () => {
    it('should cancel video generation', async () => {
      await expect(
        generator.cancelGeneration('/path/to/video.mp4')
      ).resolves.not.toThrow();
    });
  });
});
