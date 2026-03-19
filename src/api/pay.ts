import type { CheckoutErrorResponse } from '../types/session'
import type { CardDetails } from '../components/CardPaymentForm'

const getBaseUrl = (): string => {
  const url = import.meta.env.VITE_API_BASE_URL
  if (url === undefined || url === '') return ''
  return url.replace(/\/$/, '')
}

/** Browser headers required by Cybersource for 3DS (device/enrollment). Send on pay and 3ds-setup. */
function getBrowserHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  }
  if (typeof navigator !== 'undefined') {
    if (navigator.userAgent) headers['User-Agent'] = navigator.userAgent
    if (navigator.language) headers['Accept-Language'] = navigator.language
  }
  if (!headers['Accept']) {
    headers['Accept'] = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  }
  return headers
}

export interface PaySuccessResponse {
  redirectUrl?: string
  transactionReference: string
  /** When true, customer must complete 3DS challenge; stepUpUrl and accessToken are set (Story 4.2). */
  threeDsRequired?: boolean
  stepUpUrl?: string
  accessToken?: string
}

/** Message for retriable errors (NFR-R2): do not redirect; ask user to try again. */
export const RETRIABLE_ERROR_MESSAGE = 'Something went wrong. Please try again.'

/** Response from 3DS Setup (Step 1). Used for DDC iframe; referenceId is sent with Pay (Check Enrollment). */
export interface ThreeDSSetupResponse {
  deviceDataCollectionUrl: string
  accessToken: string
  referenceId: string
}

/**
 * Calls 3DS Setup to get deviceDataCollectionUrl, accessToken, referenceId for DDC iframe.
 * Call when user has entered card; then run DDC and pass referenceId to submitPay.
 */
export async function fetch3DSSetup(
  sessionId: string,
  cardDetails: CardDetails
): Promise<ThreeDSSetupResponse> {
  const base = getBaseUrl()
  const url = `${base}/api/v1/public/checkout/sessions/${encodeURIComponent(sessionId)}/3ds-setup`
  const res = await fetch(url, {
    method: 'POST',
    headers: getBrowserHeaders(),
    credentials: 'omit',
    body: JSON.stringify({ cardDetails }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = data as CheckoutErrorResponse
    throw new PayError(res.status, err.message ?? 'Setup failed', err.code, err.suggestedAction)
  }
  const d = data as ThreeDSSetupResponse
  if (!d.deviceDataCollectionUrl || !d.accessToken || !d.referenceId) {
    throw new PayError(502, 'Invalid setup response', undefined, 'try_again')
  }
  return d
}

/**
 * Submits pay for the given session with the payment token from the hosted form.
 * When threeDsReturnUrl is set, backend may return 3DS step-up (stepUpUrl, accessToken) (Story 4.2).
 * When referenceId is set (after DDC), backend links device data to Check Enrollment.
 * On success returns redirect URL and transaction reference, or 3DS step-up data; on error throws PayError.
 * Network/timeout or 5xx are treated as retriable (NFR-R2): no redirect, show retriable message.
 */
export async function submitPay(
  sessionId: string,
  cardDetails: CardDetails,
  threeDsReturnUrl?: string,
  referenceId?: string
): Promise<PaySuccessResponse> {
  const base = getBaseUrl()
  const url = `${base}/api/v1/public/checkout/sessions/${encodeURIComponent(sessionId)}/pay`
  const body: { cardDetails: CardDetails; threeDsReturnUrl?: string; referenceId?: string } = { cardDetails }
  if (threeDsReturnUrl != null && threeDsReturnUrl.trim() !== '') {
    body.threeDsReturnUrl = threeDsReturnUrl.trim()
  }
  if (referenceId != null && referenceId.trim() !== '') {
    body.referenceId = referenceId.trim()
  }
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: getBrowserHeaders(),
      credentials: 'omit',
      body: JSON.stringify(body),
    })
  } catch (e) {
    throw new PayError(0, RETRIABLE_ERROR_MESSAGE, 'RETRIABLE_ERROR', 'try_again')
  }
  const data = await res.json().catch(() => ({}))
  if (res.ok) {
    const d = data as PaySuccessResponse
    return {
      redirectUrl: d.redirectUrl ?? '',
      transactionReference: d.transactionReference ?? '',
      threeDsRequired: d.threeDsRequired ?? false,
      stepUpUrl: d.stepUpUrl,
      accessToken: d.accessToken,
    }
  }
  const err = data as CheckoutErrorResponse
  const status = res.status
  const message = err.message ?? 'Payment failed'
  const code = err.code ?? (status >= 500 ? 'RETRIABLE_ERROR' : undefined)
  const suggestedAction = err.suggestedAction ?? (status >= 500 ? 'try_again' : undefined)
  if (status >= 500 || code === 'RETRIABLE_ERROR') {
    throw new PayError(status, RETRIABLE_ERROR_MESSAGE, code || 'RETRIABLE_ERROR', 'try_again')
  }
  throw new PayError(status, message, code, suggestedAction)
}

export class PayError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly suggestedAction?: string
  ) {
    super(message)
    this.name = 'PayError'
  }
}

/** Payload from issuer 3DS return (redirect or POST). Story 4.2. */
export interface ThreeDSReturnPayload {
  transactionReference: string
  authenticationTransactionId: string
  responseAccessToken?: string
  signedPares?: string
  signedParesStatusReason?: string
}

/**
 * POST 3DS return payload to backend to complete validation and authorization (Story 4.1/4.2).
 * On success returns redirectUrl and transactionReference; on error throws PayError.
 */
export async function submit3DSReturn(
  sessionId: string,
  payload: ThreeDSReturnPayload
): Promise<PaySuccessResponse> {
  const base = getBaseUrl()
  const url = `${base}/api/v1/public/checkout/sessions/${encodeURIComponent(sessionId)}/3ds-return`
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
      credentials: 'omit',
      body: JSON.stringify(payload),
    })
  } catch (e) {
    throw new PayError(0, RETRIABLE_ERROR_MESSAGE, 'RETRIABLE_ERROR', 'try_again')
  }
  const data = await res.json().catch(() => ({}))
  if (res.ok) {
    const d = data as PaySuccessResponse
    return {
      redirectUrl: d.redirectUrl ?? '',
      transactionReference: d.transactionReference ?? '',
    }
  }
  const err = data as CheckoutErrorResponse
  const status = res.status
  const message = err.message ?? 'Payment could not be completed'
  const code = err.code ?? (status >= 500 ? 'RETRIABLE_ERROR' : undefined)
  const suggestedAction = err.suggestedAction ?? (status >= 500 ? 'try_again' : undefined)
  if (status >= 500 || code === 'RETRIABLE_ERROR') {
    throw new PayError(status, RETRIABLE_ERROR_MESSAGE, code || 'RETRIABLE_ERROR', 'try_again')
  }
  throw new PayError(status, message, code, suggestedAction)
}
