import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';
import { createFileStore } from '../services/storage.js';
import { createMemoryRepo } from '../services/repo.memory.js';
import { createFileService } from '../services/fileService.js';
import { sanitizeFilename } from '../services/fileTypes.js';
import { logger } from '../config/logger.js';

const MIN = 60_000;
const baseLimits = {
  fileTtlMinutes: 60, tombstoneHours: 24, maxUploadBytes: 5_000, maxFilesPerShare: 3,
  maxActiveShares: 50, maxStorageBytes: 1_000_000, orphanGraceMs: 0,
  allowedExtensions: ['jpg', 'png', 'pdf', 'txt', 'zip'],
};
const makeClock = () => ({ t: Date.UTC(2026, 0, 1, 10, 0, 0), now() { return this.t; }, advance(min) { this.t += min * MIN; } });
const PHOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);

let dir, store, repo, clock, limits;
const build = (overrides) => {
  const service = createFileService({ repo, store, clock, limits: overrides ?? limits, logger });
  return { service, app: createApp({ fileService: service, store, limits: overrides ?? limits }) };
};
const newShare = async (app) => (await request(app).post('/api/shares')).body;
const up = (app, s, name = 'photo.jpg', buf = PHOTO, token = s.ownerToken) =>
  request(app).post(`/api/shares/${s.shareId}/files`).set('x-owner-token', token ?? '').attach('file', buf, { filename: name });
const dl = (app, s, f) => request(app).get(`/api/shares/${s.shareId}/files/${f.fileId}/download`).buffer().parse((r, cb) => { const c = []; r.on('data', (d) => c.push(d)); r.on('end', () => cb(null, Buffer.concat(c))); });
const onDisk = async () => (await fs.readdir(dir)).filter((n) => n.endsWith('.bin'));

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'droplink-test-'));
  store = createFileStore(dir); await store.init();
  repo = createMemoryRepo(); clock = makeClock(); limits = { ...baseLimits };
});
afterEach(() => fs.rm(dir, { recursive: true, force: true }));

describe('one-hour expiry', () => {
  it('upload a photo and download it immediately', async () => {
    const { app } = build(); const s = await newShare(app);
    const r = await up(app, s); expect(r.status).toBe(201);
    expect(new Date(r.body.expiresAt) - new Date(r.body.uploadedAt)).toBe(60 * MIN);
    expect(r.body.remainingSeconds).toBe(3600);
    const d = await dl(app, s, r.body);
    expect(d.status).toBe(200); expect(d.body.equals(PHOTO)).toBe(true);
    expect(d.headers['content-type']).toContain('image/jpeg');
  });

  it('is still available at 30 and 59:59, gone at exactly 60:00 with HTTP 410', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    clock.advance(30); expect((await dl(app, s, f)).status).toBe(200);
    const info = await request(app).get(`/api/shares/${s.shareId}`);
    expect(info.body.files[0].remainingSeconds).toBe(1800);
    clock.t += 29 * MIN + 59_000; expect((await dl(app, s, f)).status).toBe(200);
    clock.t += 1000; expect((await dl(app, s, f)).status).toBe(410);
  });

  it('deletes the physical file on expiry (lazy path) and never serves it again', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    expect(await onDisk()).toHaveLength(1);
    clock.advance(61);
    expect((await dl(app, s, f)).status).toBe(410);
    expect(await onDisk()).toHaveLength(0);
    expect((await dl(app, s, f)).status).toBe(410);
    expect((await request(app).get(`/api/shares/${s.shareId}`)).body.files[0].status).toBe('expired');
  });

  it('is enforced even when the cleanup worker has not run', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    clock.advance(90);
    expect(await onDisk()).toHaveLength(1);               // still on disk: worker never ran
    expect((await dl(app, s, f)).status).toBe(410);       // but never served
  });

  it('cleanup worker deletes expired files and reports it', async () => {
    const { app, service } = build(); const s = await newShare(app); await up(app, s);
    clock.advance(60);
    const r = await service.cleanup();
    expect(r.expired).toBe(1); expect(await onDisk()).toHaveLength(0);
  });

  it('still enforces expiry after a backend restart (new service instance, same DB and disk)', async () => {
    let { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    clock.advance(20);
    ({ app } = build());                                   // "restart"
    expect((await dl(app, s, f)).status).toBe(200);
    clock.advance(41);
    ({ app } = build());                                   // restart again, past expiry
    expect((await dl(app, s, f)).status).toBe(410);
  });

  it('startup cleanup removes files that expired while the server was down', async () => {
    let { app } = build(); const s = await newShare(app); await up(app, s);
    clock.advance(500);
    const { service } = build();
    expect((await service.cleanup()).expired).toBe(1); expect(await onDisk()).toHaveLength(0);
  });

  it('multiple files expire independently', async () => {
    const { app } = build(); const s = await newShare(app);
    const a = (await up(app, s, 'a.jpg')).body;
    clock.advance(20); const b = (await up(app, s, 'b.jpg')).body;
    clock.advance(40);                                     // t0+60: A expires, B has 20 min left
    expect((await dl(app, s, a)).status).toBe(410); expect((await dl(app, s, b)).status).toBe(200);
    clock.advance(20);                                     // t0+80: B expires
    expect((await dl(app, s, b)).status).toBe(410);
  });

  it('manually deleted files become inaccessible and are removed from disk', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    const r = await request(app).delete(`/api/shares/${s.shareId}/files/${f.fileId}`).set('x-owner-token', s.ownerToken);
    expect(r.status).toBe(204); expect(await onDisk()).toHaveLength(0);
    expect((await dl(app, s, f)).status).toBe(410);
  });

  it('removes orphan files that have no active metadata', async () => {
    const { service } = build();
    await fs.writeFile(path.join(dir, 'a'.repeat(32) + '.bin'), 'x');
    expect((await service.cleanup()).orphans).toBe(1); expect(await onDisk()).toHaveLength(0);
  });

  it('rejects uploads after the share window closes', async () => {
    const { app } = build(); const s = await newShare(app);
    clock.advance(60); expect((await up(app, s)).status).toBe(410);
  });
});

