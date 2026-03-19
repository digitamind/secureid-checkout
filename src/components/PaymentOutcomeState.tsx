import { useEffect, useRef, useState } from 'react'
import { getMerchantRedirectDelayMs, getHomeUrl, toRedirectCountdownSeconds } from '../utils/checkoutConfig'

export type PaymentOutcomeType = 'success' | 'cancelled'

export interface PaymentOutcomePayload {
  type: PaymentOutcomeType
  message: string
  redirectUrl?: string | null
  transactionReference?: string
}

interface PaymentOutcomeStateProps {
  outcome: PaymentOutcomePayload
}

function OutcomeIcon({ type }: { type: PaymentOutcomeType }) {
  if (type === 'success') {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-14 h-14 text-emerald-600"
        fill="currentColor"
      >
        <path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="w-14 h-14 text-[#FFAA22]"
      fill="currentColor"
    >
      <path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L12 13.41l-6.89 6.3-1.42-1.41 6.3-6.89-6.3-6.3L5.1 5.1 12 11.39l6.89-6.3z" />
    </svg>
  )
}

export function PaymentOutcomeState({ outcome }: PaymentOutcomeStateProps) {
  const redirectDelayMs = getMerchantRedirectDelayMs()

  const redirectUrl =
    outcome.redirectUrl != null && outcome.redirectUrl.trim() !== '' ? outcome.redirectUrl.trim() : null

  const [redirectSeconds, setRedirectSeconds] = useState<number>(toRedirectCountdownSeconds(redirectDelayMs))
  const didRedirectRef = useRef(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!redirectUrl) return

    const seconds = toRedirectCountdownSeconds(redirectDelayMs)
    setRedirectSeconds(seconds)

    const interval = setInterval(() => {
      setRedirectSeconds((prev) => (prev > 1 ? prev - 1 : prev))
    }, 1000)

    const timeout = setTimeout(() => {
      if (didRedirectRef.current) return
      didRedirectRef.current = true
      window.location.href = redirectUrl
    }, redirectDelayMs)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [redirectUrl, redirectDelayMs])

  const handleProceed = () => {
    if (!redirectUrl) return
    if (didRedirectRef.current) return
    didRedirectRef.current = true
    window.location.href = redirectUrl
  }

  const handleCopyReference = async () => {
    if (!outcome.transactionReference) return
    const text = outcome.transactionReference

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text)
      } else {
        // Fallback for environments where clipboard is not available.
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.left = '-9999px'
        textarea.style.top = '-9999px'
        document.body.appendChild(textarea)
        textarea.focus()
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      // If copy fails, just do nothing (don’t block payment outcome UX).
    }
  }

  const isSuccess = outcome.type === 'success'
  const heading = isSuccess ? 'Payment successful' : 'Payment cancelled'
  const cardClassName = isSuccess
    ? 'bg-securepay-50 border-securepay-200 text-securepay-900'
    : 'bg-zinc-50 border-zinc-200 text-zinc-800'

  return (
    <section data-testid="checkout-outcome" role="status" aria-live="polite" className="text-center">
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm px-6 pt-16 sm:pt-18 pb-8">
        <div className="flex flex-col items-center text-center">
          <OutcomeIcon type={outcome.type} />
          <div className={`mt-5 rounded-xl border p-4 ${cardClassName}`}>
            <h2 className="text-base sm:text-lg font-semibold">{heading}</h2>
            <p className="mt-1 text-sm leading-relaxed">{outcome.message}</p>
            {outcome.transactionReference && (
              <div className="mt-1 text-xs text-zinc-600">
                <span className="block">Reference:</span>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <span
                    data-testid="payment-reference-value"
                    className="inline-flex items-center font-medium font-mono truncate max-w-[280px] rounded-md border border-securepay-200 bg-white/80 px-2 py-1 text-securepay-900 shadow-[0_1px_0_rgba(0,0,0,0.03)]"
                    title={outcome.transactionReference}
                  >
                    {outcome.transactionReference}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyReference}
                    aria-label="Copy reference"
                    className="p-1 rounded-md text-zinc-500 hover:text-zinc-700 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-securepay-500 focus:ring-offset-1"
                    data-testid="copy-reference-button"
                  >
                    {copied ? (
                      <span aria-hidden="true" className="text-securepay-700 font-semibold">
                        ✓
                      </span>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4" fill="currentColor">
                        <path d="M8 7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V7Zm2 0v10h8V7h-8Z" />
                        <path d="M6 9H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-1h-2v1H5v-8h1V9Z" />
                      </svg>
                    )}
                  </button>
                </div>
                {copied && <span className="mt-1 block text-[0.7rem] text-securepay-700">Copied</span>}
              </div>
            )}

            {redirectUrl && (
              <p className="mt-2 text-xs text-zinc-600" role="status" aria-live="polite">
                Redirecting in {redirectSeconds}s...
              </p>
            )}
          </div>
        </div>

        {redirectUrl && (
          <button
            type="button"
            onClick={handleProceed}
            className="mt-7 w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700"
            data-testid={isSuccess ? 'proceed-merchant-button' : 'cancel-back-merchant-button'}
          >
            {isSuccess ? 'Proceed to merchant' : 'Back to merchant'}
          </button>
        )}
        {!redirectUrl && (
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center items-center">
            <button
              type="button"
              onClick={() => window.close()}
              className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 cursor-pointer transition-colors hover:bg-zinc-200"
              data-testid="close-window-button"
            >
              Close window
            </button>
            <a
              href={getHomeUrl()}
              className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700 text-center no-underline"
              data-testid="go-home-button"
            >
              Go home
            </a>
          </div>
        )}
      </div>
    </section>
  )
}

