import { buildMerchantRedirectUrl } from '../utils/redirect'

interface ErrorStateProps {
  message: string
  suggestedAction?: string
  sessionId?: string
  returnUrl?: string | null
  cancelUrl?: string | null
  code?: string
}

function getErrorHeading(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('expired')) return 'Session expired'
  if (lower.includes('no longer available') || lower.includes('already')) return 'Session not available'
  return 'Something went wrong'
}

function getHelperText(code?: string): string {
  if (code === 'SESSION_EXPIRED') {
    return 'This checkout session has expired. Return to the merchant to start a new payment.'
  }
  if (code === 'SESSION_NOT_AVAILABLE') {
    return 'This payment link is no longer active, likely because it has already been completed or cancelled.'
  }
  return 'There was a problem loading this checkout session.'
}

function getRedirectStatus(code?: string): string {
  if (code === 'SESSION_EXPIRED') return 'expired'
  if (code === 'SESSION_NOT_AVAILABLE') return 'already_completed'
  return 'cancelled'
}

function WarningIcon() {
  // Exact Paystack error icon geometry (triangle + exclamation).
  // Source: repository `download.svg`
  return (
    <svg
      viewBox="0 0 21 17"
      aria-hidden="true"
      className="mx-auto w-11 h-auto"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M9.14672,0.47855 L0.14829,15.47855 C-0.0403320234,15.7872042 -0.0475647902,16.1736607 0.129375884,16.4891566 C0.306316558,16.8046526 0.639843999,16.9999993 1.00157,17 L19.43546,17 C19.797186,16.9999993 20.1307134,16.8046526 20.3076541,16.4891566 C20.4845948,16.1736607 20.477362,15.7872042 20.28874,15.47855 L10.85328,0.47855 C10.671624,0.181297031 10.3483651,3.00996351e-06 10,3.00996351e-06 C9.6516349,3.00996351e-06 9.32837603,0.181297031 9.14672,0.47855 Z"
        fill="#FFAA22"
      />
      <rect x="9" y="6" width="2" height="5" fill="#FFFFFF" />
      <rect x="9" y="12" width="2" height="2" fill="#FFFFFF" />
    </svg>
  )
}

export function ErrorState({ message, suggestedAction, sessionId, returnUrl, cancelUrl, code }: ErrorStateProps) {
  const heading = getErrorHeading(message)
  const helperText = getHelperText(code)
  const redirectUrl = cancelUrl ?? returnUrl ?? null
  const canRedirect = suggestedAction === 'back_to_merchant' && redirectUrl && sessionId
  const showBackToMerchantLabel = suggestedAction === 'back_to_merchant'

  const handleBackToMerchant = () => {
    if (!redirectUrl || !sessionId) return
    const status = getRedirectStatus(code)
    window.location.href = buildMerchantRedirectUrl(redirectUrl, { sessionId, status })
  }

  const handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  const normalizedMessage = (message ?? '').trim()
  const normalizedHelper = (helperText ?? '').trim()
  const showRawMessage =
    code !== 'SESSION_NOT_AVAILABLE' &&
    normalizedMessage !== '' &&
    normalizedHelper !== '' &&
    normalizedMessage.toLowerCase() !== normalizedHelper.toLowerCase()

  return (
    <section data-testid="error-state" role="alert" aria-live="polite" className="text-center">
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm px-6 pt-16 sm:pt-18 pb-8">
        <WarningIcon />
        <h2 className="mt-4 text-base sm:text-lg font-semibold text-zinc-900">
          {heading === 'Session not available' ? 'We could not start this transaction' : heading}
        </h2>
        <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
          {code === 'SESSION_NOT_AVAILABLE'
            ? 'It’s either because the link is incorrect or the transaction is already completed.'
            : helperText}
        </p>
        {showRawMessage && (
          <p className="mt-3 text-sm text-zinc-500">{normalizedMessage}</p>
        )}

        <div className="mt-8 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center justify-center py-2.5 px-5 text-[0.95rem] font-medium bg-white text-securepay-700 border border-securepay-200 rounded-lg cursor-pointer transition-colors hover:bg-securepay-50 hover:border-securepay-300 focus:outline-none focus:ring-2 focus:ring-securepay-500 focus:ring-offset-1"
            data-testid="error-reload"
          >
            Reload
          </button>
          {showBackToMerchantLabel && (
            canRedirect ? (
              <button
                type="button"
                className="inline-flex items-center justify-center py-2.5 px-5 text-[0.95rem] font-medium text-white bg-securepay-600 border border-securepay-600 rounded-lg cursor-pointer hover:bg-securepay-700 transition-colors"
                onClick={handleBackToMerchant}
                data-testid="back-to-merchant-button"
              >
                Back to merchant
              </button>
            ) : (
              <span
                className="inline-flex items-center justify-center py-2.5 px-5 text-[0.95rem] font-medium text-zinc-400 bg-zinc-100 border border-zinc-200 rounded-lg"
                data-testid="back-to-merchant-label"
              >
                Back to merchant
              </span>
            )
          )}
        </div>
      </div>
    </section>
  )
}
