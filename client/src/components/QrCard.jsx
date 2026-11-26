import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import Tilt from './Tilt.jsx';
import { Copy, Check } from './Icons.jsx';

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
    <Tilt max={6} className="rise">
      <div className="card p3d flex flex-col items-center gap-6 sm:flex-row">
        <div className="relative" style={{ transform: 'translateZ(40px)' }}>
          <div className="absolute -inset-3 rounded-3xl opacity-60 blur-2xl" style={{ background: 'linear-gradient(135deg,var(--a),var(--b))' }} />
          <div className="relative rounded-2xl bg-white p-2.5 shadow-xl">
            {src ? <img src={src} alt="QR code for this link" width="160" height="160" /> : <div className="h-40 w-40 animate-pulse rounded-lg bg-slate-100" />}
          </div>
        </div>
        <div className="w-full min-w-0 flex-1 space-y-3" style={{ transform: 'translateZ(20px)' }}>
          <p className="text-lg font-semibold">Scan or share this link</p>
          <p className="break-all rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--glass)', border: '1px solid var(--stroke)' }}>{url}</p>
          <button onClick={copy} className="btn btn-primary">
            {copied ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy link</>}
          </button>
          {isLocalHost && (
            <label className="block text-xs text-slate-500 dark:text-slate-400">
              You opened this on localhost, which phones cannot reach. Enter your PC's address (e.g. http://192.168.1.5:5173):
              <input
                value={base}
                onChange={(e) => { setBase(e.target.value); try { localStorage.setItem('droplink:base', e.target.value); } catch { /* ignore */ } }}
                className="input mt-1"
              />
            </label>
          )}
        </div>
      </div>
    </Tilt>
  );
}