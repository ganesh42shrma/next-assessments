import type { Logger } from 'winston';

type Meta = Record<string, unknown>;
type LogLevel = 'error' | 'warn' | 'info' | 'http' | 'debug';

let cachedLogger: Logger | null = null;

const isServer = () => typeof window === 'undefined';

const getServerLogger = (): Logger | null => {
  if (!isServer()) {
    return null;
  }

  if (cachedLogger) {
    return cachedLogger;
  }

  const { default: serverLogger } = require('./logger') as { default: Logger };

  cachedLogger = serverLogger;

  return cachedLogger;
};

const logWithLevel = (level: LogLevel, message: string, meta?: Meta) => {
  const serverLogger = getServerLogger();

  if (serverLogger) {
    serverLogger.log(level, message, meta);
    return;
  }

  // In the browser, we no-op in production and fall back to console in dev
  if (process.env.NODE_ENV !== 'production') {
    const consoleMap: Record<LogLevel, (...args: any[]) => void> = {
      error: console.error,
      warn: console.warn,
      info: console.info,
      http: console.log,
      debug: console.debug,
    };
    
    const consoleFn = consoleMap[level] ?? console.log;

    if (meta) {
      consoleFn(message, meta);
    } else {
      consoleFn(message);
    }
  }
};

export const logInfo = (message: string, meta?: Meta) => logWithLevel('info', message, meta);

export const logWarn = (message: string, meta?: Meta) => logWithLevel('warn', message, meta);

export const logError = (message: string, meta?: Meta) => logWithLevel('error', message, meta);

export const logDebug = (message: string, meta?: Meta) => logWithLevel('debug', message, meta);

export const logHttp = (message: string, meta?: Meta) => logWithLevel('http', message, meta);

