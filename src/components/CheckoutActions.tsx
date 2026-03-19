import { useState, useRef, useEffect, useCallback } from 'react'
import type { CheckoutSession } from '../types/session'
import { buildCancelRedirectUrl } from '../utils/redirect'
import { submitPay, fetch3DSSetup, PayError, type ThreeDSSetupResponse } from '../api/pay'
import type { CardDetails } from './CardPaymentForm'
import type { PaymentOutcomePayload } from './PaymentOutcomeState'
import { DDCIframe } from './DDCIframe'

/** Short delay (ms) before redirecting to 3DS step-up so user sees security message (FR15). */
const SECURITY_MESSAGE_DELAY_MS = 2500

interface CheckoutActionsProps {
  session: CheckoutSession
  getCardDetails?: () => CardDetails | null
  focusPaymentForm?: () => void
  onOutcome: (payload: PaymentOutcomePayload) => void
}

export function CheckoutActions({ session, getCardDetails, focusPaymentForm, onOutcome }: CheckoutActionsProps) {
  const hasCancelUrl = session.cancelUrl != null && session.cancelUrl.trim() !== ''
  const [submitting, setSubmitting] = useState(false)
  const [payError, setPayError] = useState<{ message: string; suggestedAction?: string } | null>(null)
  /** When set, show 3DS security message then redirect to stepUpUrl (Story 4.2, FR15). */
  const [threeDsRedirect, setThreeDsRedirect] = useState<{ stepUpUrl: string; accessToken?: string } | null>(null)
  /** When set, DDC iframe is running; onComplete we call pay with referenceId. */
  const [ddcSetup, setDdcSetup] = useState<{ setup: ThreeDSSetupResponse; card: CardDetails } | null>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (payError && errorRef.current) {
      errorRef.current.focus()
    }
  }, [payError])

  useEffect(() => {
    if (!threeDsRedirect) return
    const t = setTimeout(() => {
      const url = threeDsRedirect.accessToken
        ? `${threeDsRedirect.stepUpUrl}${threeDsRedirect.stepUpUrl.includes('?') ? '&' : '?'}accessToken=${encodeURIComponent(threeDsRedirect.accessToken)}`
        : threeDsRedirect.stepUpUrl
      window.location.href = url
    }, SECURITY_MESSAGE_DELAY_MS)
    return () => clearTimeout(t)
  }, [threeDsRedirect])

  const handleCancel = () => {
    const redirectUrl = hasCancelUrl ? buildCancelRedirectUrl(session.cancelUrl!, session.sessionId) : null
    setPayError(null)
    setThreeDsRedirect(null)
    onOutcome({
      type: 'cancelled',
      message: 'Payment cancelled. You can return to the merchant to continue shopping.',
      redirectUrl,
    })
  }

  const canPay = typeof getCardDetails === 'function'

  const threeDsReturnUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/checkout/${encodeURIComponent(session.sessionId)}/3ds-return`
      : undefined

  const runPayAfterDdc = useCallback(async () => {
    if (!ddcSetup) return
    const { setup, card } = ddcSetup
    setDdcSetup(null)
    setSubmitting(true)
    try {
      const res = await submitPay(session.sessionId, card, threeDsReturnUrl ?? undefined, setup.referenceId)
      if (res.threeDsRequired && res.stepUpUrl) {
        setThreeDsRedirect({ stepUpUrl: res.stepUpUrl, accessToken: res.accessToken })
        setSubmitting(false)
        return
      }
      onOutcome({
        type: 'success',
        message: 'Payment approved. You can now continue to the merchant website.',
        redirectUrl: res.redirectUrl && res.redirectUrl.trim() !== '' ? res.redirectUrl : null,
        transactionReference: res.transactionReference,
      })
    } catch (e) {
      if (e instanceof PayError) {
        setPayError({
          message: e.message,
          suggestedAction: e.suggestedAction ?? 'try_again',
        })
      } else {
        setPayError({
          message: e instanceof Error ? e.message : 'Payment failed',
          suggestedAction: 'try_again',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }, [ddcSetup, session.sessionId, threeDsReturnUrl, onOutcome])

  const handlePay = async () => {
    if (!canPay) return
    setPayError(null)
    setThreeDsRedirect(null)
    setSubmitting(true)
    try {
      const card = getCardDetails ? getCardDetails() : null
      if (!card) {
        setPayError({
          message: 'Please complete the card details above, then try again.',
          suggestedAction: 'try_again',
        })
        focusPaymentForm?.()
        setSubmitting(false)
        return
      }
      if (threeDsReturnUrl) {
        const setup = await fetch3DSSetup(session.sessionId, card)
        setSubmitting(false)
        setDdcSetup({ setup, card })
        return
      }
      const res = await submitPay(session.sessionId, card)
      if (res.threeDsRequired && res.stepUpUrl) {
        setThreeDsRedirect({ stepUpUrl: res.stepUpUrl, accessToken: res.accessToken })
        setSubmitting(false)
        return
      }
      onOutcome({
        type: 'success',
        message: 'Payment approved. You can now continue to the merchant website.',
        redirectUrl: res.redirectUrl && res.redirectUrl.trim() !== '' ? res.redirectUrl : null,
        transactionReference: res.transactionReference,
      })
    } catch (e) {
      if (e instanceof PayError) {
        setPayError({
          message: e.message,
          suggestedAction: e.suggestedAction ?? 'try_again',
        })
      } else {
        setPayError({
          message: e instanceof Error ? e.message : 'Payment failed',
          suggestedAction: 'try_again',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleBackToMerchant = () => {
    if (hasCancelUrl) {
      window.location.href = buildCancelRedirectUrl(session.cancelUrl!, session.sessionId)
    } else {
      setPayError(null)
    }
  }

  return (
    <div className="mt-6 pt-5 border-t border-zinc-200 flex flex-col gap-3 items-stretch" data-testid="checkout-actions" role="group" aria-label="Checkout actions">
      {ddcSetup && (
        <>
          <div role="status" className="w-full p-3 px-4 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 text-[0.9375rem]">
            <p className="m-0">Verifying your device. Please wait…</p>
          </div>
          <DDCIframe
            deviceDataCollectionUrl={ddcSetup.setup.deviceDataCollectionUrl}
            accessToken={ddcSetup.setup.accessToken}
            onComplete={runPayAfterDdc}
          />
        </>
      )}
      {threeDsRedirect && (
        <div
          role="status"
          className="w-full p-3 px-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-900"
          data-testid="3ds-security-message"
        >
          <p className="m-0 text-[0.9375rem]">Your bank may ask you to verify this payment. You will be redirected shortly.</p>
        </div>
      )}
      {payError && (
        <div
          ref={errorRef}
          role="alert"
          className="w-full p-3 px-4 bg-red-50 border border-red-200 rounded-lg text-red-800"
          data-testid="pay-error"
          tabIndex={-1}
        >
          <p className="m-0 mb-2 text-[0.9375rem]">{payError.message}</p>
          <div className="flex gap-2">
            {(payError.suggestedAction === 'try_again' || payError.suggestedAction === 'use_another_card') && (
              <button type="button" onClick={() => setPayError(null)} data-testid="pay-error-try-again" className="px-3 py-1.5 text-sm font-medium text-red-800 bg-red-100 rounded hover:bg-red-200">
                Try again
              </button>
            )}
            {payError.suggestedAction === 'back_to_merchant' && (
              <button type="button" onClick={handleBackToMerchant} data-testid="pay-error-back" className="px-3 py-1.5 text-sm font-medium text-red-800 bg-red-100 rounded hover:bg-red-200">
                Back to merchant
              </button>
            )}
          </div>
        </div>
      )}
      <button
        type="button"
        className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-securepay-600 text-white border-0 cursor-pointer transition-colors hover:bg-securepay-700 disabled:opacity-60 disabled:cursor-not-allowed"
        disabled={submitting || !canPay}
        onClick={handlePay}
        aria-label={submitting ? 'Submitting payment…' : 'Pay Now'}
        data-testid="pay-button"
      >
        {submitting ? 'Submitting…' : 'Pay Now'}
      </button>
      {hasCancelUrl ? (
        <button
          type="button"
          className="w-full sm:w-auto py-2.5 px-5 text-base rounded-lg font-medium bg-white text-securepay-700 border border-securepay-200 cursor-pointer transition-colors hover:bg-securepay-50 hover:border-securepay-300 focus:outline-none focus:ring-2 focus:ring-securepay-500 focus:ring-offset-1"
          onClick={handleCancel}
          aria-label="Cancel and return to merchant"
          data-testid="cancel-button"
        >
          Cancel
        </button>
      ) : (
        <span className="w-full text-center text-zinc-500 text-[0.9375rem]" data-testid="back-to-merchant-label">
          Back to Merchant
        </span>
      )}
    </div>
  )
}
