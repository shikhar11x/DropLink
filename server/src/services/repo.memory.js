// In-memory repository with the same interface as the Mongo one. Used by unit tests only.
export function createMemoryRepo() {
  const shares = new Map();
  const files = new Map();
  const copy = (o) => (o ? { ...o } : null);
  return {
    async createShare(s) { shares.set(s.shareId, { ...s }); },
    async getShare(id) { return copy(shares.get(id)); },
    async countActiveShares(now) { return [...shares.values()].filter((s) => s.endsAt > now).length; },
    async insertFile(f) { files.set(f.fileId, { ...f }); },
    async getFile(id) { return copy(files.get(id)); },
    async listFilesByShare(shareId) { return [...files.values()].filter((f) => f.shareId === shareId).sort((a, b) => a.uploadedAt - b.uploadedAt).map(copy); },
    async countActiveFilesInShare(shareId) { return [...files.values()].filter((f) => f.shareId === shareId && f.status === 'active').length; },
    async setFileStatus(id, status) { const f = files.get(id); if (f) f.status = status; },
    async findActiveExpired(now) { return [...files.values()].filter((f) => f.status === 'active' && f.expiresAt <= now).map(copy); },
    async listActiveFileIds() { return [...files.values()].filter((f) => f.status === 'active').map((f) => f.fileId); },
    async activeTotals() {
      const a = [...files.values()].filter((f) => f.status === 'active');
      return { files: a.length, bytes: a.reduce((s, f) => s + f.size, 0) };
    },
  };
}