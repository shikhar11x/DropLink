import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { createShare, errorText } from '../services/api.js';

const extractShareId = (text) =>
  (text.match(/\/s\/([A-Za-z0-9_-]{22})/) || text.trim().match(/^([A-Za-z0-9_-]{22})$/))?.[1];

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
    <main className="mx-auto max-w-2xl px-4 py-8">
      <header className="flex items-center justify-between">
        <span className="text-xl font-semibold tracking-tight">Drop<span className="text-indigo-500">Link</span></span>
        <ThemeToggle />
      </header>

      <section className="py-14 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Send files to any device, instantly</h1>
        <p className="mx-auto mt-4 max-w-md text-slate-500">
          Make a link, scan the QR code on your phone or laptop, download. No sign-up. Files are deleted from the server after 1 hour.
        </p>
        <button onClick={create} disabled={busy} className="btn btn-primary mt-8 !px-6 !py-3 text-base disabled:opacity-60">
          {busy ? 'Creating…' : 'Create sharing link'}
        </button>
        {err && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{err}</p>}
      </section>

      <form onSubmit={join} className="card flex flex-col gap-3 sm:flex-row">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Have a link or code? Paste it here"
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
        />
        <button className="btn">Open</button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Link Share stores your files on this server for 1 hour (it is not peer-to-peer). Copies that people already downloaded cannot be deleted remotely.
      </p>
    </main>
  );
}