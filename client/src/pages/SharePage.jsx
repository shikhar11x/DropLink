import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Footer from '../components/Footer.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import DropZone from '../components/DropZone.jsx';
import QrCard from '../components/QrCard.jsx';
import FileRow from '../components/FileRow.jsx';
import { useShare, useTick } from '../hooks/useShare.js';
import { uploadFile, deleteFile, errorText } from '../services/api.js';

// Defined at module level on purpose: a component defined inside SharePage would remount every second.
function Shell({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 py-8">
        <header className="rise flex items-center justify-between">
          <Brand />
          <ThemeToggle />
        </header>
        {children}
      </main>
      <div className="mx-auto w-full max-w-2xl px-4 pb-8">
        <Footer />
      </div>
    </div>
  );
}

export default function SharePage() {
  const { shareId } = useParams();
  const { share, fetchedAt, error, reload } = useShare(shareId);
  const now = useTick();
  const token = useMemo(() => {
    try { return localStorage.getItem(`droplink:owner:${shareId}`) || ''; } catch { return ''; }
  }, [shareId]);
  const isOwner = Boolean(token);
  const [uploads, setUploads] = useState([]);
  const [notice, setNotice] = useState('');
  const idRef = useRef(0);
  const aborts = useRef({});
  const cancelled = useRef(new Set());
  const reloading = useRef(false);

  const remainingOf = (f) => (f.status === 'active' ? Math.max(0, f.remainingSeconds - (now - fetchedAt) / 1000) : 0);
  const patch = (id, p) => setUploads((u) => u.map((x) => (x.id === id ? { ...x, ...p } : x)));

  // When a countdown reaches zero locally, ask the server for the authoritative status.
  useEffect(() => {
    if (!share || reloading.current) return;
    if (share.files.some((f) => f.status === 'active' && remainingOf(f) <= 0)) {
      reloading.current = true;
      reload().finally(() => { reloading.current = false; });
    }
  });

  async function handleFiles(files) {
    setNotice('');
    const items = files.map((file) => ({ id: ++idRef.current, file, name: file.name, progress: 0, error: '' }));
    setUploads((u) => [...u, ...items]);
    for (const it of items) { // sequential: gentle on the server and on phone memory
      if (cancelled.current.has(it.id)) continue;
      const { promise, abort } = uploadFile(shareId, token, it.file, (p) => patch(it.id, { progress: p }));
      aborts.current[it.id] = abort;
      try {
        await promise;
        setUploads((u) => u.filter((x) => x.id !== it.id));
        await reload();
      } catch (e) {
        patch(it.id, { error: errorText(e.code || 'network_error') });
      } finally {
        delete aborts.current[it.id];
      }
    }
  }

  const cancel = (id) => {
    if (aborts.current[id]) aborts.current[id]();
    else { cancelled.current.add(id); patch(id, { error: 'Cancelled' }); }
  };

  async function remove(file) {
    if (!window.confirm(`Delete "${file.name}" now? Anyone with the link loses access.`)) return;
    try { await deleteFile(shareId, file.fileId, token); await reload(); } catch (e) { setNotice(errorText(e.code)); }
  }

  if (error === 'not_found') {
    return <Shell><div className="card text-center"><p className="text-lg font-medium">This link doesn't exist</p><p className="mt-1 text-slate-500">It may have been removed or never existed.</p><Link to="/" className="btn btn-primary mt-4">Create a new link</Link></div></Shell>;
  }
  if (!share) return <Shell><p className="text-center text-slate-500">{error === 'network' ? 'Cannot reach the server.' : 'Loading…'}</p></Shell>;

  const anyActive = share.files.some((f) => f.status === 'active' && remainingOf(f) > 0);
  const allGone = share.files.length > 0 && !anyActive;
  const closeTime = new Date(share.uploadsCloseAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Shell>
      {isOwner && (anyActive || share.uploadsOpen) && <QrCard shareId={shareId} />}

      {isOwner && (
        <>
          <DropZone
            onFiles={handleFiles}
            disabled={!share.uploadsOpen}
            hint={share.uploadsOpen ? `Uploads open until ${closeTime}. Each file lives for 1 hour after upload.` : 'The upload window for this link has closed.'}
          />
          {uploads.length > 0 && (
            <ul className="space-y-2">
              {uploads.map((u) => (
                <li key={u.id} className="card !p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate">{u.name}</span>
                    {u.error
                      ? <button onClick={() => setUploads((x) => x.filter((i) => i.id !== u.id))} className="btn !py-1">Dismiss</button>
                      : <button onClick={() => cancel(u.id)} className="btn !py-1">Cancel</button>}
                  </div>
                  {u.error
                    ? <p className="mt-1 text-red-600 dark:text-red-400">{u.error}</p>
                    : <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"><div className="h-full bg-indigo-500 transition-all" style={{ width: `${Math.round(u.progress * 100)}%` }} /></div>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {notice && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{notice}</p>}
      {allGone && <div className="card text-center text-slate-500">All files in this link have expired. The server copies are deleted.</div>}

      {share.files.length === 0
        ? <p className="py-6 text-center text-slate-500">{isOwner ? 'No files yet. Add some above.' : 'Nothing has been shared yet. Check back shortly.'}</p>
        : <ul className="space-y-2">{share.files.map((f) => <FileRow key={f.fileId} file={f} remaining={remainingOf(f)} shareId={shareId} isOwner={isOwner} onDelete={remove} />)}</ul>}

      <p className="pt-2 text-center text-xs text-slate-500">
        Files are removed from the server 1 hour after upload. Copies already downloaded stay on the downloader's device.
      </p>
    </Shell>
  );
}