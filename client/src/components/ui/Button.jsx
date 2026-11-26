export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-brand-500/40 disabled:opacity-55 disabled:cursor-not-allowed';

  const variants = {
    primary:
      'bg-brand-700 text-white hover:bg-brand-800 shadow-sm active:scale-[0.99] dark:bg-brand-600 dark:hover:bg-brand-500',
    navy: 'bg-navy-900 text-white hover:bg-navy-800 shadow-sm dark:bg-navy-700 dark:hover:bg-navy-800',
    secondary:
      'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-sm dark:bg-navy-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-navy-800',
    ghost:
      'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 shadow-sm dark:bg-rose-600 dark:hover:bg-rose-500',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
