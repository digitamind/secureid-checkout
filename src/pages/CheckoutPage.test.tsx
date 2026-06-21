import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { CheckoutPage } from './CheckoutPage'
import * as sessionApi from '../api/session'

vi.mock('../api/session', async (importOriginal) => {
  const actual = await importOriginal<typeof sessionApi>()
  return {
    ...actual,
    fetchSession: vi.fn(),
  }
})

const fetchSessionMock = vi.mocked(sessionApi.fetchSession)
const SessionError = sessionApi.SessionError

function renderCheckoutPage(sessionId: string) {
  return render(
    <MemoryRouter initialEntries={[`/checkout/${sessionId}`]}>
      <Routes>
        <Route path="/checkout/:sessionId" element={<CheckoutPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('CheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading state while fetching session', async () => {
    fetchSessionMock.mockImplementation(() => new Promise(() => {}))
    renderCheckoutPage('SESS-123')
    expect(screen.getByTestId('loading-state')).toBeInTheDocument()
  })

  it('displays amount, currency and description on success', async () => {
    fetchSessionMock.mockResolvedValue({
      sessionId: 'SESS-123',
      amount: 99.99,
      currency: 'USD',
      description: 'Order #42',
    })
    renderCheckoutPage('SESS-123')
    expect(await screen.findByTestId('session-amount')).toBeInTheDocument()
    expect(screen.getByText(/99\.99/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Amount:.*USD/)).toBeInTheDocument()
    expect(screen.getByTestId('session-description')).toHaveTextContent('Order #42')
    expect(screen.getByTestId('checkout-actions')).toBeInTheDocument()
    expect(screen.getByTestId('pay-button')).toBeInTheDocument()
  })

  it('displays amount and currency when description is empty', async () => {
    fetchSessionMock.mockResolvedValue({
      sessionId: 'SESS-456',
      amount: 50,
      currency: 'EUR',
      description: null,
    })
    renderCheckoutPage('SESS-456')
    expect(await screen.findByTestId('session-amount')).toBeInTheDocument()
    expect(screen.getByLabelText(/Amount:/)).toHaveTextContent('50')
    expect(screen.queryByTestId('session-description')).not.toBeInTheDocument()
  })

  it('shows error state on fetch failure', async () => {
    fetchSessionMock.mockRejectedValue(new SessionError(404, 'Session not found', 'SESSION_NOT_FOUND', 'back_to_merchant'))
    renderCheckoutPage('SESS-BAD')
    expect(await screen.findByTestId('error-state')).toBeInTheDocument()
    expect(screen.getByText(/Session not found/)).toBeInTheDocument()
    expect(screen.getByText(/back to merchant/i)).toBeInTheDocument()
  })

  it('shows error state on generic error', async () => {
    fetchSessionMock.mockRejectedValue(new Error('Network error'))
    renderCheckoutPage('SESS-123')
    expect(await screen.findByTestId('error-state')).toBeInTheDocument()
    expect(screen.getByText(/Network error/)).toBeInTheDocument()
  })

  it('renders payment successful when session is already paid', async () => {
    fetchSessionMock.mockResolvedValue({
      sessionId: 'SESS-PAID',
      amount: 99.99,
      currency: 'USD',
      description: 'Order #42',
      returnUrl: 'https://merchant.com/checkout-success',
      paymentStatus: 'CAPTURED',
      transactionReference: 'TX-PAID-1',
    })

    renderCheckoutPage('SESS-PAID')

    expect(await screen.findByTestId('checkout-outcome')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Payment successful/i })).toBeInTheDocument()
    expect(screen.queryByTestId('pay-button')).not.toBeInTheDocument()
  })
})
