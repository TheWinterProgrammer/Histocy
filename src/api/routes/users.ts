/**
 * User Authentication Routes
 * Handles registration, login, and user profile endpoints
 */

import { Router, Request, Response } from 'express';
import { createResponse } from '../../utils/apiResponse';
import { catchAsync } from '../../utils/errorHandler';
import { registerUser, loginUser, logoutUser, refreshAccessToken, getUserById } from '../../services/auth';
import { requireAuth } from '../../middleware/auth';
import { createLogger } from '../../utils/logger';

const router = Router();
const logger = createLogger('UserRoutes');

// Validation helper
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function validatePassword(password: string): boolean {
  // Minimum 8 characters, at least one uppercase, one lowercase, one number
  return password.length >= 8;
}

/**
 * POST /api/users/register
 * Register a new user
 */
router.post(
  '/register',
  catchAsync(async (req: Request, res: Response) => {
    const { email, password, name } = req.body;

    // Validation
    if (!email || typeof email !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Email is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (!validateEmail(email)) {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Invalid email format')
        .requestId((req as any).id)
        .send(res);
    }

    if (!password || typeof password !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Password is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (!validatePassword(password)) {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Password must be at least 8 characters')
        .requestId((req as any).id)
        .send(res);
    }

    if (name && typeof name !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Name must be a string')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const { user, tokens } = await registerUser(email, password, name);

      logger.info('User registered successfully', { userId: user.id, email });

      return createResponse()
        .status(201)
        .data({
          user,
          tokens,
          message: 'User registered successfully',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      if (error instanceof Error && error.message === 'User already exists') {
        return createResponse()
          .status(409)
          .error('USER_EXISTS', 'User with this email already exists')
          .requestId((req as any).id)
          .send(res);
      }
      throw error;
    }
  })
);

/**
 * POST /api/users/login
 * Login a user and return tokens
 */
router.post(
  '/login',
  catchAsync(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    // Validation
    if (!email || typeof email !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Email is required')
        .requestId((req as any).id)
        .send(res);
    }

    if (!password || typeof password !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Password is required')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const { user, tokens } = await loginUser(email, password);

      logger.info('User logged in successfully', { userId: user.id, email });

      return createResponse()
        .status(200)
        .data({
          user,
          tokens,
          message: 'Login successful',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      if (error instanceof Error && error.message === 'Invalid credentials') {
        return createResponse()
          .status(401)
          .error('INVALID_CREDENTIALS', 'Invalid email or password')
          .requestId((req as any).id)
          .send(res);
      }
      throw error;
    }
  })
);

/**
 * GET /api/users/me
 * Get current user profile (requires authentication)
 */
router.get(
  '/me',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const user = req.user;

    if (!user) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    logger.info('User profile fetched', { userId: user.id });

    return createResponse()
      .status(200)
      .data({
        user,
      })
      .requestId((req as any).id)
      .send(res);
  })
);

/**
 * POST /api/users/logout
 * Logout user by revoking refresh token (requires authentication)
 */
router.post(
  '/logout',
  requireAuth,
  catchAsync(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    const user = req.user;

    if (!user) {
      return createResponse()
        .status(401)
        .error('UNAUTHORIZED', 'User not found')
        .requestId((req as any).id)
        .send(res);
    }

    if (!refreshToken || typeof refreshToken !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Refresh token is required')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      await logoutUser(refreshToken);

      logger.info('User logged out', { userId: user.id });

      return createResponse()
        .status(200)
        .data({
          message: 'Logged out successfully',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      logger.error('Error during logout', { error, userId: user.id });
      throw error;
    }
  })
);

/**
 * POST /api/users/refresh
 * Refresh access token using refresh token
 */
router.post(
  '/refresh',
  catchAsync(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken || typeof refreshToken !== 'string') {
      return createResponse()
        .status(400)
        .error('VALIDATION_ERROR', 'Refresh token is required')
        .requestId((req as any).id)
        .send(res);
    }

    try {
      const tokens = await refreshAccessToken(refreshToken);

      logger.info('Tokens refreshed');

      return createResponse()
        .status(200)
        .data({
          tokens,
          message: 'Tokens refreshed successfully',
        })
        .requestId((req as any).id)
        .send(res);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Invalid or expired')) {
        return createResponse()
          .status(401)
          .error('INVALID_TOKEN', 'Invalid or expired refresh token')
          .requestId((req as any).id)
          .send(res);
      }
      throw error;
    }
  })
);

export default router;
