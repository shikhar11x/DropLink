import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Footer from '../components/Footer.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import Tilt from '../components/Tilt.jsx';
import { LinkIcon, Scan, Timer, Shield, FileIcon } from '../components/Icons.jsx';
import { createShare, errorText } from '../services/api.js';

const extractShareId = (text) =>
  (text.match(/\/s\/([A-Za-z0-9_-]{22})/) || text.trim().match(/^([A-Za-z0-9_-]{22})$/))?.[1];

const FEATURES = [
  { Icon: Scan, title: 'Scan and receive', text: 'Open the QR code on any phone or laptop. No app and no account needed.' },
  { Icon: Timer, title: 'Deleted after 1 hour', text: 'Every file is removed from the server 60 minutes after it was uploaded.' },
  { Icon: Shield, title: 'Private by link', text: 'Only people who have your link can download, and you can delete any time.' },
];

const Layer = ({ z, delay, className, children }) => (
  <div className={`absolute ${className}`} style={{ transform: `translateZ(${z}px)` }}>
    <div className="glass floaty rounded-2xl p-4" style={{ '--d': delay }}>{children}</div>
  </div>
);

export default function Home() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [code, setCode] = useState('');

  async function create() {
    setBusy(true); setErr('');
    try {
      const s = await createShare();
      try { localStorage.setItem(`droplink:owner:${s.shareId}`, s.ownerToken); } catch { /* ignore */ }
      nav(`/s/${s.shareId}`);
    } catch (e) {
      setErr(errorText(e.code || 'network_error'));
      setBusy(false);
    }
  }

  function join(e) {
    e.preventDefault();
    const id = extractShareId(code);
    if (!id) return setErr('Paste a valid DropLink link or code');
    nav(`/s/${id}`);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-6">
        <header className="rise flex items-center justify-between"><Brand /><ThemeToggle /></header>

        <section className="grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
          <div className="rise text-center lg:text-left" style={{ '--d': '80ms' }}>
            <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Free, no sign-up, auto-deletes in 1 hour
            </span>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Move files between <span className="text-gradient">any devices</span>, instantly.
            </h1>
            <p className="mx-auto mt-5 max-w-md text-lg text-slate-500 dark:text-slate-400 lg:mx-0">
              Create a link, scan the QR code on your phone or laptop, and download. Nothing to install.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 lg:items-start">
              <button onClick={create} disabled={busy} className="btn btn-primary !px-7 !py-3.5 text-base disabled:opacity-60">
                <LinkIcon size={18} /> {busy ? 'Creating…' : 'Create sharing link'}
              </button>
              {err && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{err}</p>}
            </div>
          </div>

          <div className="rise hidden sm:block" style={{ '--d': '200ms' }} aria-hidden="true">
            <Tilt max={12} className="mx-auto h-72 w-full max-w-md">
              <div className="p3d relative h-full w-full">
                <Layer z={10} delay="0s" className="left-0 top-2 w-64">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/15 text-indigo-500"><FileIcon size={20} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">holiday-photo.jpg</p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-300/40"><div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg,var(--a),var(--b))', animation: 'fill 3.2s ease-in-out infinite alternate' }} /></div>
                    </div>
                  </div>
                </Layer>
                <Layer z={70} delay="-2s" className="right-0 top-28 w-44">
                  <div className="flex items-center gap-3 text-indigo-500"><Scan size={30} /><p className="text-sm font-medium text-slate-700 dark:text-slate-200">Scan to receive</p></div>
                </Layer>
                <Layer z={120} delay="-4s" className="bottom-0 left-8 w-56">
                  <div className="flex items-center gap-3 text-emerald-500"><Timer size={26} /><p className="text-sm font-medium text-slate-700 dark:text-slate-200">Deleted after 1 hour</p></div>
                </Layer>
              </div>
            </Tilt>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ Icon, title, text }, i) => (
            <div key={title} className="rise" style={{ '--d': `${300 + i * 90}ms` }}>
              <Tilt max={6}>
                <div className="card p3d h-full">
                  <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: 'linear-gradient(135deg,var(--a),var(--b))', transform: 'translateZ(30px)', boxShadow: '0 10px 24px -8px rgba(99,102,241,.8)' }}><Icon size={22} /></div>
                  <h3 className="font-semibold" style={{ transform: 'translateZ(16px)' }}>{title}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{text}</p>
                </div>
              </Tilt>
            </div>
          ))}
        </section>

        <form onSubmit={join} className="card rise mx-auto mt-10 flex max-w-xl flex-col gap-3 sm:flex-row" style={{ '--d': '600ms' }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Have a link or code? Paste it here" className="input" />
          <button className="btn">Open</button>
        </form>

        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-slate-500 dark:text-slate-400">
          Link Share keeps your files on this server for 1 hour (it is not peer-to-peer). Copies that people already downloaded cannot be deleted remotely.
        </p>
      </main>
      <div className="mx-auto w-full max-w-5xl px-4 pb-8">
        <Footer />
      </div>
    </div>
  );
}