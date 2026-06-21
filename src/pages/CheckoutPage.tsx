import { useParams } from 'react-router-dom'
import { useRef, useCallback, useEffect, useState } from 'react'
import { useCheckoutSession } from '../hooks/useCheckoutSession'
import { SessionAmount } from '../components/SessionAmount'
import { CheckoutActions } from '../components/CheckoutActions'
import { CardPaymentForm, type CardPaymentFormHandle } from '../components/CardPaymentForm'
import { LoadingState } from '../components/LoadingState'
import { ErrorState } from '../components/ErrorState'
import { PaymentOutcomeState, type PaymentOutcomePayload } from '../components/PaymentOutcomeState'
import { buildMerchantRedirectUrl } from '../utils/redirect'

export function CheckoutPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const state = useCheckoutSession(sessionId)
  const cardFormRef = useRef<CardPaymentFormHandle>(null)
  const [outcome, setOutcome] = useState<PaymentOutcomePayload | null>(null)

  useEffect(() => {
    setOutcome(null)
  }, [sessionId])

  const getCardDetails = useCallback(() => {
    return cardFormRef.current?.getCardDetails() ?? null
  }, [])
  const focusPaymentForm = useCallback(() => {
    cardFormRef.current?.focusFirstInvalid()
  }, [])

  if (state.status === 'idle') {
    if (sessionId) {
      return (
        <main className="max-w-[420px] mx-auto mt-10 px-4">
          <div className="bg-white rounded-xl shadow-sm py-7 px-6">
            <LoadingState />
          </div>
        </main>
      )
    }
    return (
      <main className="max-w-[420px] mx-auto mt-10 px-4">
        <div className="bg-white rounded-xl shadow-sm py-7 px-6">
          <p className="text-zinc-600">No session.</p>
        </div>
      </main>
    )
  }

  if (state.status === 'loading') {
    return (
      <main className="max-w-[420px] mx-auto mt-10 px-4">
        <div className="bg-white rounded-xl shadow-sm py-7 px-6">
          <LoadingState />
        </div>
      </main>
    )
  }

  if (state.status === 'error') {
    return (
      <main className="max-w-[420px] mx-auto mt-16 px-4">
        <ErrorState
          message={state.message}
          suggestedAction={state.suggestedAction}
          sessionId={state.sessionId}
          returnUrl={state.returnUrl}
          cancelUrl={state.cancelUrl}
          code={state.code}
        />
      </main>
    )
  }

  if (outcome) {
    return (
      <main className="max-w-[420px] mx-auto mt-16 px-4">
        <PaymentOutcomeState outcome={outcome} />
      </main>
    )
  }

  const isPaidSuccess =
    state.status === 'success' &&
    state.session.paymentStatus != null &&
    ['AUTHORIZED', 'CAPTURED'].includes(String(state.session.paymentStatus))

  if (isPaidSuccess) {
    const returnUrl = state.session.returnUrl != null ? state.session.returnUrl : null
    const transactionReference = state.session.transactionReference != null ? state.session.transactionReference : null
    const redirectUrl =
      returnUrl != null && returnUrl.trim() !== '' && sessionId
        ? buildMerchantRedirectUrl(returnUrl, { sessionId, status: 'success', transactionReference: transactionReference ?? undefined })
        : null

    const paymentOutcome: PaymentOutcomePayload = {
      type: 'success',
      message: 'Payment approved. You can now continue to the merchant website.',
      redirectUrl,
      transactionReference: transactionReference ?? undefined,
    }

    return (
      <main className="max-w-[420px] mx-auto mt-16 px-4">
        <PaymentOutcomeState outcome={paymentOutcome} />
      </main>
    )
  }

  return (
    <main className="max-w-[460px] mx-auto mt-10 sm:mt-10 px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-zinc-200/80 py-7 px-5 sm:px-6">
        <header className="mb-7">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] tracking-wide uppercase text-zinc-500">SecurePay Checkout</p>
            <img
              src="/logo.svg"
              alt="SecurePay"
              className="h-7 w-auto max-w-[140px] sm:h-8 sm:max-w-[170px]"
              loading="eager"
              decoding="async"
            />
          </div>
          <h1 className="text-lg font-semibold text-zinc-900 mt-1">Pay securely</h1>
          <p className="text-sm text-zinc-600 mt-1">Your card details are encrypted and securely processed.</p>
        </header>
        <SessionAmount session={state.session} />
        <section className="mt-5 pt-4 border-t border-zinc-200" aria-label="Payment">
          <h2 className="text-sm font-medium text-zinc-700 mb-3">Payment Details</h2>
          <CardPaymentForm ref={cardFormRef} disabled={false} />
        </section>
        <CheckoutActions
          session={state.session}
          getCardDetails={getCardDetails}
          focusPaymentForm={focusPaymentForm}
          onOutcome={setOutcome}
        />
      </div>
    </main>
  )
}
