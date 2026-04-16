/**
 * Standard Error Codes for Histocy API
 * Provides consistent error codes and messages across the application
 */

export enum ErrorCode {
  // Validation errors
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  INVALID_UUID = 'INVALID_UUID',
  INVALID_EMAIL = 'INVALID_EMAIL',
  INVALID_URL = 'INVALID_URL',
  TEXT_TOO_SHORT = 'TEXT_TOO_SHORT',
  TEXT_TOO_LONG = 'TEXT_TOO_LONG',
  MISSING_REQUIRED_FIELD = 'MISSING_REQUIRED_FIELD',
  INVALID_ENUM_VALUE = 'INVALID_ENUM_VALUE',

  // Rate limiting
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  RATE_LIMIT_ACCOUNT_EXCEEDED = 'RATE_LIMIT_ACCOUNT_EXCEEDED',

  // Authentication & Authorization
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',

  // Resource errors
  NOT_FOUND = 'NOT_FOUND',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  SCENE_NOT_FOUND = 'SCENE_NOT_FOUND',
  CHARACTER_NOT_FOUND = 'CHARACTER_NOT_FOUND',

  // Business logic errors
  INVALID_OPERATION = 'INVALID_OPERATION',
  CONFLICT = 'CONFLICT',
  DUPLICATE_RESOURCE = 'DUPLICATE_RESOURCE',

  // External service errors
  EXTERNAL_SERVICE_ERROR = 'EXTERNAL_SERVICE_ERROR',
  ANTHROPIC_API_ERROR = 'ANTHROPIC_API_ERROR',
  ANTHROPIC_RATE_LIMIT = 'ANTHROPIC_RATE_LIMIT',
  ANTHROPIC_QUOTA_EXCEEDED = 'ANTHROPIC_QUOTA_EXCEEDED',

  // Video generation errors
  VIDEO_GENERATION_FAILED = 'VIDEO_GENERATION_FAILED',
  INVALID_VIDEO_DURATION = 'INVALID_VIDEO_DURATION',
  VIDEO_RENDERING_ERROR = 'VIDEO_RENDERING_ERROR',

  // Scene generation errors
  SCENE_GENERATION_FAILED = 'SCENE_GENERATION_FAILED',
  INVALID_SCENE_INPUT = 'INVALID_SCENE_INPUT',
  SCENE_CACHE_ERROR = 'SCENE_CACHE_ERROR',

  // Chat errors
  CHAT_ERROR = 'CHAT_ERROR',
  CHAT_HISTORY_ERROR = 'CHAT_HISTORY_ERROR',
  INVALID_CHAT_INPUT = 'INVALID_CHAT_INPUT',

  // Server errors
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  SERVICE_UNAVAILABLE = 'SERVICE_UNAVAILABLE',
  TIMEOUT = 'TIMEOUT'
}

/**
 * Error message map
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  // Validation errors
  [ErrorCode.VALIDATION_ERROR]: 'Validation failed',
  [ErrorCode.INVALID_UUID]: 'Invalid UUID format',
  [ErrorCode.INVALID_EMAIL]: 'Invalid email format',
  [ErrorCode.INVALID_URL]: 'Invalid URL format',
  [ErrorCode.TEXT_TOO_SHORT]: 'Text is too short',
  [ErrorCode.TEXT_TOO_LONG]: 'Text exceeds maximum length',
  [ErrorCode.MISSING_REQUIRED_FIELD]: 'Missing required field',
  [ErrorCode.INVALID_ENUM_VALUE]: 'Invalid enum value',

  // Rate limiting
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 'Rate limit exceeded. Please try again later.',
  [ErrorCode.RATE_LIMIT_ACCOUNT_EXCEEDED]: 'Account rate limit exceeded',

  // Authentication & Authorization
  [ErrorCode.UNAUTHORIZED]: 'Unauthorized. Please provide valid credentials.',
  [ErrorCode.FORBIDDEN]: 'Forbidden. You do not have access to this resource.',
  [ErrorCode.INVALID_TOKEN]: 'Invalid authentication token',
  [ErrorCode.TOKEN_EXPIRED]: 'Authentication token has expired',

  // Resource errors
  [ErrorCode.NOT_FOUND]: 'Resource not found',
  [ErrorCode.RESOURCE_NOT_FOUND]: 'The requested resource could not be found',
  [ErrorCode.SCENE_NOT_FOUND]: 'Scene not found',
  [ErrorCode.CHARACTER_NOT_FOUND]: 'Character not found in scene',

  // Business logic errors
  [ErrorCode.INVALID_OPERATION]: 'Invalid operation',
  [ErrorCode.CONFLICT]: 'Resource conflict',
  [ErrorCode.DUPLICATE_RESOURCE]: 'Resource already exists',

  // External service errors
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 'External service error',
  [ErrorCode.ANTHROPIC_API_ERROR]: 'Anthropic API error',
  [ErrorCode.ANTHROPIC_RATE_LIMIT]: 'Anthropic API rate limit exceeded',
  [ErrorCode.ANTHROPIC_QUOTA_EXCEEDED]: 'Anthropic API quota exceeded',

  // Video generation errors
  [ErrorCode.VIDEO_GENERATION_FAILED]: 'Video generation failed',
  [ErrorCode.INVALID_VIDEO_DURATION]: 'Invalid video duration',
  [ErrorCode.VIDEO_RENDERING_ERROR]: 'Video rendering error',

  // Scene generation errors
  [ErrorCode.SCENE_GENERATION_FAILED]: 'Scene generation failed',
  [ErrorCode.INVALID_SCENE_INPUT]: 'Invalid scene input',
  [ErrorCode.SCENE_CACHE_ERROR]: 'Scene cache error',

  // Chat errors
  [ErrorCode.CHAT_ERROR]: 'Chat error',
  [ErrorCode.CHAT_HISTORY_ERROR]: 'Failed to retrieve chat history',
  [ErrorCode.INVALID_CHAT_INPUT]: 'Invalid chat input',

  // Server errors
  [ErrorCode.INTERNAL_SERVER_ERROR]: 'Internal server error',
  [ErrorCode.DATABASE_ERROR]: 'Database error',
  [ErrorCode.SERVICE_UNAVAILABLE]: 'Service unavailable',
  [ErrorCode.TIMEOUT]: 'Request timeout'
};

/**
 * HTTP status code map for error codes
 */
