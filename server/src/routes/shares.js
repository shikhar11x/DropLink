import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import { INLINE_SAFE } from '../services/fileTypes.js';
import { HttpError } from '../services/fileService.js';

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const tokenOf = (req) => req.get('x-owner-token');

export function createSharesRouter({ service, store, limits, logger }) {
  const router = Router();
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, store.tmpDir),
      filename: (_req, _file, cb) => cb(null, `${crypto.randomBytes(16).toString('hex')}.part`),
    }),
    limits: { fileSize: limits.maxUploadBytes, files: 1 },
  });

  router.post('/', wrap(async (_req, res) => res.status(201).json(await service.createShare())));

  router.get('/:shareId', wrap(async (req, res) => {
    res.set('Cache-Control', 'no-store').json(await service.getShareInfo(req.params.shareId));
  }));

  // Authorize BEFORE multer touches the disk, so unauthenticated clients cannot make us store data.
  router.post('/:shareId/files',
    wrap(async (req, _res, next) => { await service.assertOwner(req.params.shareId, tokenOf(req)); next(); }),
    upload.single('file'),
    wrap(async (req, res) => {
      if (!req.file) throw new HttpError(400, 'no_file');
      res.status(201).json(await service.upload(req.params.shareId, tokenOf(req), req.file));
    }));

  router.get('/:shareId/files/:fileId/download', wrap(async (req, res) => {
    const { file, stream } = await service.download(req.params.shareId, req.params.fileId);
    const inline = req.query.inline === '1' && INLINE_SAFE.has(file.mime);
    const ascii = file.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    res.set({
      'Content-Type': file.mime,
      'Content-Length': String(file.size),
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      'Content-Security-Policy': "sandbox; default-src 'none'",
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    stream.on('error', (err) => { logger.error({ err }, 'stream error'); res.destroy(err); });
    stream.pipe(res);
  }));

  router.delete('/:shareId/files/:fileId', wrap(async (req, res) => {
    await service.remove(req.params.shareId, req.params.fileId, tokenOf(req));
    res.status(204).end();
  }));

  return router;
}