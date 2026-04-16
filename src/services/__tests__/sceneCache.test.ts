/**
 * Tests for Scene Cache Service
 */

import { SceneCache } from '../sceneCache';
import { Scene } from '../sceneGenerator';

describe('SceneCache', () => {
  let cache: SceneCache;
  const mockScene: Scene = {
    id: 'test-scene-1',
    title: 'Test Scene',
    description: 'A test scene',
    setting: {
      location: 'Test Location',
      timeOfDay: 'Morning',
      weather: 'Clear',
      atmosphere: 'Calm'
    },
    characters: [
      {
        id: 'char-1',
        name: 'Test Character',
        role: 'Protagonist',
        appearance: 'Test appearance',
        personality: 'Brave',
        emotion: 'Hopeful',
        motivations: ['Success']
      }
    ],
    plot: {
      setup: 'Setup',
      conflict: 'Conflict',
      resolution: 'Resolution'
    },
    visualElements: {
      lighting: 'Bright',
      colors: ['#FFFFFF'],
      particleEffects: ['dust_motes']
    },
    dialogue: [],
    generatedAt: new Date().toISOString(),
    tone: 'dramatic'
  };

  beforeEach(() => {
    cache = new SceneCache();
  });

  afterEach(() => {
    cache.destroy();
  });

  describe('set and get', () => {
    it('should store and retrieve a scene', () => {
      cache.set(mockScene.id, mockScene);
      const retrieved = cache.get(mockScene.id);

      expect(retrieved).toEqual(mockScene);
    });

    it('should return null for non-existent scene', () => {
      const retrieved = cache.get('non-existent');
      expect(retrieved).toBeNull();
    });

    it('should respect TTL', async () => {
      const shortTTL = 100; // 100ms
      cache.set(mockScene.id, mockScene, shortTTL);

      // Should exist immediately
      expect(cache.get(mockScene.id)).toEqual(mockScene);

      // Wait for TTL to expire
      await new Promise(resolve => setTimeout(resolve, 150));

      // Should be gone
      expect(cache.get(mockScene.id)).toBeNull();
    });
  });

  describe('clear', () => {
    it('should clear a specific scene', () => {
      cache.set(mockScene.id, mockScene);
      cache.clear(mockScene.id);

      expect(cache.get(mockScene.id)).toBeNull();
    });

    it('should clear all scenes', () => {
      cache.set('scene-1', mockScene);
      cache.set('scene-2', { ...mockScene, id: 'scene-2' });
      cache.set('scene-3', { ...mockScene, id: 'scene-3' });

      cache.clearAll();

      expect(cache.get('scene-1')).toBeNull();
      expect(cache.get('scene-2')).toBeNull();
      expect(cache.get('scene-3')).toBeNull();
    });
  });

  describe('cache stats', () => {
    it('should return correct cache statistics', () => {
      cache.set('scene-1', mockScene);
      cache.set('scene-2', { ...mockScene, id: 'scene-2' });

      const stats = cache.getStats();

      expect(stats.size).toBe(2);
      expect(stats.maxSize).toBeGreaterThan(0);
      expect(stats.entries).toHaveLength(2);
      expect(stats.entries[0]).toHaveProperty('sceneId');
      expect(stats.entries[0]).toHaveProperty('ageMs');
      expect(stats.entries[0]).toHaveProperty('expired');
    });
  });

  describe('eviction policy', () => {
    it('should evict oldest entry when cache is full', () => {
      // Create a cache with max size of 2
      const smallCache = new SceneCache();
      (smallCache as any).maxCacheSize = 2;

      const scene1 = { ...mockScene, id: 'scene-1' };
      const scene2 = { ...mockScene, id: 'scene-2' };
      const scene3 = { ...mockScene, id: 'scene-3' };

      smallCache.set('scene-1', scene1);
      smallCache.set('scene-2', scene2);
      smallCache.set('scene-3', scene3);

      // scene-1 should be evicted (oldest)
      expect(smallCache.get('scene-1')).toBeNull();
      expect(smallCache.get('scene-2')).toEqual(scene2);
      expect(smallCache.get('scene-3')).toEqual(scene3);

      smallCache.destroy();
    });
  });
});
