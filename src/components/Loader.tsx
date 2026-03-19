export interface LoaderProps {
  /** Optional text shown next to the spinner (e.g. "Loading checkout…") */
  label?: string
  /** Optional size: 'sm' | 'md' | 'lg'. Default 'md'. */
  size?: 'sm' | 'md' | 'lg'
  /** Optional class name for the wrapper (e.g. for layout) */
  className?: string
  /** Optional data-testid for tests (default 'loader') */
  'data-testid'?: string
}

const sizeClasses = {
  sm: 'size-4 border-[1.5px]',
  md: 'size-5 border-2',
  lg: 'size-7 border-2',
} as const

export function Loader({ label, size = 'md', className = '', 'data-testid': testId = 'loader' }: LoaderProps) {
  const spinnerClass = sizeClasses[size]
  return (
    <div
      data-testid={testId}
      role="status"
      aria-live="polite"
      aria-label={label ?? 'Loading'}
      className={`flex items-center justify-center gap-3 py-6 text-zinc-500 text-[0.9375rem] ${className}`.trim()}
    >
      <span
        className={`${spinnerClass} border-zinc-200 border-t-securepay-600 rounded-full animate-spin shrink-0`}
        aria-hidden
      />
      {label != null && label !== '' && <span>{label}</span>}
    </div>
  )
}
