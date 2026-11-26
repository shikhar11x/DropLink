import { downloadUrl } from '../services/api.js';
import { formatBytes, formatDuration } from '../services/format.js';
import { FileIcon, Download, Trash } from './Icons.jsx';

const C = 2 * Math.PI * 17;

function Ring({ fraction, remaining, active }) {
  const color = !active ? '#94a3b8' : remaining < 60 ? '#f43f5e' : remaining < 300 ? '#f59e0b' : '#6366f1';
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="3.5" />
      <circle cx="20" cy="20" r="17" fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - (active ? fraction : 0))} style={{ transition: 'stroke-dashoffset 1s linear, stroke .4s' }} />
    </svg>
  );
}

export default function FileRow({ file, remaining, shareId, isOwner, onDelete }) {
  const active = file.status === 'active' && remaining > 0;
  const showImage = active && file.mime.startsWith('image/') && file.mime !== 'image/heic';
  const total = Math.max(1, (Date.parse(file.expiresAt) - Date.parse(file.uploadedAt)) / 1000);
  const status = active ? `Expires in ${formatDuration(remaining)}` : file.status === 'deleted' ? 'Deleted' : 'Expired';
  return (
    <li className={`card rise flex items-center gap-3 !p-3 transition ${active ? 'hover:-translate-y-0.5' : 'opacity-60 grayscale'}`}>
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-500/15 to-fuchsia-500/15 text-indigo-500">
        {showImage ? <img src={downloadUrl(shareId, file.fileId, true)} alt={file.name} loading="lazy" className="h-full w-full object-cover" /> : <FileIcon size={24} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-medium ${active ? '' : 'line-through'}`}>{file.name}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{formatBytes(file.size)} · {status}</p>
      </div>
      <Ring fraction={remaining / total} remaining={remaining} active={active} />
      {active && (
        <a href={downloadUrl(shareId, file.fileId)} download={file.name} className="btn btn-primary" aria-label={`Download ${file.name}`}>
          <Download size={16} /><span className="hidden sm:inline">Download</span>
        </a>
      )}
      {active && isOwner && (
        <button onClick={() => onDelete(file)} className="btn btn-danger !px-2.5" aria-label={`Delete ${file.name}`}><Trash size={16} /></button>
      )}
    </li>
  );
}