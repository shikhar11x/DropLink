const PROFILE_URL = 'https://github.com/shikhar11x';
const AVATAR_URL = 'https://avatars.githubusercontent.com/u/142872564?v=4';

export default function Footer() {
  return (
    <footer className="relative isolate overflow-hidden rounded-3xl border border-slate-200/80 bg-white/60 px-5 py-4 shadow-lg shadow-indigo-950/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/45 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-44 w-44 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <a
            href={PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Shikhar Bajpai on GitHub"
            className="group shrink-0 rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 p-[2px] shadow-lg shadow-indigo-500/20 transition-transform duration-300 hover:scale-105"
          >
            <img
              src={AVATAR_URL}
              alt="Shikhar Bajpai"
              width="56"
              height="56"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border-2 border-white object-cover dark:border-slate-950"
            />
          </a>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Crafted by</p>
            <p className="mt-0.5 font-semibold tracking-tight">Shikhar Bajpai</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Building things worth sharing.</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <a
            href={PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 py-1.5 pl-2 pr-3 text-sm font-medium transition hover:border-indigo-400/60 hover:bg-indigo-50/80 dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-500/10"
          >
            <span className="grid h-7 w-7 place-items-center rounded-full bg-slate-900 text-[10px] font-bold tracking-tight text-white dark:bg-white dark:text-slate-900">GH</span>
            <span>GitHub</span>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-500">
              <path d="M5 11 11 5M5.5 5H11v5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">© {new Date().getFullYear()} DropLink</span>
        </div>
      </div>
    </footer>
  );
}
