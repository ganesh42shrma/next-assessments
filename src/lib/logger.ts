import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define colors for each log level
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

// Tell winston about our colors
winston.addColors(colors);

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Console format with colors
const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...metadata } = info;
    const messageStr = typeof message === 'string' ? message : String(message);
    
    // For API logs, show detailed information
    if (messageStr.includes('API Request') || messageStr.includes('API Response') || messageStr.includes('API Error')) {
      let output = `${timestamp} ${level}: ${messageStr}\n`;
      
      // Show method and pathname
      if (metadata.method && metadata.pathname) {
        output += `  ${metadata.method} ${metadata.pathname}`;
        if (metadata.statusCode) {
          output += ` [${metadata.statusCode}]`;
        }
        if (metadata.duration) {
          output += ` (${metadata.duration})`;
        }
        output += '\n';
      }
      
      // Show user info if available
      if (metadata.userId || metadata.userEmail || metadata.userRole) {
        output += `  User: ${metadata.userEmail || metadata.userId || 'N/A'}`;
        if (metadata.userRole) {
          output += ` (${metadata.userRole})`;
        }
        output += '\n';
      }
      
      // Show request body if available
      if (metadata.requestBody && Object.keys(metadata.requestBody).length > 0) {
        output += `  Request: ${JSON.stringify(metadata.requestBody, null, 2).split('\n').join('\n  ')}\n`;
      }
      
      // Show response body if available
      if (metadata.responseBody && Object.keys(metadata.responseBody).length > 0) {
        const responseStr = JSON.stringify(metadata.responseBody, null, 2);
        // Truncate very long responses
        if (responseStr.length > 500) {
          output += `  Response: ${responseStr.substring(0, 500)}... (truncated)\n`;
        } else {
          output += `  Response: ${responseStr.split('\n').join('\n  ')}\n`;
        }
      }
      
      // Show error if available
      if (metadata.error) {
        const error = metadata.error as any;
        const errorMessage = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
        output += `  Error: ${errorMessage}\n`;
      }
      
      // Show IP and user agent
      if (metadata.ip || metadata.userAgent) {
        if (metadata.ip) output += `  IP: ${metadata.ip}\n`;
        if (metadata.userAgent) output += `  User-Agent: ${metadata.userAgent}\n`;
      }
      
      return output;
    }
    
    // For other logs, show simple format
    const metadataStr = Object.keys(metadata).length > 0 
      ? ` ${JSON.stringify(metadata)}` 
      : '';
    return `${timestamp} ${level}: ${messageStr}${metadataStr}`;
  })
);

// Determine log level based on environment
const level = () => {
  const env = process.env.NODE_ENV || 'development';
  const isDevelopment = env === 'development';
  return isDevelopment ? 'debug' : 'info';
};

// Create logs directory path
const logsDir = path.join(process.cwd(), 'logs');

// Transport for all logs with rotation
const allLogsTransport = new DailyRotateFile({
  filename: path.join(logsDir, 'combined-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  maxSize: '20m',
  maxFiles: '14d',
  format: logFormat,
});

// Transport for error logs with rotation
const errorLogsTransport = new DailyRotateFile({
  level: 'error',
  filename: path.join(logsDir, 'error-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  maxSize: '20m',
  maxFiles: '30d',
  format: logFormat,
});

// Transport for API logs with rotation
const apiLogsTransport = new DailyRotateFile({
  filename: path.join(logsDir, 'api-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  maxSize: '20m',
  maxFiles: '14d',
  format: logFormat,
  level: 'http',
});

// Create the logger
const logger = winston.createLogger({
  level: level(),
  levels,
  format: logFormat,
  transports: [
    allLogsTransport,
    errorLogsTransport,
    apiLogsTransport,
  ],
  exceptionHandlers: [
    new DailyRotateFile({
      filename: path.join(logsDir, 'exceptions-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
    }),
  ],
  rejectionHandlers: [
    new DailyRotateFile({
      filename: path.join(logsDir, 'rejections-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
    }),
  ],
});

// Add console logging for PM2 to capture (both dev and production)
// PM2 captures stdout/stderr, so we need console output
logger.add(
  new winston.transports.Console({
    format: consoleFormat,
    // In production, log http level and above to console (includes API requests)
    // File logs will still capture everything based on level()
    level: process.env.NODE_ENV === 'production' ? 'http' : 'debug',
  })
);

export default logger;

