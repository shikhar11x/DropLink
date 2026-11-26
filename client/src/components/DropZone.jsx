import { useRef, useState } from 'react';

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
      className={`grid cursor-pointer place-items-center rounded-3xl border-2 border-dashed p-10 text-center transition
        ${over ? 'scale-[1.01] border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-slate-300 hover:border-indigo-400 dark:border-slate-700'}
        ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input ref={input} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      <div className="mb-2 text-4xl">📤</div>
      <p className="font-medium">Drop files here or tap to choose</p>
      <p className="mt-1 text-sm text-slate-500">{hint}</p>
    </div>
  );
}