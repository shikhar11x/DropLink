import { Share } from '../models/Share.js';
import { FileMeta } from '../models/FileMeta.js';

const clean = (d) => { if (!d) return null; const { _id, ...rest } = d; return rest; };

export function createMongoRepo() {
  return {
    createShare: (s) => Share.create(s),
    async getShare(id) { return clean(await Share.findOne({ shareId: id }).lean()); },
    countActiveShares: (now) => Share.countDocuments({ endsAt: { $gt: now } }),
    insertFile: (f) => FileMeta.create(f),
    async getFile(id) { return clean(await FileMeta.findOne({ fileId: id }).lean()); },
    async listFilesByShare(shareId) { return (await FileMeta.find({ shareId }).sort({ uploadedAt: 1 }).lean()).map(clean); },
    countActiveFilesInShare: (shareId) => FileMeta.countDocuments({ shareId, status: 'active' }),
    async setFileStatus(id, status) { await FileMeta.updateOne({ fileId: id }, { $set: { status } }); },
    async findActiveExpired(now) { return (await FileMeta.find({ status: 'active', expiresAt: { $lte: now } }).lean()).map(clean); },
    async listActiveFileIds() { return (await FileMeta.find({ status: 'active' }, { fileId: 1 }).lean()).map((f) => f.fileId); },
    async activeTotals() {
      const [r] = await FileMeta.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, files: { $sum: 1 }, bytes: { $sum: '$size' } } }]);
      return { files: r?.files ?? 0, bytes: r?.bytes ?? 0 };
    },
  };
}