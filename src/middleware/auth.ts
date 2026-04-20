/**
 * Authentication Middleware
 * Protects routes by requiring valid JWT tokens
 */

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload, getUserById, User } from '../services/auth';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthMiddleware');

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: User;
      token?: string;
    }
  }
}

/**
 * Extract token from Authorization header
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Middleware to authenticate requests
 * Adds user and token to request object if valid
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);

  if (!token) {
    res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Authentication required. Please provide a valid Bearer token.',
      },
      requestId: (req as any).id,
    });
    return;
  }

  try {
    // Verify token
    const decoded = verifyAccessToken(token);
    
    // Add token to request
    req.token = token;
    
    // Fetch full user data (async but we'll use non-blocking approach for middleware)
    getUserById(decoded.userId)
      .then((user) => {
        if (!user) {
          res.status(401).json({
            success: false,
            error: {
              code: 'UNAUTHORIZED',
              message: 'User not found',
            },
            requestId: (req as any).id,
          });
          return;
        }
        
        req.user = user;
        next();
      })
      .catch((error) => {
        logger.error('Error fetching user in auth middleware', { error, userId: decoded.userId });
        res.status(500).json({
          success: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Authentication failed',
          },
          requestId: (req as any).id,
        });
      });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
    
    if (errorMessage === 'Token expired') {
      res.status(401).json({
        success: false,
        error: {
          code: 'TOKEN_EXPIRED',
          message: 'Token has expired. Please login again.',
        },
        requestId: (req as any).id,
      });
    } else {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: errorMessage,
        },
        requestId: (req as any).id,
      });
    }
  }
}

/**
 * Optional auth middleware
 * Adds user to request if token is valid, but doesn't require it
 */
export function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = verifyAccessToken(token);
    req.token = token;

    getUserById(decoded.userId)
      .then((user) => {
        if (user) {
          req.user = user;
        }
        next();
      })
      .catch(() => {
        next();
      });
  } catch {
    // Invalid token, but optional - continue without user
    next();
  }
}

/**
 * Middleware factory to check if user owns a resource
 * Usage: requireOwnership((req) => req.params.sceneId, 'scene')
 */
export function requireOwnership(
  getResourceId: (req: Request) => string,
  resourceType: string
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = req.user;
    
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
        requestId: (req as any).id,
      });
      return;
    }

    const resourceId = getResourceId(req);
    
    // Ownership check will be implemented per-resource type
    // This is a placeholder that can be extended
    next();
  };
}
