/**
 * Rate Limiter Middleware
 * Implements rate limiting to prevent API abuse
 */

import { Request, Response, NextFunction } from 'express';
import { createLogger } from '../utils/logger';
import { RateLimitError } from '../utils/errorHandler';

const logger = createLogger('RateLimiter');

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
  message?: string;
}

/**
 * Request record for tracking
 */
interface RequestRecord {
  count: number;
  resetTime: number;
}

/**
 * RateLimiter class
 */
export class RateLimiter {
  private records: Map<string, RequestRecord> = new Map();
  private config: RateLimitConfig;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(config: RateLimitConfig) {
    this.config = {
      ...config
    };

    // Start cleanup interval (every 5 minutes)
    this.startCleanup();
  }

  /**
   * Express middleware
   */
  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = this.getKey(req);
      const now = Date.now();

      // Get or create record
      let record = this.records.get(key);

      if (!record || now > record.resetTime) {
        // New window
        record = {
          count: 0,
          resetTime: now + this.config.windowMs
        };
      }

      record.count++;
      this.records.set(key, record);

      // Set rate limit headers
      const remaining = Math.max(0, this.config.maxRequests - record.count);
      const resetTime = Math.ceil(record.resetTime / 1000);

      res.setHeader('X-RateLimit-Limit', this.config.maxRequests);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', resetTime);

      // Check limit
      if (record.count > this.config.maxRequests) {
        logger.warn(`Rate limit exceeded for ${key}`, {
          count: record.count,
          limit: this.config.maxRequests
        });

        const retryAfter = Math.ceil((record.resetTime - now) / 1000);
        res.setHeader('Retry-After', retryAfter);

        return next(
          new RateLimitError(
            this.config.message || 'Too many requests, please try again later'
          )
        );
      }

      next();
    };
  }

  /**
   * Get rate limit key from request
   */
  private getKey(req: Request): string {
    // Use IP address as key
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      req.socket.remoteAddress ||
      'unknown';
    return ip;
  }

  /**
   * Start cleanup interval
   */
  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000); // Every 5 minutes
  }

  /**
   * Remove expired records
   */
  private cleanup(): void {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, record] of this.records.entries()) {
      if (now > record.resetTime) {
        this.records.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      logger.debug(`Rate limiter cleanup: removed ${removedCount} expired records`);
    }
  }

  /**
   * Destroy rate limiter
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.records.clear();
    logger.info('Rate limiter destroyed');
  }
}

/**
 * Create rate limiter middleware
 */
export function createRateLimiter(config?: Partial<RateLimitConfig>) {
  const limiter = new RateLimiter(config as RateLimitConfig);
  return limiter.middleware();
}
