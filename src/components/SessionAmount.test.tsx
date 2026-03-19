import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SessionAmount } from './SessionAmount'
import type { CheckoutSession } from '../types/session'

describe('SessionAmount', () => {
  it('renders formatted amount and currency', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-1',
      amount: 123.45,
      currency: 'USD',
    }
    render(<SessionAmount session={session} />)
    expect(screen.getByTestId('session-amount')).toBeInTheDocument()
    const amountEl = screen.getByLabelText(/Amount:/)
    expect(amountEl).toHaveTextContent('123.45')
    expect(amountEl.getAttribute('aria-label')).toContain('USD')
  })

  it('renders description when present', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-2',
      amount: 10,
      currency: 'EUR',
      description: 'Donation',
    }
    render(<SessionAmount session={session} />)
    expect(screen.getByTestId('session-description')).toHaveTextContent('Donation')
  })

  it('does not render description when null or empty', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-3',
      amount: 0,
      currency: 'GBP',
      description: '',
    }
    render(<SessionAmount session={session} />)
    expect(screen.queryByTestId('session-description')).not.toBeInTheDocument()
  })
})
