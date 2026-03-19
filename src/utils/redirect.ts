const getBase = () => (typeof window !== 'undefined' ? window.location.origin : 'http://localhost')

/**
 * Builds the full URL for cancel redirect with status and sessionId query params.
 * Handles absolute and relative cancelUrl.
 */
export function buildCancelRedirectUrl(cancelUrl: string, sessionId: string): string {
  return buildMerchantRedirectUrl(cancelUrl, { sessionId, status: 'cancelled' })
}

/**
 * Builds redirect URL to merchant with agreed query params (FR24, NFR-I3).
 * status: success | cancelled | expired | already_completed
 */
export function buildMerchantRedirectUrl(
  baseUrl: string,
  params: { sessionId: string; status: string; transactionReference?: string }
): string {
  const url = baseUrl.startsWith('http://') || baseUrl.startsWith('https://')
    ? new URL(baseUrl)
    : new URL(baseUrl, getBase())
  url.searchParams.set('status', params.status)
  url.searchParams.set('sessionId', params.sessionId)
  if (params.transactionReference != null && params.transactionReference !== '') {
    url.searchParams.set('transactionReference', params.transactionReference)
  }
  return url.toString()
}
