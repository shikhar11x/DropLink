import path from 'node:path';

// The server decides Content-Type from the extension. The client-supplied MIME type is never trusted.
export const MIME_BY_EXT = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', heic: 'image/heic',
  mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  pdf: 'application/pdf', txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
};
// Only these may be displayed inline in the browser. SVG/HTML are deliberately excluded (script risk).
export const INLINE_SAFE = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

export function sanitizeFilename(name) {
  const base = String(name ?? '').replace(/\\/g, '/').split('/').pop();
  const clean = base.normalize('NFKC').replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').replace(/^\.+/, '').trim().slice(0, 150);
  return clean || 'file';
}
export const extOf = (name) => path.extname(name).slice(1).toLowerCase();