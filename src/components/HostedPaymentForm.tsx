import { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react'
import { getCybersourceScriptUrl } from '../utils/checkoutConfig'

const SCRIPT_ID = 'cybersource-uc-script'
const PAYMENT_SELECTION_CONTAINER = 'uc-payment-selection-container'
const PAYMENT_SCREEN_CONTAINER = 'uc-payment-screen-container'

declare global {
  interface Window {
    Accept?(captureContext: string): Promise<{
      unifiedPayments(sidebar: boolean): Promise<{
        show(args: { containers: { paymentSelection: string; paymentScreen: string } }): Promise<unknown>
        complete(tt: unknown): Promise<{ paymentInstrumentId?: string; transientToken?: string; [key: string]: unknown }>
      }>
    }>
  }
}

export interface HostedPaymentFormHandle {
  getToken: () => Promise<string | null>
}

interface HostedPaymentFormProps {
  captureContext: string
  scriptUrl?: string
  onReady?: () => void
  onError?: (message: string) => void
}

function loadScript(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById(SCRIPT_ID)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = url
    script.crossOrigin = 'anonymous'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load payment form script'))
    document.head.appendChild(script)
  })
}

export const HostedPaymentForm = forwardRef<HostedPaymentFormHandle, HostedPaymentFormProps>(
  function HostedPaymentForm({ captureContext, scriptUrl, onReady, onError }, ref) {
    const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
    const upRef = useRef<{
      show(args: { containers: { paymentSelection: string; paymentScreen: string } }): Promise<unknown>
      complete(tt: unknown): Promise<{ paymentInstrumentId?: string; transientToken?: string; [key: string]: unknown }>
    } | null>(null)
    const ttRef = useRef<unknown>(null)

    useImperativeHandle(
      ref,
      () => ({
        async getToken(): Promise<string | null> {
          const up = upRef.current
          const tt = ttRef.current
          if (!up || tt === null) return null
          try {
            const response = await up.complete(tt)
            const token =
              response?.paymentInstrumentId ??
              response?.transientToken ??
              (response?.paymentInformation as { paymentInstrument?: { identifier?: string } })?.paymentInstrument?.identifier ??
              null
            return typeof token === 'string' ? token : null
          } catch {
            return null
          }
        },
      }),
      []
    )

    useEffect(() => {
      const url = scriptUrl ?? getCybersourceScriptUrl()
      if (!url || !captureContext?.trim()) {
        if (!captureContext?.trim()) setStatus('idle')
        else {
          setStatus('error')
          onError?.('Payment form script URL not configured.')
        }
        return
      }

      let cancelled = false
      setStatus('loading')

      loadScript(url)
        .then(() => {
          if (cancelled) return
          const Accept = window.Accept
          if (!Accept) {
            setStatus('error')
            onError?.('Payment form script did not load correctly.')
            return
          }
          return Accept(captureContext)
        })
        .then(async (accept) => {
          if (cancelled || !accept) return
          const up = await accept.unifiedPayments(false)
          if (cancelled) return
          upRef.current = up
          const tt = await up.show({
            containers: {
              paymentSelection: `#${PAYMENT_SELECTION_CONTAINER}`,
              paymentScreen: `#${PAYMENT_SCREEN_CONTAINER}`,
            },
          })
          if (cancelled) return
          ttRef.current = tt
          setStatus('ready')
          onReady?.()
        })
        .catch((err) => {
          if (!cancelled) {
            setStatus('error')
            onError?.(err?.message ?? 'Failed to load payment form.')
          }
        })

      return () => {
        cancelled = true
        upRef.current = null
        ttRef.current = null
      }
    }, [captureContext, scriptUrl, onReady, onError])

    return (
      <div className="hosted-payment-form mt-4" data-testid="hosted-payment-form">
        {status === 'loading' && (
          <p className="text-zinc-500 text-sm">Loading payment form…</p>
        )}
        {status === 'error' && (
          <p className="text-amber-700 text-sm" role="alert">
            Payment form is unavailable. You can try again or use another payment method.
          </p>
        )}
        <div id={PAYMENT_SELECTION_CONTAINER} className="min-h-[40px]" aria-label="Payment method selection" />
        <div id={PAYMENT_SCREEN_CONTAINER} className="min-h-[120px] mt-3" aria-label="Payment details" />
      </div>
    )
  }
)
