import { Router } from 'express';
import mongoose from 'mongoose';
import { register } from '../config/metrics.js';

const router = Router();

router.get('/healthz', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

router.get('/readyz', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({ status: dbReady ? 'ready' : 'not_ready', checks: { mongodb: dbReady ? 'up' : 'down' } });
});

router.get('/metrics', async (_req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

export default router;