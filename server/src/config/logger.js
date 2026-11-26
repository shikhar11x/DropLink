import pino from 'pino';
import { config } from './index.js';

export const logger = pino({
  level: process.env.NODE_ENV === 'test' ? 'silent' : config.logLevel,
  base: { service: 'droplink-server' },
  redact: ['req.headers.authorization', 'req.headers.cookie', 'req.headers["x-owner-token"]', '*.turnCredential'],
});