const apiOrigin = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');

if (!apiOrigin) {
  throw new Error(
    'VITE_API_URL is missing. Set it to your backend URL in Vercel, or copy client/.env.example to client/.env.local for local development.',
  );
}

const BASE = `${apiOrigin}/api/shares`;

const MESSAGES = {
  forbidden: 'You are not allowed to do that',
  not_found: 'Link not found',
  type_not_allowed: "This file type isn't allowed",
  file_too_large: 'File is too large',
  too_many_files: 'Too many files in this link',
  storage_full: 'Server storage is full, try later',
  share_closed: 'Upload window for this link is closed',
  too_many_shares: 'Too many active links, try again later',
  network_error: 'Cannot reach the server',
  cancelled: 'Cancelled',
};
export const errorText = (code) => MESSAGES[code] || 'Something went wrong';

async function parse(res) {
  if (res.ok) return res.status === 204 ? null : res.json();
  let code = 'error';
  try { code = (await res.json()).error; } catch { /* non-JSON error body */ }
  throw Object.assign(new Error(code), { code, status: res.status });
}

export const createShare = () => fetch(BASE, { method: 'POST' }).then(parse);
export const getShare = (id) => fetch(`${BASE}/${id}`, { cache: 'no-store' }).then(parse);
export const deleteFile = (id, fileId, token) =>
  fetch(`${BASE}/${id}/files/${fileId}`, { method: 'DELETE', headers: { 'x-owner-token': token } }).then(parse);
export const downloadUrl = (id, fileId, inline = false) =>
  `${BASE}/${id}/files/${fileId}/download${inline ? '?inline=1' : ''}`;

// XMLHttpRequest, because fetch cannot report upload progress.
export function uploadFile(id, token, file, onProgress) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise((resolve, reject) => {
    xhr.open('POST', `${BASE}/${id}/files`);
    xhr.setRequestHeader('x-owner-token', token);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let body = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* empty body */ }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(body);
      reject(Object.assign(new Error(body.error || 'upload_failed'), { code: body.error, status: xhr.status }));
    };
    xhr.onerror = () => reject(Object.assign(new Error('network_error'), { code: 'network_error' }));
    xhr.onabort = () => reject(Object.assign(new Error('cancelled'), { code: 'cancelled' }));
    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}