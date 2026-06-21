/**
 * Public checkout session (GET /public/checkout/sessions/:sessionId).
 * Matches backend PublicCheckoutSessionResponse.
 */
export interface CheckoutSession {
  sessionId: string
  amount: number
  currency: string
  description?: string | null
  returnUrl?: string | null
  cancelUrl?: string | null
  /** Optional: only set for already-paid sessions (CAPTURED/AUTHORIZED). */
  paymentStatus?: string | null
  /** Optional: payment transaction reference to show in success UI. */
  transactionReference?: string | null
}

/**
 * Error response from session or pay endpoint.
 */
export interface CheckoutErrorResponse {
  code: string
  message: string
  suggestedAction?: string
  returnUrl?: string | null
  cancelUrl?: string | null
}