export const ERROR_STATUS_CODES: Record<ErrorCode, number> = {
  // Validation errors (400)
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.INVALID_UUID]: 400,
  [ErrorCode.INVALID_EMAIL]: 400,
  [ErrorCode.INVALID_URL]: 400,
  [ErrorCode.TEXT_TOO_SHORT]: 400,
  [ErrorCode.TEXT_TOO_LONG]: 400,
  [ErrorCode.MISSING_REQUIRED_FIELD]: 400,
  [ErrorCode.INVALID_ENUM_VALUE]: 400,

  // Rate limiting (429)
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,
  [ErrorCode.RATE_LIMIT_ACCOUNT_EXCEEDED]: 429,

  // Authentication & Authorization (401, 403)
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.INVALID_TOKEN]: 401,
  [ErrorCode.TOKEN_EXPIRED]: 401,

  // Resource errors (404)
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.RESOURCE_NOT_FOUND]: 404,
  [ErrorCode.SCENE_NOT_FOUND]: 404,
  [ErrorCode.CHARACTER_NOT_FOUND]: 404,

  // Business logic errors (409, 400)
  [ErrorCode.INVALID_OPERATION]: 400,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.DUPLICATE_RESOURCE]: 409,

  // External service errors (502)
  [ErrorCode.EXTERNAL_SERVICE_ERROR]: 502,
  [ErrorCode.ANTHROPIC_API_ERROR]: 502,
  [ErrorCode.ANTHROPIC_RATE_LIMIT]: 429,
  [ErrorCode.ANTHROPIC_QUOTA_EXCEEDED]: 429,

  // Video generation errors (400, 422)
  [ErrorCode.VIDEO_GENERATION_FAILED]: 422,
  [ErrorCode.INVALID_VIDEO_DURATION]: 400,
  [ErrorCode.VIDEO_RENDERING_ERROR]: 422,

  // Scene generation errors (400, 422)
  [ErrorCode.SCENE_GENERATION_FAILED]: 422,
  [ErrorCode.INVALID_SCENE_INPUT]: 400,
  [ErrorCode.SCENE_CACHE_ERROR]: 500,

  // Chat errors (400, 422)
  [ErrorCode.CHAT_ERROR]: 422,
  [ErrorCode.CHAT_HISTORY_ERROR]: 500,
  [ErrorCode.INVALID_CHAT_INPUT]: 400,

  // Server errors (500, 503)
  [ErrorCode.INTERNAL_SERVER_ERROR]: 500,
  [ErrorCode.DATABASE_ERROR]: 500,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503,
  [ErrorCode.TIMEOUT]: 504
};

/**
 * Get error message for error code
 */
export function getErrorMessage(code: ErrorCode, customMessage?: string): string {
  return customMessage || ERROR_MESSAGES[code] || ERROR_MESSAGES[ErrorCode.INTERNAL_SERVER_ERROR];
}

/**
 * Get HTTP status code for error code
 */
export function getStatusCode(code: ErrorCode): number {
  return ERROR_STATUS_CODES[code] || 500;
}

/**
 * Create error details with helpful context
 */
export function createErrorDetails(
  code: ErrorCode,
  context?: Record<string, any>
): Record<string, any> {
  return {
    code,
    message: getErrorMessage(code),
    statusCode: getStatusCode(code),
    timestamp: new Date().toISOString(),
    ...context
  };
}
