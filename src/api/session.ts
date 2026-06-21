import type { CheckoutSession, CheckoutErrorResponse } from '../types/session'
import { getApiBaseUrl } from '../utils/apiBaseUrl'

/**
 * Fetches public session data. No auth required.
 * When `VITE_API_BASE_URL` is unset, requests use the current page origin; in dev, keep it unset so Vite proxies `/api` (avoids CORS).
 * @throws on network error or non-2xx response (body may be CheckoutErrorResponse)
 */
export async function fetchSession(sessionId: string): Promise<CheckoutSession> {
  const base = getApiBaseUrl()
  const url = `${base}/api/v1/public/checkout/sessions/${encodeURIComponent(sessionId)}`
  const res = await fetch(url, {
    credentials: 'omit',
    headers: { 'ngrok-skip-browser-warning': 'true' },
  })
  // If CORS blocks the response, status is 0 and body is opaque; avoid res.json() then
  if (res.status === 0) {
    throw new SessionError(
      0,
      'Could not reach the server. In development, ensure the backend runs and the dev server proxies /api to it.',
      undefined,
      'back_to_merchant'
    )
  }
  const contentType = res.headers.get('content-type') ?? ''
  const data =
    contentType.includes('application/json')
      ? await res.json().catch(() => ({}))
      : {}
  if (!res.ok) {
    const err = data as CheckoutErrorResponse
    throw new SessionError(res.status, err.message ?? 'Failed to load session', err.code, err.suggestedAction, err.returnUrl ?? undefined, err.cancelUrl ?? undefined)
  }
  return normalizeSession(data)
}

/** Unwrap optional { data } and coerce amount/currency so UI never sees NaN. */
function normalizeSession(raw: unknown): CheckoutSession {
  const obj = (raw != null && typeof raw === 'object' && 'data' in raw && raw.data != null)
    ? (raw as { data: Record<string, unknown> }).data
    : (raw as Record<string, unknown>)
  const amount = obj?.amount
  const num = typeof amount === 'number' && Number.isFinite(amount)
    ? amount
    : Number(amount)
  return {
    sessionId: String(obj?.sessionId ?? ''),
    amount: Number.isFinite(num) ? num : 0,
    currency: typeof obj?.currency === 'string' && obj.currency ? obj.currency : 'USD',
    description: obj?.description != null ? String(obj.description) : null,
    returnUrl: obj?.returnUrl != null ? String(obj.returnUrl) : null,
    cancelUrl: obj?.cancelUrl != null ? String(obj.cancelUrl) : null,
    paymentStatus: obj?.paymentStatus != null ? String(obj.paymentStatus) : null,
    transactionReference: obj?.transactionReference != null ? String(obj.transactionReference) : null,
  }
}

export class SessionError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly suggestedAction?: string,
    public readonly returnUrl?: string,
    public readonly cancelUrl?: string
  ) {
    super(message)
    this.name = 'SessionError'
  }
}
