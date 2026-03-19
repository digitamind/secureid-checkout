interface PoweredBySecurePayProps {
  className?: string
}

function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className ?? 'h-4 w-4'}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M7 11V8.75C7 6.12665 9.12665 4 11.75 4C14.3734 4 16.5 6.12665 16.5 8.75V11"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M6.25 11H17.25C18.2165 11 19 11.7835 19 12.75V18.25C19 19.2165 18.2165 20 17.25 20H6.25C5.2835 20 4.5 19.2165 4.5 18.25V12.75C4.5 11.7835 5.2835 11 6.25 11Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 15.25V16.75"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function PoweredBySecurePay({ className }: PoweredBySecurePayProps) {
  return (
    <footer
      className={
        className ??
        // Mobile: pinned to bottom, centered. Desktop: flow layout (snug under the card).
        'fixed bottom-4 left-1/2 -translate-x-1/2 z-10 sm:static sm:translate-x-0 sm:left-auto sm:bottom-auto sm:z-auto sm:mt-3 flex justify-center'
      }
      data-testid="powered-by-securepay"
    >
      <div className="inline-flex items-center gap-2 text-xs text-zinc-500 border border-zinc-200 bg-white/90 backdrop-blur-sm rounded-full px-3 py-1.5 shadow-sm">
        <LockIcon className="h-4 w-4 text-zinc-500" />
        <span className="font-medium text-zinc-700">Powered by SecurePay</span>
      </div>
    </footer>
  )
}

