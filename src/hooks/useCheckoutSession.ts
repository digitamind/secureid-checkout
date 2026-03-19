import { useEffect, useState } from 'react'
import { fetchSession, SessionError } from '../api/session'
import type { CheckoutSession } from '../types/session'

export type SessionState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; session: CheckoutSession }
  | { status: 'error'; message: string; suggestedAction?: string; sessionId?: string; returnUrl?: string; cancelUrl?: string; code?: string }

export function useCheckoutSession(sessionId: string | undefined): SessionState {
  const [state, setState] = useState<SessionState>({ status: 'idle' })

  useEffect(() => {
    if (!sessionId || sessionId.trim() === '') {
      setState({ status: 'idle' })
      return
    }
    setState({ status: 'loading' })
    fetchSession(sessionId)
      .then((session) => setState({ status: 'success', session }))
      .catch((err: unknown) => {
        if (err instanceof SessionError) {
          setState({
            status: 'error',
            message: err.message,
            suggestedAction: err.suggestedAction,
            sessionId,
            returnUrl: err.returnUrl,
            cancelUrl: err.cancelUrl,
            code: err.code,
          })
        } else {
          setState({
            status: 'error',
            message: err instanceof Error ? err.message : 'Something went wrong',
          })
        }
      })
  }, [sessionId])

  return state
}
