/**
 * Logger Utility
 * Provides structured logging with levels and timestamps
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR'
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  data?: any;
  error?: string;
}

/**
 * Logger class
 */
export class Logger {
  private service: string;
  private minLevel: LogLevel = LogLevel.INFO;

  constructor(service: string) {
    this.service = service;
    if (process.env.LOG_LEVEL === 'DEBUG') {
      this.minLevel = LogLevel.DEBUG;
    }
  }

  /**
   * Log at debug level
   */
  debug(message: string, data?: any) {
    this.log(LogLevel.DEBUG, message, data);
  }

  /**
   * Log at info level
   */
  info(message: string, data?: any) {
    this.log(LogLevel.INFO, message, data);
  }

  /**
   * Log at warn level
   */
  warn(message: string, data?: any) {
    this.log(LogLevel.WARN, message, data);
  }

  /**
   * Log at error level
   */
  error(message: string, error?: Error | any, data?: any) {
    const errorString = error instanceof Error ? error.stack : String(error);
    this.log(LogLevel.ERROR, message, data, errorString);
  }

  /**
   * Internal log method
   */
  private log(
    level: LogLevel,
    message: string,
    data?: any,
    errorString?: string
  ) {
    const levelOrder = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    if (levelOrder.indexOf(level) < levelOrder.indexOf(this.minLevel)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.service,
      message
    };

    if (data) entry.data = data;
    if (errorString) entry.error = errorString;

    // Output to console with color
    const color = this.getColorCode(level);
    const reset = '\x1b[0m';
    const timestamp = entry.timestamp;
    const prefix = `${color}[${timestamp}] [${entry.service}] [${level}]${reset}`;

    console.log(prefix, message, data || '', errorString || '');
  }

  /**
   * Get ANSI color code for log level
   */
  private getColorCode(level: LogLevel): string {
    switch (level) {
      case LogLevel.DEBUG:
        return '\x1b[36m'; // Cyan
      case LogLevel.INFO:
        return '\x1b[32m'; // Green
      case LogLevel.WARN:
        return '\x1b[33m'; // Yellow
      case LogLevel.ERROR:
        return '\x1b[31m'; // Red
      default:
        return '\x1b[0m';
    }
  }
}

/**
 * Create logger instance for a service
 */
export function createLogger(service: string): Logger {
  return new Logger(service);
}
