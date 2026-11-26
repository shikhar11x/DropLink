import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

export default function QrCard({ shareId }) {
  const [base, setBase] = useState(() => {
    try { return (isLocalHost && localStorage.getItem('droplink:base')) || window.location.origin; } catch { return window.location.origin; }
  });
  const [src, setSrc] = useState('');
  const [copied, setCopied] = useState(false);
  const url = `${base.replace(/\/$/, '')}/s/${shareId}`;

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 240 }).then(setSrc).catch(() => setSrc(''));
  }, [url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch { // clipboard API needs https or localhost; fall back for plain-http LAN use
      const t = document.createElement('textarea');
      t.value = url; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="card flex flex-col items-center gap-4 sm:flex-row">
      <div className="rounded-2xl bg-white p-2">
        {src ? <img src={src} alt="QR code for this link" width="160" height="160" /> : <div className="h-40 w-40" />}
      </div>
      <div className="w-full min-w-0 flex-1 space-y-3">
        <p className="font-medium">Scan or share this link</p>
        <p className="break-all rounded-xl bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800">{url}</p>
        <button onClick={copy} className="btn btn-primary">{copied ? 'Copied ✓' : 'Copy link'}</button>
        {isLocalHost && (
          <label className="block text-xs text-slate-500">
            You opened this on localhost, which phones cannot reach. Enter your PC's address (e.g. http://192.168.1.5:5173):
            <input
              value={base}
              onChange={(e) => { setBase(e.target.value); try { localStorage.setItem('droplink:base', e.target.value); } catch { /* ignore */ } }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700"
            />
          </label>
        )}
      </div>
    </div>
  );
}