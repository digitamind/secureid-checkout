import { useEffect, useRef } from 'react'

function getAllowedOrigin(stepUpUrl: string): string | null {
  try {
    const url = new URL(stepUpUrl)
    return url.origin
  } catch {
    return null
  }
}

export interface StepUpIframeProps {
  stepUpUrl: string
  accessToken: string
  onComplete: (authenticationTransactionId: string) => void
  onError: (message?: string) => void
  /** Max ms to wait for stepUp.completion before timing out. Default 10 minutes (Cardinal recommendation). */
  timeoutMs?: number
  /** When true, renders the iframe visibly (challenge UI). Default false (hidden). */
  visible?: boolean
  className?: string
  iframeClassName?: string
}

/**
 * Renders an iframe and POSTs the StepUp JWT to Cardinal StepUpUrl via a hidden form.
 * Waits for `stepUp.completion` or `stepUp.error` postMessage from the StepUp origin.
 */
export function StepUpIframe({
  stepUpUrl,
  accessToken,
  onComplete,
  onError,
  timeoutMs = 10 * 60 * 1000,
  visible = false,
  className,
  iframeClassName,
}: StepUpIframeProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const completedRef = useRef(false)

  const done = (authenticationTransactionId: string) => {
    if (completedRef.current) return
    completedRef.current = true
    onComplete(authenticationTransactionId)
  }

  const fail = (message?: string) => {
    if (completedRef.current) return
    completedRef.current = true
    onError(message)
  }

  useEffect(() => {
    const form = formRef.current
    if (!form || !stepUpUrl || !accessToken) return

    const allowedOrigin = getAllowedOrigin(stepUpUrl)
    const timeout = setTimeout(() => {
      fail('Verification timed out. Please try again.')
    }, timeoutMs)

    const handler = (event: MessageEvent) => {
      if (allowedOrigin == null || event.origin !== allowedOrigin) return
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
        if (!data?.MessageType) return
        if (data.MessageType === 'stepUp.completion') {
          const transactionId = data.TransactionId ?? data.transactionId
          if (typeof transactionId === 'string' && transactionId.trim() !== '') {
            done(transactionId.trim())
          } else {
            fail('Verification completed but returned an invalid response.')
          }
          return
        }
        if (data.MessageType === 'stepUp.error') {
          fail(typeof data.Message === 'string' ? data.Message : 'Verification failed. Please try again.')
        }
      } catch {
        // ignore parse errors
      }
    }

    window.addEventListener('message', handler)

    try {
      form.submit()
    } catch {
      // JSDOM and some environments do not implement form.submit(); rely on timeout
    }

    return () => {
      clearTimeout(timeout)
      window.removeEventListener('message', handler)
    }
  }, [stepUpUrl, accessToken, timeoutMs, onComplete, onError])

  return (
    <div
      className={
        visible
          ? (className ?? '')
          : 'absolute opacity-0 pointer-events-none'
      }
      style={visible ? undefined : { width: 10, height: 10 }}
      aria-hidden={!visible}
      data-testid="stepup-iframe-container"
    >
      <iframe
        title="3DS verification"
        name="stepUpIframe"
        className={iframeClassName}
        width={visible ? undefined : 10}
        height={visible ? undefined : 10}
        style={visible ? { border: 0 } : { border: 0, display: 'block' }}
      />
      <form ref={formRef} method="POST" target="stepUpIframe" action={stepUpUrl} style={{ display: 'none' }}>
        <input type="hidden" name="JWT" value={accessToken} />
        {/* Cardinal uses these flags to enable stepUp.* postMessage completion events. */}
        <input type="hidden" name="isPostMessageEventsEnabled" value="true" />
        <input type="hidden" name="usePostMessageCompletion" value="true" />
        <input type="hidden" name="useMetaTag" value="true" />
      </form>
    </div>
  )
}

