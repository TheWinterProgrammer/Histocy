/**
 * Scene Cache Service
 * Provides in-memory caching of generated scenes with TTL support
 */

import { Scene } from './sceneGenerator';
import { createLogger } from '../utils/logger';

const logger = createLogger('SceneCache');

/**
 * Cached scene entry
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

/**
 * SceneCache class
 * Manages in-memory scene caching with automatic expiration
 */
export class SceneCache {
  private cache: Map<string, CacheEntry<Scene>> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private maxCacheSize: number = 100;
  private defaultTTL: number = 3600000; // 1 hour

  constructor() {
    // Start cleanup interval (every 10 minutes)
    this.startCleanup();
  }

  /**
   * Get a scene from cache
   */
  get(sceneId: string): Scene | null {
    const entry = this.cache.get(sceneId);

    if (!entry) {
      logger.debug(`Cache miss for scene ${sceneId}`);
      return null;
    }

    // Check if expired
    const age = Date.now() - entry.timestamp;
    if (age > entry.ttl) {
      logger.debug(`Cache expired for scene ${sceneId}`);
      this.cache.delete(sceneId);
      return null;
    }

    logger.debug(`Cache hit for scene ${sceneId}`, {
      ageMs: age,
      ttlMs: entry.ttl
    });

    return entry.data;
  }

  /**
   * Set a scene in cache
   */
  set(sceneId: string, scene: Scene, ttl?: number): void {
    // Evict oldest entry if at capacity
    if (this.cache.size >= this.maxCacheSize) {
      let oldestKey: string | null = null;
      let oldestTime = Infinity;

      for (const [key, entry] of this.cache.entries()) {
        if (entry.timestamp < oldestTime) {
          oldestTime = entry.timestamp;
          oldestKey = key;
        }
      }

      if (oldestKey) {
        this.cache.delete(oldestKey);
        logger.debug(`Evicted oldest scene ${oldestKey} due to cache size limit`);
      }
    }

    this.cache.set(sceneId, {
      data: scene,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL
    });

    logger.debug(`Cached scene ${sceneId}`, {
      cacheSize: this.cache.size
    });
  }

  /**
   * Clear a specific scene from cache
   */
  clear(sceneId: string): void {
    this.cache.delete(sceneId);
    logger.debug(`Cleared cache for scene ${sceneId}`);
  }

  /**
   * Clear all cache
   */
  clearAll(): void {
    const count = this.cache.size;
    this.cache.clear();
    logger.info(`Cleared all cache (${count} entries removed)`);
  }

  /**
   * Get cache stats
   */
  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      entries: Array.from(this.cache.entries()).map(([id, entry]) => ({
        sceneId: id,
        ageMs: Date.now() - entry.timestamp,
        ttlMs: entry.ttl,
        expired: Date.now() - entry.timestamp > entry.ttl
      }))
    };
  }

  /**
   * Start automatic cleanup interval
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 10 * 60 * 1000); // Every 10 minutes
  }

  /**
   * Remove expired entries
   */
  private cleanup(): void {
    let removedCount = 0;
    const now = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      logger.info(`Cache cleanup: removed ${removedCount} expired entries`);
    }
  }

  /**
   * Destroy cache and cleanup interval
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clearAll();
    logger.info('Scene cache destroyed');
  }
}

// Singleton instance
let cacheInstance: SceneCache | null = null;

/**
 * Get or create scene cache instance
 */
export function getSceneCache(): SceneCache {
  if (!cacheInstance) {
    cacheInstance = new SceneCache();
  }
  return cacheInstance;
}

/**
 * Destroy cache instance (for testing)
 */
export function destroySceneCache(): void {
  if (cacheInstance) {
    cacheInstance.destroy();
    cacheInstance = null;
  }
}
