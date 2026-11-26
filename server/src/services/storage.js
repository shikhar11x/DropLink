import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';

const ID_RE = /^[a-f0-9]{32}$/;
const FINAL_RE = /^([a-f0-9]{32})\.bin$/;

// Files live at <root>/<random-id>.bin. The user's filename never touches the filesystem path.
export function createFileStore(dir) {
  const root = path.resolve(dir);
  const tmpDir = path.join(root, '.tmp');
  const pathFor = (id) => {
    if (!ID_RE.test(id)) throw new Error('invalid file id');
    return path.join(root, `${id}.bin`);
  };
  const assertTmp = (p) => {
    const resolved = path.resolve(p);
    if (path.dirname(resolved) !== tmpDir) throw new Error('path outside temp directory');
    return resolved;
  };
  const unlinkQuiet = async (p) => {
    try { await fs.unlink(p); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; }
  };
  return {
    root, tmpDir,
    async init() { await fs.mkdir(tmpDir, { recursive: true, mode: 0o700 }); },
    async adopt(tmpPath, id) {
      const src = assertTmp(tmpPath);
      await fs.chmod(src, 0o600).catch(() => {});
      await fs.rename(src, pathFor(id));
    },
    async discardTmp(tmpPath) { try { await unlinkQuiet(assertTmp(tmpPath)); } catch { /* best effort */ } },
    async exists(id) { try { await fs.access(pathFor(id)); return true; } catch { return false; } },
    openRead: (id) => createReadStream(pathFor(id)),
    remove: (id) => unlinkQuiet(pathFor(id)),
    async listFinal() {
      return (await fs.readdir(root)).map((n) => FINAL_RE.exec(n)?.[1]).filter(Boolean);
    },
    async ageMs(id) { return Date.now() - (await fs.stat(pathFor(id))).mtimeMs; },
    async sweepTmp(maxAgeMs) {
      let n = 0;
      for (const name of await fs.readdir(tmpDir)) {
        const p = path.join(tmpDir, name);
        const st = await fs.stat(p).catch(() => null);
        if (st && Date.now() - st.mtimeMs >= maxAgeMs) { await unlinkQuiet(p); n++; }
      }
      return n;
    },
  };
}