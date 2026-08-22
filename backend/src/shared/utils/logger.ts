type LogLevel = 'error' | 'warn' | 'info' | 'debug';

const levels: Record<LogLevel, number> = { error: 0, warn: 1, info: 2, debug: 3 };

const envLevel = process.env.LOG_LEVEL as LogLevel | undefined;
const currentLevel =
  envLevel && envLevel in levels ? levels[envLevel] : levels.info;

function log(level: LogLevel, ...args: unknown[]): void {
  if (levels[level] <= currentLevel) {
    const timestamp = new Date().toISOString();
    const method = level === 'debug' ? 'log' : level;
    console[method](`[${timestamp}] [${level.toUpperCase()}]`, ...args);
  }
}

export const logger = {
  error: (...args: unknown[]) => log('error', ...args),
  warn: (...args: unknown[]) => log('warn', ...args),
  info: (...args: unknown[]) => log('info', ...args),
  debug: (...args: unknown[]) => log('debug', ...args),
};
