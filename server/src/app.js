import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import pinoHttp from 'pino-http';
import { config } from './config/index.js';
import { logger } from './config/logger.js';
import { httpRequestDuration } from './config/metrics.js';
import healthRoutes from './routes/health.js';
import { createSharesRouter } from './routes/shares.js';
import { HttpError } from './services/fileService.js';

export function createApp({ fileService, store, limits = config.limits } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins, methods: ['GET', 'POST', 'DELETE'], allowedHeaders: ['Content-Type', 'x-owner-token'], exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '10kb' }));
  app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => ['/healthz', '/readyz', '/metrics'].includes(req.url) } }));

  app.use((req, res, next) => {
    const end = httpRequestDuration.startTimer();
    res.on('finish', () => end({ method: req.method, route: req.route?.path || 'unmatched', status: res.statusCode }));
    next();
  });

  app.use(healthRoutes);
  app.use('/api', rateLimit({ windowMs: config.rateLimit.windowMs, limit: config.rateLimit.max, standardHeaders: true, legacyHeaders: false }));
  if (fileService) app.use('/api/shares', createSharesRouter({ service: fileService, store, limits, logger }));

  app.use((_req, res) => res.status(404).json({ error: 'not_found' }));
  app.use((err, _req, res, _next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.code });
    if (err?.name === 'MulterError') return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : 'bad_upload' });
    logger.error({ err }, 'unhandled error');
    res.status(500).json({ error: 'internal_error' });
  });
  return app;
}