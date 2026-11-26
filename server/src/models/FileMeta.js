import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  fileId: { type: String, required: true, unique: true },
  shareId: { type: String, required: true, index: true },
  name: { type: String, required: true },   // sanitized, display only
  ext: String,
  mime: String,
  size: { type: Number, required: true },
  uploadedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true }, // uploadedAt + 60 min
  purgeAt: { type: Date, required: true },   // TTL backstop: expiresAt + tombstone period
  status: { type: String, enum: ['active', 'expired', 'deleted'], default: 'active' },
}, { versionKey: false });
fileSchema.index({ status: 1, expiresAt: 1 });
// TTL cannot delete the physical file, so it only removes metadata long after the worker has run.
fileSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export const FileMeta = mongoose.models.FileMeta || mongoose.model('FileMeta', fileSchema);