describe('access control', () => {
  it('blocks upload and delete without or with a wrong owner token', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s)).body;
    expect((await up(app, s, 'x.jpg', PHOTO, null)).status).toBe(403);
    expect((await up(app, s, 'x.jpg', PHOTO, 'wrong')).status).toBe(403);
    expect((await request(app).delete(`/api/shares/${s.shareId}/files/${f.fileId}`)).status).toBe(403);
    expect((await dl(app, s, f)).status).toBe(200);
  });

  it('hides files from anyone who lacks the right share id (404, no information leak)', async () => {
    const { app } = build(); const s1 = await newShare(app); const s2 = await newShare(app);
    const f = (await up(app, s1)).body;
    expect((await dl(app, s2, f)).status).toBe(404);
    expect((await dl(app, { shareId: 'A'.repeat(22) }, f)).status).toBe(404);
    expect((await request(app).get(`/api/shares/${'A'.repeat(22)}`)).status).toBe(404);
  });

  it('rejects a path-traversal file id', async () => {
    const { app } = build(); const s = await newShare(app);
    const r = await request(app).get(`/api/shares/${s.shareId}/files/..%2F..%2Fetc%2Fpasswd/download`);
    expect([400, 404]).toContain(r.status);
  });

  it('owner of share A cannot delete files in share B', async () => {
    const { app } = build(); const s1 = await newShare(app); const s2 = await newShare(app);
    const f = (await up(app, s2)).body;
    const r = await request(app).delete(`/api/shares/${s2.shareId}/files/${f.fileId}`).set('x-owner-token', s1.ownerToken);
    expect(r.status).toBe(403);
  });
});

describe('validation and limits', () => {
  it('rejects disallowed types', async () => { const { app } = build(); const s = await newShare(app); expect((await up(app, s, 'virus.exe')).status).toBe(415); });
  it('rejects oversized files with 413 and leaves no temp data', async () => {
    const { app } = build(); const s = await newShare(app);
    expect((await up(app, s, 'big.jpg', Buffer.alloc(6000))).status).toBe(413);
    expect(await fs.readdir(store.tmpDir)).toHaveLength(0); expect(await onDisk()).toHaveLength(0);
  });
  it('enforces max files per share', async () => {
    const { app } = build(); const s = await newShare(app);
    for (let i = 0; i < 3; i++) expect((await up(app, s, `f${i}.jpg`)).status).toBe(201);
    expect((await up(app, s, 'f4.jpg')).status).toBe(409);
  });
  it('enforces total storage cap', async () => {
    limits = { ...baseLimits, maxStorageBytes: 20 }; const { app } = build(); const s = await newShare(app);
    expect((await up(app, s, 'a.jpg')).status).toBe(201); expect((await up(app, s, 'b.jpg')).status).toBe(507);
  });
  it('enforces max active shares', async () => {
    limits = { ...baseLimits, maxActiveShares: 2 }; const { app } = build();
    await newShare(app); await newShare(app);
    expect((await request(app).post('/api/shares')).status).toBe(429);
  });
  it('stores files under random ids, never under the user filename', async () => {
    const { app } = build(); const s = await newShare(app);
    const r = await up(app, s, '../../evil.jpg'); expect(r.status).toBe(201);
    expect(r.body.name).toBe('evil.jpg');
    const names = await onDisk(); expect(names[0]).toMatch(/^[a-f0-9]{32}\.bin$/);
  });
  it('serves non-image files as attachment and ignores inline for them', async () => {
    const { app } = build(); const s = await newShare(app); const f = (await up(app, s, 'a.pdf', Buffer.from('%PDF-1.4'))).body;
    const r = await request(app).get(`/api/shares/${s.shareId}/files/${f.fileId}/download?inline=1`);
    expect(r.headers['content-disposition']).toMatch(/^attachment/);
  });
});

describe('sanitizeFilename', () => {
  it.each([['../../etc/passwd', 'passwd'], ['C:\\x\\y.txt', 'y.txt'], ['.hidden', 'hidden'], ['a<b>c.txt', 'abc.txt'], ['', 'file']])('%s -> %s', (i, o) => expect(sanitizeFilename(i)).toBe(o));
});