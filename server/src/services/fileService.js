import crypto from 'node:crypto';
import { logger as defaultLogger } from '../config/logger.js';
import { MIME_BY_EXT, extOf, sanitizeFilename } from './fileTypes.js';
import { uploadsTotal, filesExpiredTotal, orphansRemovedTotal, cleanupErrorsTotal, downloadRejectedTotal } from '../config/metrics.js';

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

const SHARE_RE = /^[A-Za-z0-9_-]{22}$/;
const FILE_RE = /^[a-f0-9]{32}$/;
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest();

export function createFileService({ repo, store, clock, limits, logger = defaultLogger }) {
  const ttlMs = limits.fileTtlMinutes * 60_000;
  const tombMs = limits.tombstoneHours * 3_600_000;
  const allowedExt = new Set(limits.allowedExtensions.filter((e) => MIME_BY_EXT[e]));

  const view = (f, nowMs) => {
    const status = f.status === 'active' && nowMs >= f.expiresAt.getTime() ? 'expired' : f.status;
    return {
      fileId: f.fileId, name: f.name, size: f.size, mime: f.mime, status,
      uploadedAt: f.uploadedAt.toISOString(), expiresAt: f.expiresAt.toISOString(),
      remainingSeconds: status === 'active' ? Math.ceil((f.expiresAt.getTime() - nowMs) / 1000) : 0,
    };
  };

  async function getShare(shareId) {
    const share = SHARE_RE.test(shareId ?? '') ? await repo.getShare(shareId) : null;
    if (!share) throw new HttpError(404, 'not_found');
    return share;
  }

  async function assertOwner(shareId, token) {
    const share = await getShare(shareId);
    const ok = typeof token === 'string' && token.length > 0 &&
      crypto.timingSafeEqual(sha256(token), Buffer.from(share.ownerTokenHash, 'hex'));
    if (!ok) throw new HttpError(403, 'forbidden');
    return share;
  }

  // Deletes the physical file, then flips the metadata to "expired". If the unlink fails we leave the
  // record active so the worker retries; downloads are still blocked by the timestamp check.
  async function expireFile(file) {
    await store.remove(file.fileId);
    await repo.setFileStatus(file.fileId, 'expired');
    filesExpiredTotal.inc();
    logger.info({ fileId: file.fileId }, 'file expired and deleted');
  }

  return {
    assertOwner,

    async createShare() {
      const now = clock.now();
      if ((await repo.countActiveShares(new Date(now))) >= limits.maxActiveShares) throw new HttpError(429, 'too_many_shares');
      const shareId = crypto.randomBytes(16).toString('base64url');
      const ownerToken = crypto.randomBytes(24).toString('base64url');
      const endsAt = now + 2 * ttlMs;
      await repo.createShare({
        shareId, ownerTokenHash: sha256(ownerToken).toString('hex'),
        createdAt: new Date(now), uploadsCloseAt: new Date(now + ttlMs), endsAt: new Date(endsAt), purgeAt: new Date(endsAt + tombMs),
      });
      return { shareId, ownerToken, uploadsCloseAt: new Date(now + ttlMs).toISOString() };
    },

    async getShareInfo(shareId) {
      const share = await getShare(shareId);
      const now = clock.now();
      const files = (await repo.listFilesByShare(shareId)).map((f) => view(f, now));
      return { shareId, uploadsCloseAt: share.uploadsCloseAt.toISOString(), uploadsOpen: now < share.uploadsCloseAt.getTime(), files };
    },

    async upload(shareId, ownerToken, tmp) {
      try {
        const share = await assertOwner(shareId, ownerToken);
        const now = clock.now();
        if (now >= share.uploadsCloseAt.getTime()) throw new HttpError(410, 'share_closed');
        const name = sanitizeFilename(tmp.originalname);
        const ext = extOf(name);
        if (!allowedExt.has(ext)) throw new HttpError(415, 'type_not_allowed');
        if ((await repo.countActiveFilesInShare(shareId)) >= limits.maxFilesPerShare) throw new HttpError(409, 'too_many_files');
        const { bytes } = await repo.activeTotals();
        if (bytes + tmp.size > limits.maxStorageBytes) throw new HttpError(507, 'storage_full');

        const fileId = crypto.randomBytes(16).toString('hex');
        await store.adopt(tmp.path, fileId);
        const uploadedAt = new Date(clock.now()); // timestamp of the successful upload
        const expiresAt = new Date(uploadedAt.getTime() + ttlMs);
        const doc = { fileId, shareId, name, ext, mime: MIME_BY_EXT[ext], size: tmp.size, uploadedAt, expiresAt,
          purgeAt: new Date(expiresAt.getTime() + tombMs), status: 'active' };
        try { await repo.insertFile(doc); } catch (err) { await store.remove(fileId); throw err; }
        uploadsTotal.inc();
        return view(doc, clock.now());
      } catch (err) {
        await store.discardTmp(tmp.path);
        throw err;
      }
    },

    async download(shareId, fileId) {
      const reject = (status, code) => { downloadRejectedTotal.inc({ reason: code }); return new HttpError(status, code); };
      if (!SHARE_RE.test(shareId ?? '') || !FILE_RE.test(fileId ?? '')) throw reject(404, 'not_found');
      const file = await repo.getFile(fileId);
      if (!file || file.shareId !== shareId) throw reject(404, 'not_found');
      if (file.status === 'deleted') throw reject(410, 'deleted');
      // Expiry is enforced here on every request, whether or not the worker has run yet.
      if (file.status === 'expired' || clock.now() >= file.expiresAt.getTime()) {
        if (file.status === 'active') await expireFile(file).catch((err) => { cleanupErrorsTotal.inc(); logger.error({ err, fileId }, 'lazy expiry failed'); });
        throw reject(410, 'expired');
      }
      if (!(await store.exists(fileId))) { logger.error({ fileId }, 'metadata active but file missing on disk'); throw reject(404, 'file_missing'); }
      return { file, stream: store.openRead(fileId) };
    },

    async remove(shareId, fileId, ownerToken) {
      await assertOwner(shareId, ownerToken);
      const file = FILE_RE.test(fileId ?? '') ? await repo.getFile(fileId) : null;
      if (!file || file.shareId !== shareId) throw new HttpError(404, 'not_found');
      if (file.status === 'active') {
        await store.remove(fileId);
        await repo.setFileStatus(fileId, 'deleted');
        logger.info({ fileId }, 'file deleted by owner');
      }
    },

    async cleanup() {
      const result = { expired: 0, orphans: 0, failed: 0, tmp: 0 };
      for (const f of await repo.findActiveExpired(new Date(clock.now()))) {
        try { await expireFile(f); result.expired++; }
        catch (err) { result.failed++; cleanupErrorsTotal.inc(); logger.error({ err, fileId: f.fileId }, 'expiry cleanup failed'); }
      }
      try {
        const active = new Set(await repo.listActiveFileIds());
        for (const id of await store.listFinal()) {
          if (active.has(id)) continue;
          // Grace period avoids racing an upload that has been moved into place but not yet recorded.
          if ((await store.ageMs(id)) < limits.orphanGraceMs) continue;
          await store.remove(id); result.orphans++; orphansRemovedTotal.inc();
          logger.warn({ fileId: id }, 'orphan file removed');
        }
        result.tmp = await store.sweepTmp(60 * 60_000);
      } catch (err) { result.failed++; cleanupErrorsTotal.inc(); logger.error({ err }, 'orphan sweep failed'); }
      return result;
    },

    totals: () => repo.activeTotals(),
  };
}