/**
 * API Response Utilities
 * Standardized response formatting for all API endpoints
 */

import { Response } from 'express';

/**
 * Standard API response structure
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    duration?: number;
  };
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

/**
 * Paginated response structure
 */
export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: PaginationMeta;
  meta?: {
    timestamp: string;
    requestId?: string;
  };
}

/**
 * Send a successful response
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: number = 200,
  requestId?: string
): Response {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId
    }
  };

  return res.status(statusCode).json(response);
}

/**
 * Send a paginated success response
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  pagination: PaginationMeta,
  statusCode: number = 200,
  requestId?: string
): Response {
  const response: PaginatedResponse<T> = {
    success: true,
    data,
    pagination,
    meta: {
      timestamp: new Date().toISOString(),
      requestId
    }
  };

  return res.status(statusCode).json(response);
}

/**
 * Send an error response
 */
export function sendError(
  res: Response,
  code: string,
  message: string,
  statusCode: number = 400,
  details?: Record<string, any>,
  requestId?: string
): Response {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      details
    },
    meta: {
      timestamp: new Date().toISOString(),
      requestId
    }
  };

  return res.status(statusCode).json(response);
}

/**
 * Create a pagination metadata object
 */
export function createPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasMore: page < totalPages
  };
}

/**
 * Validate and get pagination params from query
 */
export function getPaginationParams(
  query: any,
  defaults = { page: 1, limit: 20 }
): { page: number; limit: number } {
  let page = parseInt(query.page) || defaults.page;
  let limit = parseInt(query.limit) || defaults.limit;

  // Ensure valid ranges
  page = Math.max(1, page);
  limit = Math.max(1, Math.min(limit, 100)); // Max 100 per page

  return { page, limit };
}

/**
 * Calculate offset from pagination params
 */
export function getOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

/**
 * Response builder class for fluent API
 */
export class ResponseBuilder<T = any> {
  private _statusCode: number = 200;
  private _data: T | null = null;
  private _error: { code: string; message: string; details?: Record<string, any> } | null = null;
  private _requestId: string | null = null;

  /**
   * Set HTTP status code
   */
  status(code: number): ResponseBuilder<T> {
    this._statusCode = code;
    return this;
  }

  /**
   * Set response data
   */
  data(data: T): ResponseBuilder<T> {
    this._data = data;
    this._error = null;
    return this;
  }

  /**
   * Set error information
   */
  withError(code: string, message: string, details?: Record<string, any>): ResponseBuilder<T> {
    this._error = { code, message, details };
    this._data = null;
    return this;
  }

  /**
   * Set request ID
   */
  requestId(id: string): ResponseBuilder<T> {
    this._requestId = id;
    return this;
  }

  /**
   * Send the response
   */
  send(res: Response): Response {
    if (this._error) {
      return sendError(
        res,
        this._error.code,
        this._error.message,
        this._statusCode,
        this._error.details,
        this._requestId || undefined
      );
    }

    return sendSuccess(res, this._data, this._statusCode, this._requestId || undefined);
  }
}

/**
 * Create a new response builder
 */
export function createResponse<T = any>(): ResponseBuilder<T> {
  return new ResponseBuilder<T>();
}
