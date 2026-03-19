import { useParams, useSearchParams } from 'react-router-dom'
import { useEffect, useState, useRef } from 'react'
import { submit3DSReturn, PayError, type ThreeDSReturnPayload } from '../api/pay'
import { getHomeUrl, getMerchantRedirectDelayMs, toRedirectCountdownSeconds } from '../utils/checkoutConfig'

/** Timeout for 3DS return validation (NFR-I2). */
const THREE_DS_RETURN_TIMEOUT_MS = 30_000

/**
 * Page that handles the return from issuer 3DS challenge (Story 4.2).
 * Reads payload from URL query (or state), POSTs to backend 3ds-return, then redirects or shows error.
 */
export function Checkout3DSReturnPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const [searchParams] = useSearchParams()
  const redirectDelayMs = getMerchantRedirectDelayMs()
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [error, setError] = useState<{ message: string; suggestedAction?: string } | null>(null)
  const [success, setSuccess] = useState<{ redirectUrl?: string; transactionReference?: string } | null>(null)
  const [redirectSeconds, setRedirectSeconds] = useState<number>(toRedirectCountdownSeconds(redirectDelayMs))
  const submitted = useRef(false)

  useEffect(() => {
    if (!sessionId || submitted.current) return

    const transactionReference = searchParams.get('transactionReference') ?? searchParams.get('transaction_reference')
    const authenticationTransactionId =
      searchParams.get('authenticationTransactionId') ?? searchParams.get('authentication_transaction_id')
    const responseAccessToken = searchParams.get('responseAccessToken') ?? searchParams.get('response_access_token')
    const signedPares = searchParams.get('signedPares') ?? searchParams.get('signed_pares') ?? searchParams.get('PaRes')
    const signedParesStatusReason = searchParams.get('signedParesStatusReason') ?? searchParams.get('signed_pares_status_reason')

    if (!transactionReference || !authenticationTransactionId) {
      setError({
        message: 'Invalid return from verification. Missing required parameters.',
        suggestedAction: 'try_again',
      })
      setStatus('error')
      return
    }

    submitted.current = true
    const payload: ThreeDSReturnPayload = {
      transactionReference,
      authenticationTransactionId,
      responseAccessToken: responseAccessToken ?? undefined,
      signedPares: signedPares ?? undefined,
      signedParesStatusReason: signedParesStatusReason ?? undefined,
    }

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(
        () => reject(new Error('TIMEOUT')),
        THREE_DS_RETURN_TIMEOUT_MS
      )
    })

    Promise.race([submit3DSReturn(sessionId, payload), timeoutPromise])
      .then((res) => {
        const redirectUrl = res.redirectUrl && res.redirectUrl.trim() !== '' ? res.redirectUrl : undefined
        setSuccess({
          redirectUrl,
          transactionReference: res.transactionReference,
        })
        setStatus('success')
      })
      .catch((e) => {
        if (e instanceof PayError) {
          setError({
            message: e.message,
            suggestedAction: e.suggestedAction ?? 'try_again',
          })
        } else if (e instanceof Error && e.message === 'TIMEOUT') {
          setError({
            message: 'Verification is taking longer than expected. Please try again.',
            suggestedAction: 'try_again',
          })
        } else {
          setError({
            message: e instanceof Error ? e.message : 'Verification failed. Please try again.',
            suggestedAction: 'try_again',
          })
        }
        setStatus('error')
      })
  }, [sessionId, searchParams])

  useEffect(() => {
    if (!success?.redirectUrl || status !== 'success') return
    const seconds = toRedirectCountdownSeconds(redirectDelayMs)
    setRedirectSeconds(seconds)
    const interval = setInterval(() => {
      setRedirectSeconds((prev) => (prev > 1 ? prev - 1 : prev))
    }, 1000)
    const timeout = setTimeout(() => {
      window.location.href = success.redirectUrl!
    }, redirectDelayMs)
    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [success, status, redirectDelayMs])

  const handleBackToMerchant = () => {
    setError(null)
    window.history.back()
  }

  const handleProceed = () => {
    if (success?.redirectUrl) {
      window.location.href = success.redirectUrl
    }
  }

  if (status === 'processing') {
    return (
      <main className="max-w-[460px] mx-auto mt-10 sm:mt-10 px-4">
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm py-7 px-6">
          <p className="text-zinc-600 text-center">Completing verification…</p>
          <p className="text-zinc-500 text-sm text-center mt-2">Please wait.</p>
        </div>
      </main>
    )
  }

  if (status === 'success' && success) {
    return (
      <main className="max-w-[460px] mx-auto mt-10 sm:mt-10 px-4">
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm py-7 px-6">
          <div className="rounded-xl border bg-emerald-50 border-emerald-200 p-4 text-emerald-900" data-testid="3ds-success-state">
            <div className="flex items-start gap-3">
              <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-sm font-bold">✓</div>
              <div>
                <h2 className="text-base font-semibold">Payment successful</h2>
                <p className="mt-1 text-sm">Verification complete. You can proceed to the merchant website.</p>
                {success.transactionReference && (
                  <p className="mt-1 text-xs text-zinc-600">Reference: <span className="font-medium">{success.transactionReference}</span></p>
                )}
                {success.redirectUrl && (
                  <p className="mt-2 text-xs text-zinc-600" role="status" aria-live="polite">Redirecting in {redirectSeconds}s...</p>
                )}
              </div>
            </div>
          </div>
          {success.redirectUrl && (
            <button
              type="button"
              onClick={handleProceed}
              className="mt-3 w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700"
              data-testid="3ds-proceed-merchant"
            >
              Proceed to merchant
            </button>
          )}
          {!success.redirectUrl && (
            <div className="mt-3 flex flex-col sm:flex-row gap-3 justify-center items-center">
              <button
                type="button"
                onClick={() => window.close()}
                className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-zinc-100 text-zinc-800 border border-zinc-200 cursor-pointer transition-colors hover:bg-zinc-200"
                data-testid="3ds-close-window-button"
              >
                Close window
              </button>
              <a
                href={getHomeUrl()}
                className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700 text-center no-underline"
                data-testid="3ds-go-home-button"
              >
                Go home
              </a>
            </div>
          )}
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-[460px] mx-auto mt-10 sm:mt-10 px-4">
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-sm py-7 px-6">
        {error && (
          <div role="alert" className="w-full p-3 px-4 bg-red-50 border border-red-200 rounded-lg text-red-800 mb-4">
            <p className="m-0 mb-2 text-[0.9375rem]">{error.message}</p>
            <div className="flex gap-2">
              {(error.suggestedAction === 'try_again' || error.suggestedAction === 'use_another_card') && (
                <button
                  type="button"
                  onClick={() => window.location.assign(`/checkout/${sessionId}`)}
                  className="px-3 py-1.5 text-sm font-medium text-red-800 bg-red-100 rounded hover:bg-red-200"
                  data-testid="3ds-error-try-again"
                >
                  Try again
                </button>
              )}
              {error.suggestedAction === 'back_to_merchant' && (
                <button
                  type="button"
                  onClick={handleBackToMerchant}
                  className="px-3 py-1.5 text-sm font-medium text-red-800 bg-red-100 rounded hover:bg-red-200"
                  data-testid="3ds-error-back"
                >
                  Back to merchant
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
