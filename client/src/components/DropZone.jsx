import { useRef, useState } from 'react';
import { Upload } from './Icons.jsx';

export default function DropZone({ onFiles, disabled, hint }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const pick = (list) => {
    const files = Array.from(list || []);
    if (files.length) onFiles(files);
  };
  const open = () => !disabled && input.current?.click();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && open()}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) pick(e.dataTransfer.files); }}
      style={{ transform: over ? 'perspective(900px) rotateX(5deg) scale(1.02)' : 'perspective(900px)' }}
      className={`glass relative grid cursor-pointer place-items-center rounded-[2rem] border-2 border-dashed px-6 py-12 text-center transition-all duration-300
        ${over ? 'border-indigo-400 shadow-[0_0_60px_-10px_rgba(99,102,241,.7)]' : 'border-slate-300/70 hover:border-indigo-400/70 dark:border-white/15'}
        ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input ref={input} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      <div className="relative mb-4 grid h-16 w-16 place-items-center rounded-2xl text-white"
        style={{ background: 'linear-gradient(135deg,var(--a),var(--b))', boxShadow: '0 14px 30px -8px rgba(99,102,241,.8)', animation: over ? 'none' : 'floaty 4s ease-in-out infinite' }}>
        {!disabled && <span className="absolute inset-0 rounded-2xl" style={{ animation: 'pulse-ring 2s ease-out infinite' }} />}
        <Upload size={28} />
      </div>
      <p className="text-lg font-semibold">{over ? 'Release to upload' : 'Drop files here or tap to choose'}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{hint}</p>
    </div>
  );
}