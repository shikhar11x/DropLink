import mongoose from 'mongoose';

const shareSchema = new mongoose.Schema({
  shareId: { type: String, required: true, unique: true },
  ownerTokenHash: { type: String, required: true },
  createdAt: { type: Date, required: true },
  uploadsCloseAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },   // last possible file expiry
  purgeAt: { type: Date, required: true },  // TTL index deletes the document here
}, { versionKey: false });
shareSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export const Share = mongoose.models.Share || mongoose.model('Share', shareSchema);