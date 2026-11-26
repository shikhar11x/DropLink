import { downloadUrl } from '../services/api.js';
import { formatBytes, formatDuration } from '../services/format.js';

export default function FileRow({ file, remaining, shareId, isOwner, onDelete }) {
  const active = file.status === 'active' && remaining > 0;
  const showImage = active && file.mime.startsWith('image/') && file.mime !== 'image/heic';
  const urgent = active && remaining < 300;
  const statusText = active ? `expires in ${formatDuration(remaining)}` : file.status === 'deleted' ? 'Deleted' : 'Expired';
  return (
    <li className="card flex items-center gap-3 !p-3">
      <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-2xl dark:bg-slate-800">
        {showImage ? <img src={downloadUrl(shareId, file.fileId, true)} alt={file.name} loading="lazy" className="h-full w-full object-cover" /> : '📄'}
      </div>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-medium ${active ? '' : 'text-slate-400 line-through'}`}>{file.name}</p>
        <p className="text-sm text-slate-500">
          {formatBytes(file.size)} · <span className={urgent ? 'font-medium text-amber-600 dark:text-amber-400' : ''}>{statusText}</span>
        </p>
      </div>
      {active && <a href={downloadUrl(shareId, file.fileId)} download={file.name} className="btn btn-primary">Download</a>}
      {active && isOwner && <button onClick={() => onDelete(file)} className="btn btn-danger">Delete</button>}
    </li>
  );
}