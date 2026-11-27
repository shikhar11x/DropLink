import 'dotenv/config';
import path from 'node:path';

const int = (v, d) => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};
const list = (v, d) => (v ?? d).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const origins = (v) => (v ?? '').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
const defaultClientOrigins = ['http://localhost:5173', 'https://droplink11x.vercel.app'];

export const config = Object.freeze({
  env: process.env.NODE_ENV || 'development',
  port: int(process.env.PORT, 4000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/droplink',
  clientOrigins: [...new Set([...defaultClientOrigins, ...origins(process.env.CLIENT_ORIGIN)])],
  logLevel: process.env.LOG_LEVEL || 'info',
  rateLimit: {
    windowMs: int(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    max: int(process.env.RATE_LIMIT_MAX, 300),
  },
  storageDir: path.resolve(process.env.STORAGE_DIR || './data/files'),
  cleanupIntervalSec: int(process.env.CLEANUP_INTERVAL_SEC, 30),
  limits: {
    fileTtlMinutes: int(process.env.FILE_TTL_MINUTES, 60),
    tombstoneHours: int(process.env.TOMBSTONE_HOURS, 24),
    maxUploadBytes: int(process.env.MAX_UPLOAD_MB, 100) * 1024 * 1024,
    maxFilesPerShare: int(process.env.MAX_FILES_PER_SHARE, 20),
    maxActiveShares: int(process.env.MAX_ACTIVE_SHARES, 200),
    maxStorageBytes: int(process.env.MAX_STORAGE_MB, 2048) * 1024 * 1024,
    allowedExtensions: list(process.env.ALLOWED_EXTENSIONS, 'jpg,jpeg,png,gif,webp,heic,mp4,mov,webm,pdf,txt,doc,docx,xls,xlsx,ppt,pptx,zip'),
    orphanGraceMs: 5 * 60 * 1000,
  },
  ice: {
    stunUrls: list(process.env.STUN_URLS, 'stun:stun.l.google.com:19302'),
    turnUrls: list(process.env.TURN_URLS, ''),
    turnUsername: process.env.TURN_USERNAME || '',
    turnCredential: process.env.TURN_CREDENTIAL || '',
  },
});