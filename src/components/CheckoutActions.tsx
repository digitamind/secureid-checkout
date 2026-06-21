import { useState, useRef, useEffect, useCallback } from 'react'
import type { CheckoutSession } from '../types/session'
import { buildCancelRedirectUrl } from '../utils/redirect'
import { getThreeDsReturnBaseUrl } from '../utils/apiBaseUrl'
import { submitPay, fetch3DSSetup, submit3DSReturn, PayError, type ThreeDSSetupResponse } from '../api/pay'
import type { CardDetails } from './CardPaymentForm'
import type { PaymentOutcomePayload } from './PaymentOutcomeState'
import { DDCIframe } from './DDCIframe'
import { StepUpIframe } from './StepUpIframe'
import { Modal } from './Modal'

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
  /** When set, run StepUp (challenge) in iframe, then complete 3DS via backend. */
  const [threeDsChallenge, setThreeDsChallenge] = useState<{
    stepUpUrl: string
    accessToken?: string
    transactionReference: string
  } | null>(null)
  /** When set, DDC iframe is running; onComplete we call pay with referenceId. */
  const [ddcSetup, setDdcSetup] = useState<{ setup: ThreeDSSetupResponse; card: CardDetails } | null>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (payError && errorRef.current) {
      errorRef.current.focus()
    }
  }, [payError])

  const handleCancel = () => {
    const redirectUrl = hasCancelUrl ? buildCancelRedirectUrl(session.cancelUrl!, session.sessionId) : null
    setPayError(null)
    setThreeDsChallenge(null)
    onOutcome({
      type: 'cancelled',
      message: 'Payment cancelled. You can return to the merchant to continue shopping.',
      redirectUrl,
    })
  }

  const canPay = typeof getCardDetails === 'function'

  const threeDsReturnUrl =
    typeof window !== 'undefined'
      ? (() => {
          // Cardinal TermUrl fallback posts an `application/x-www-form-urlencoded` payload (browser navigation).
          // The step-up iframe (public origin) navigates the browser here, so this must be a public,
          // browser-reachable origin — never a local/private host (Chrome Private Network Access would
          // block it and break the challenge modal). `checkoutOrigin` lets the backend redirect back to the SPA.
          const backendBase = getThreeDsReturnBaseUrl()
          const checkoutOrigin = window.location.origin
          return `${backendBase}/api/v1/public/checkout/sessions/${encodeURIComponent(session.sessionId)}/3ds-return?checkoutOrigin=${encodeURIComponent(checkoutOrigin)}`
        })()
      : undefined

  const runPayAfterDdc = useCallback(async () => {
    if (!ddcSetup) return
    const { setup, card } = ddcSetup
    setDdcSetup(null)
    setSubmitting(true)
    try {
      const res = await submitPay(session.sessionId, card, threeDsReturnUrl ?? undefined, setup.referenceId)
      if (res.threeDsRequired && res.stepUpUrl) {
        setThreeDsChallenge({
          stepUpUrl: res.stepUpUrl,
          accessToken: res.accessToken,
          transactionReference: res.transactionReference,
        })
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
    // Prevent double-submit while DDC / 3DS security messaging is in progress.
    if (submitting || ddcSetup || threeDsChallenge) return
    setPayError(null)
    setThreeDsChallenge(null)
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
        setThreeDsChallenge({
          stepUpUrl: res.stepUpUrl,
          accessToken: res.accessToken,
          transactionReference: res.transactionReference,
        })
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

  const handleStepUpComplete = useCallback(async (authenticationTransactionId: string) => {
    if (!threeDsChallenge) return
    setSubmitting(true)
    setPayError(null)
    try {
      const res = await submit3DSReturn(session.sessionId, {
        transactionReference: threeDsChallenge.transactionReference,
        authenticationTransactionId,
      })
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
          message: e instanceof Error ? e.message : 'Verification failed',
          suggestedAction: 'try_again',
        })
      }
      setThreeDsChallenge(null)
    } finally {
      setSubmitting(false)
    }
  }, [threeDsChallenge, session.sessionId, onOutcome])

  const handleStepUpError = useCallback((message?: string) => {
    setThreeDsChallenge(null)
    setPayError({
      message: message && message.trim() !== '' ? message : 'Verification failed. Please try again.',
      suggestedAction: 'try_again',
    })
  }, [])

  const handleCloseChallenge = () => {
    setThreeDsChallenge(null)
    setPayError({
      message: 'Verification was closed. You can try again or use another card.',
      suggestedAction: 'try_again',
    })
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
      <Modal
        open={threeDsChallenge != null}
        title="Verify your payment"
        description="Your bank may ask you to confirm this payment. Complete verification to continue."
        onClose={handleCloseChallenge}
        data-testid="3ds-challenge-modal"
      >
        {threeDsChallenge && (
          <div className="mx-auto w-full max-w-[92vw] sm:max-w-none sm:w-[390px] sm:h-[400px] md:w-[500px] md:h-[600px]">
            <StepUpIframe
              visible
              className="w-full h-full"
              iframeClassName="w-full h-full rounded-xl border border-zinc-200 bg-white"
              stepUpUrl={threeDsChallenge.stepUpUrl}
              accessToken={threeDsChallenge.accessToken ?? ''}
              onComplete={handleStepUpComplete}
              onError={handleStepUpError}
            />
          </div>
        )}
      </Modal>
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
        disabled={submitting || !canPay || ddcSetup != null || threeDsChallenge != null}
        onClick={handlePay}
        aria-label={
          submitting
            ? 'Submitting payment…'
            : ddcSetup != null
              ? 'Verifying your device…'
              : threeDsChallenge != null
                ? 'Continuing to verification…'
                : 'Pay Now'
        }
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
