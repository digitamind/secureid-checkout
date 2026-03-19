import { useEffect, useRef } from 'react'

/**
 * Allowed postMessage origin: derived from the DDC URL returned by auth setup so we accept
 * messages only from the same origin we POST the form to (no hardcoded Cardinal URLs).
 */
function getAllowedOrigin(deviceDataCollectionUrl: string): string | null {
  try {
    const url = new URL(deviceDataCollectionUrl)
    return url.origin
  } catch {
    return null
  }
}

export interface DDCIframeProps {
  deviceDataCollectionUrl: string
  accessToken: string
  onComplete: () => void
  /** Max ms to wait for profile.completed before calling onComplete anyway. Default 10000. */
  timeoutMs?: number
}

/**
 * Renders the invisible Device Data Collection iframe and POSTs JWT to the DDC URL.
 * Listens for postMessage "profile.completed" from Cardinal, then calls onComplete.
 * Also calls onComplete after timeoutMs if no message received.
 */
export function DDCIframe({
  deviceDataCollectionUrl,
  accessToken,
  onComplete,
  timeoutMs = 10000,
}: DDCIframeProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const completedRef = useRef(false)

  const done = () => {
    if (completedRef.current) return
    completedRef.current = true
    onComplete()
  }

  useEffect(() => {
    const form = formRef.current
    if (!form || !deviceDataCollectionUrl || !accessToken) return

    const allowedOrigin = getAllowedOrigin(deviceDataCollectionUrl)
    const t = setTimeout(done, timeoutMs)

    const handler = (event: MessageEvent) => {
      if (allowedOrigin == null || event.origin !== allowedOrigin) return
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data
        if (data?.MessageType === 'profile.completed' && data?.Status === true) {
          done()
        }
      } catch {
        // ignore parse errors
      }
    }
    window.addEventListener('message', handler)

    try {
      form.submit()
    } catch {
      // JSDOM and some environments do not implement form.submit(); timeout will still call onComplete
    }

    return () => {
      clearTimeout(t)
      window.removeEventListener('message', handler)
    }
  }, [deviceDataCollectionUrl, accessToken, timeoutMs, onComplete])

  return (
    <div className="absolute opacity-0 pointer-events-none" style={{ width: 10, height: 10 }} aria-hidden>
      <iframe
        title="Device data collection"
        name="ddcCollectionIframe"
        width={10}
        height={10}
        style={{ border: 0, display: 'block' }}
      />
      <form
        ref={formRef}
        method="POST"
        target="ddcCollectionIframe"
        action={deviceDataCollectionUrl}
        style={{ display: 'none' }}
      >
        <input type="hidden" name="JWT" value={accessToken} />
      </form>
    </div>
  )
}
