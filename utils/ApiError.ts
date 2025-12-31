/**
 * Custom API Error class for structured error handling
 */
export class ApiError extends Error {
  public readonly status?: number;
  public readonly statusText?: string;
  public readonly url?: string;
  public readonly serviceName?: string;
  public readonly timestamp: Date;

  constructor(
    message: string,
    status?: number,
    statusText?: string,
    url?: string,
    serviceName?: string
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.url = url;
    this.serviceName = serviceName;
    this.timestamp = new Date();

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ApiError);
    }
  }

  /**
   * Get a user-friendly error message
   */
  getUserMessage(): string {
    if (this.status === 404) {
      return 'The requested resource was not found.';
    } else if (this.status === 401 || this.status === 403) {
      return 'You are not authorized to access this resource.';
    } else if (this.status === 500) {
      return 'A server error occurred. Please try again later.';
    } else if (this.status && this.status >= 400 && this.status < 500) {
      return 'There was a problem with your request.';
    } else if (this.status && this.status >= 500) {
      return 'A server error occurred. Please try again later.';
    } else if (this.message.includes('timeout') || this.message.includes('Timeout')) {
      return 'The request took too long. Please check your connection and try again.';
    } else if (this.message.includes('network') || this.message.includes('Network')) {
      return 'Network error. Please check your connection.';
    }
    return 'An unexpected error occurred. Please try again.';
  }

  /**
   * Check if error is retryable (network/timeout/server errors)
   */
  isRetryable(): boolean {
    // Retry on network errors and timeouts
    if (!this.status || this.message.includes('timeout') || this.message.includes('network')) {
      return true;
    }
    // Retry on 5xx server errors or 429 (rate limit)
    if (this.status >= 500 || this.status === 429) {
      return true;
    }
    return false;
  }

  /**
   * Convert to plain object for logging
   */
  toJSON(): Record<string, any> {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      statusText: this.statusText,
      url: this.url,
      serviceName: this.serviceName,
      timestamp: this.timestamp.toISOString(),
    };
  }
}

/**
 * Create an ApiError from various error sources
 */
export function createApiError(
  error: any,
  serviceName?: string,
  context?: string
): ApiError {
  // If it's already an ApiError, just return it
  if (error instanceof ApiError) {
    return error;
  }

  // Handle HTTP response errors
  if (error.status && error.statusText) {
    const message = `HTTP ${error.status} ${error.statusText}${context ? ` (${context})` : ''}`;
    return new ApiError(message, error.status, error.statusText, error.url, serviceName);
  }

  // Handle fetch errors (network, timeout, etc.)
  if (error instanceof Error) {
    let message = error.message;
    if (context) {
      message += ` (${context})`;
    }
    return new ApiError(message, undefined, undefined, undefined, serviceName);
  }

  // Handle unknown errors
  const message = `Unknown error${context ? ` (${context})` : ''}: ${String(error)}`;
  return new ApiError(message, undefined, undefined, undefined, serviceName);
}

