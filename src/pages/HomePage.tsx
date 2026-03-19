function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className ?? 'h-12 w-12'}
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

export function HomePage() {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12 sm:py-16">
      <div className="max-w-md w-full text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-securepay-50 border border-securepay-200 text-securepay-600">
          <LockIcon className="h-12 w-12" />
        </div>
        <h1 className="mt-6 text-2xl sm:text-3xl font-semibold text-zinc-900 tracking-tight">
          SecureID Checkout
        </h1>
        <p className="mt-3 text-base text-zinc-600 leading-relaxed">
          Secure payment checkout powered by SecurePay. Complete your purchase safely with card and 3D Secure support.
        </p>
        <div className="mt-8 rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-4 text-left">
          <p className="text-sm font-medium text-zinc-700">Merchants &amp; developers</p>
          <p className="mt-1 text-sm text-zinc-600">
            Use the checkout session URL provided by your merchant to complete a payment: <code className="text-xs bg-white border border-zinc-200 rounded px-1.5 py-0.5 font-mono text-zinc-700">/checkout/:sessionId</code>
          </p>
        </div>
      </div>
    </main>
  )
}
