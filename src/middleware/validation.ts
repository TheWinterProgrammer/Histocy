/**
 * Input Validation Middleware
 * Validates and sanitizes API request inputs
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Validation rules interface
 */
export interface ValidationRule {
  field: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: any) => boolean;
}

/**
 * Validation error
 */
export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Validate request body against rules
 */
export function validateBody(rules: ValidationRule[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: ValidationError[] = [];

    for (const rule of rules) {
      const value = req.body[rule.field];

      // Check required
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push({
          field: rule.field,
          message: `${rule.field} is required`
        });
        continue;
      }

      // Skip validation if not required and not provided
      if (!rule.required && (value === undefined || value === null)) {
        continue;
      }

      // Check type
      const actualType = Array.isArray(value) ? 'array' : typeof value;
      if (actualType !== rule.type) {
        errors.push({
          field: rule.field,
          message: `${rule.field} must be of type ${rule.type}, got ${actualType}`
        });
        continue;
      }

      // Type-specific validations
      if (rule.type === 'string' && typeof value === 'string') {
        if (rule.minLength && value.length < rule.minLength) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at least ${rule.minLength} characters`
          });
        }
        if (rule.maxLength && value.length > rule.maxLength) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at most ${rule.maxLength} characters`
          });
        }
        if (rule.pattern && !rule.pattern.test(value)) {
          errors.push({
            field: rule.field,
            message: `${rule.field} format is invalid`
          });
        }
      }

      if (rule.type === 'number' && typeof value === 'number') {
        if (rule.min !== undefined && value < rule.min) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at least ${rule.min}`
          });
        }
        if (rule.max !== undefined && value > rule.max) {
          errors.push({
            field: rule.field,
            message: `${rule.field} must be at most ${rule.max}`
          });
        }
      }

      // Custom validation
      if (rule.custom && !rule.custom(value)) {
        errors.push({
          field: rule.field,
          message: `${rule.field} failed custom validation`
        });
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        errors,
        requestId: (req as any).id
      });
    }

    next();
  };
}

/**
 * Sanitize string input
 */
export function sanitizeString(str: string): string {
  return str
    .trim()
    .replace(/[<>]/g, '') // Remove angle brackets
    .slice(0, 10000); // Limit to 10k characters
}

/**
 * Sanitize object
 */
export function sanitizeBody(req: Request, res: Response, next: NextFunction) {
  if (req.body && typeof req.body === 'object') {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeString(req.body[key]);
      }
    });
  }
  next();
}

/**
 * Validate scene generation request
 */
export const validateSceneGeneration = validateBody([
  {
    field: 'documentText',
    type: 'string',
    required: true,
    minLength: 10,
    maxLength: 50000
  },
  {
    field: 'title',
    type: 'string',
    required: false,
    maxLength: 200
  },
  {
    field: 'tone',
    type: 'string',
    required: false,
    custom: (value) => {
      if (!value) return true;
      return ['dramatic', 'documentary', 'narrative', 'poetic'].includes(value);
    }
  }
]);

/**
 * Validate chat request
 */
export const validateChatRequest = validateBody([
  {
    field: 'sceneId',
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 100,
    pattern: /^[a-zA-Z0-9\-]+$/
  },
  {
    field: 'characterName',
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 100
  },
  {
    field: 'message',
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 2000
  },
  {
    field: 'conversationHistory',
    type: 'array',
    required: false
  }
]);

/**
 * Validate video generation request
 */
export const validateVideoGeneration = validateBody([
  {
    field: 'sceneId',
    type: 'string',
    required: true,
    minLength: 1,
    maxLength: 100,
    pattern: /^[a-zA-Z0-9\-]+$/
  },
  {
    field: 'duration',
    type: 'number',
    required: false,
    min: 5,
    max: 300
  }
]);
