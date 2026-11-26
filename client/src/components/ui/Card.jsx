export function Card({ children, className = '', padding = 'p-5' }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-soft transition-colors dark:border-slate-800 dark:bg-navy-900 ${padding} ${className}`}
    >
      {children}
    </div>
  );
}
