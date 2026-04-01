const baseButton =
  'inline-flex items-center justify-center font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70';

export const buttonStyles = {
  primaryMd: `${baseButton} rounded-xl px-4 py-2 text-sm text-white shadow-sm shadow-indigo-500/30 bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-500 hover:to-indigo-500 active:translate-y-px focus-visible:ring-indigo-300 disabled:bg-indigo-300 disabled:shadow-none`,
  secondaryMd: `${baseButton} rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm shadow-slate-300/30 hover:bg-slate-50 hover:text-slate-800 active:translate-y-px focus-visible:ring-slate-300 disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none`,
  dangerMd: `${baseButton} rounded-xl px-4 py-2 text-sm text-white bg-gradient-to-b from-red-500 to-red-600 shadow-sm shadow-red-500/30 hover:from-red-500 hover:to-red-500 active:translate-y-px focus-visible:ring-red-200 disabled:from-red-300 disabled:to-red-300 disabled:shadow-none`,
  dangerSm: `${baseButton} rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 focus-visible:ring-red-200 disabled:border-red-100 disabled:text-red-300`,
  primarySm: `${baseButton} rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 focus-visible:ring-indigo-300 disabled:border-indigo-300 disabled:bg-indigo-300`,
  secondarySm: `${baseButton} rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 focus-visible:ring-indigo-200 disabled:border-indigo-100 disabled:text-indigo-400`,
} as const;

export const surfaceStyles = {
  authCard:
    'relative overflow-hidden rounded-2xl border border-white/70 bg-white/90 p-6 shadow-[0_20px_60px_-28px_rgba(15,23,42,0.45)] backdrop-blur-xl sm:p-8',
  appBar:
    'sticky top-0 z-20 border-b border-white/70 bg-white/75 backdrop-blur-xl shadow-[0_10px_32px_-20px_rgba(15,23,42,0.45)]',
  contentCard:
    'rounded-2xl border border-white/80 bg-white/90 p-4 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.4)] backdrop-blur-xl sm:p-6',
  bannerError:
    'rounded-xl border border-red-200 bg-red-50/90 px-3 py-2 text-sm text-red-700 shadow-sm shadow-red-100/60',
} as const;
