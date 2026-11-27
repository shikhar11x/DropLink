import http from 'node:http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { config } from './config/index.js';
import { logger } from './config/logger.js';
import { bindStorageGauges } from './config/metrics.js';
import { createApp } from './app.js';
import { createFileStore } from './services/storage.js';
import { createMongoRepo } from './services/repo.mongo.js';
import { createFileService } from './services/fileService.js';
import { startCleanupWorker } from './services/cleanupWorker.js';
import { systemClock } from './services/clock.js';

const store = createFileStore(config.storageDir);
await store.init();
const fileService = createFileService({ repo: createMongoRepo(), store, clock: systemClock, limits: config.limits, logger });
bindStorageGauges(() => fileService.totals().catch(() => ({ files: 0, bytes: 0 })), config.limits.maxStorageBytes);

const server = http.createServer(createApp({ fileService, store, limits: config.limits }));
const io = new Server(server, { cors: { origin: config.clientOrigins } }); // rooms + signaling arrive in a later phase

let worker;
async function connectMongo() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
    logger.info('mongodb connected');
    // Startup cleanup: enforces expiry for anything that lapsed while the server was down.
    worker = startCleanupWorker({ service: fileService, intervalSec: config.cleanupIntervalSec, logger });
  } catch (err) {
    logger.error({ err }, 'mongodb connection failed, retrying in 5s (/readyz reports 503)');
    setTimeout(connectMongo, 5000).unref();
  }
}
connectMongo();

server.listen(config.port, '0.0.0.0', () => logger.info({ port: config.port, storageDir: config.storageDir }, 'droplink server listening'));

const shutdown = (signal) => {
  logger.info({ signal }, 'shutting down');
  worker?.stop();
  io.close();
  server.close(async () => { await mongoose.disconnect(); process.exit(0); });
  setTimeout(() => process.exit(1), 10000).unref();
};
['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));