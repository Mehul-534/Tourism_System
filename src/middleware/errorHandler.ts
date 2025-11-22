import { Request, Response, NextFunction } from 'express';
import { PlaceNotFoundError } from '../errors/placeNotFoundError.js';
import { config } from '../config/index.js';

export interface ApiError extends Error {
  statusCode?: number;
  apiName?: string;
  statusCodeFromApi?: number;
}

/**
 * Centralized error handling middleware
 * Catches thrown errors and responds with JSON
 * Does not expose raw stack traces in production
 */
export function errorHandler(
  err: Error | ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Log error details (especially for external API errors)
  if ('apiName' in err && err.apiName) {
    console.error(`[${err.apiName} API Error]`, {
      statusCode: err.statusCodeFromApi,
      message: err.message,
      stack: config.isDevelopment ? err.stack : undefined,
    });
  } else {
    console.error('Error:', {
      message: err.message,
      stack: config.isDevelopment ? err.stack : undefined,
    });
  }

  // Handle known error types
  if (err instanceof PlaceNotFoundError) {
    res.status(404).json({
      error: 'Place not found',
      message: err.message,
    });
    return;
  }

  // Handle API errors with status codes
  if ('statusCode' in err && err.statusCode) {
    res.status(err.statusCode).json({
      error: getFriendlyErrorMessage(err),
      message: err.message,
    });
    return;
  }

  // Handle timeout errors
  if (err.message.includes('timeout') || err.message.includes('ETIMEDOUT')) {
    res.status(504).json({
      error: 'Request timeout',
      message: 'The request took too long to complete. Please try again later.',
    });
    return;
  }

  // Generic error handler
  res.status(500).json({
    error: 'Internal server error',
    message: config.isDevelopment ? err.message : 'An unexpected error occurred',
  });
}

/**
 * Maps known error types to friendly messages
 */
function getFriendlyErrorMessage(err: ApiError): string {
  if (err.apiName) {
    switch (err.apiName) {
      case 'Nominatim':
        return 'Geocoding service unavailable';
      case 'Open-Meteo':
        return 'Weather service unavailable';
      case 'Overpass':
        return 'Places service unavailable';
      default:
        return 'External service error';
    }
  }

  if (err.statusCode === 404) {
    return 'Resource not found';
  }

  if (err.statusCode === 400) {
    return 'Bad request';
  }

  return 'An error occurred';
}

/**
 * Creates an API error with context
 */
export function createApiError(
  apiName: string,
  message: string,
  statusCode?: number,
  originalError?: Error | unknown
): ApiError {
  const error = new Error(message) as ApiError;
  error.name = 'ApiError';
  error.apiName = apiName;
  error.statusCode = statusCode || 500;
  if (originalError && typeof originalError === 'object' && 'response' in originalError) {
    const axiosError = originalError as any;
    error.statusCodeFromApi = axiosError.response?.status;
  }
  return error;
}

