import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { PaymentOutcomeState, type PaymentOutcomePayload } from './PaymentOutcomeState'

describe('PaymentOutcomeState', () => {
  let locationHref: string
  const originalLocation = window.location

  beforeEach(() => {
    vi.stubEnv('VITE_MERCHANT_REDIRECT_DELAY_MS', '2000')
    locationHref = ''
    Object.defineProperty(window, 'location', {
      value: {
        ...originalLocation,
        get href() {
          return locationHref
        },
        set href(v: string) {
          locationHref = v
        },
      },
      writable: true,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
    Object.defineProperty(window, 'location', { value: originalLocation, writable: true })
  })

  it('renders success state with heading and proceed button', () => {
    const outcome: PaymentOutcomePayload = {
      type: 'success',
      message: 'Payment approved. You can now continue to the merchant website.',
      redirectUrl: 'https://merchant.com/success?ref=TX-1',
      transactionReference: 'TX-1',
    }

    render(<PaymentOutcomeState outcome={outcome} />)

    expect(screen.getByRole('heading', { name: 'Payment successful' })).toBeInTheDocument()
    expect(screen.getByTestId('proceed-merchant-button')).toBeInTheDocument()
    expect(screen.getByText('TX-1')).toBeInTheDocument()
    expect(screen.getByTestId('copy-reference-button')).toBeInTheDocument()
  })

  it('renders cancelled state with heading and back button', () => {
    const outcome: PaymentOutcomePayload = {
      type: 'cancelled',
      message: 'Payment cancelled. You can return to the merchant to continue shopping.',
      redirectUrl: 'https://merchant.com/checkout-cancel?status=cancelled&sessionId=SESS-ABC',
    }

    render(<PaymentOutcomeState outcome={outcome} />)

    expect(screen.getByRole('heading', { name: 'Payment cancelled' })).toBeInTheDocument()
    expect(screen.getByTestId('cancel-back-merchant-button')).toBeInTheDocument()
  })

  it('shows Close window and Go home when redirectUrl is missing', () => {
    const outcome: PaymentOutcomePayload = {
      type: 'success',
      message: 'Payment approved. You can now continue to the merchant website.',
      redirectUrl: null,
      transactionReference: 'TX-2',
    }

    render(<PaymentOutcomeState outcome={outcome} />)

    expect(screen.queryByTestId('proceed-merchant-button')).not.toBeInTheDocument()
    expect(screen.queryByText(/Redirecting in/i)).not.toBeInTheDocument()
    expect(screen.getByTestId('close-window-button')).toHaveTextContent('Close window')
    expect(screen.getByTestId('go-home-button')).toHaveTextContent('Go home')
  })

  it('auto-redirects after the configured delay', async () => {
    vi.useFakeTimers()

    const redirectUrl = 'https://merchant.com/success?ref=TX-3'
    const outcome: PaymentOutcomePayload = {
      type: 'success',
      message: 'Payment approved. You can now continue to the merchant website.',
      redirectUrl,
      transactionReference: 'TX-3',
    }

    render(<PaymentOutcomeState outcome={outcome} />)

    expect(locationHref).toBe('')

    // Flush effect/microtasks so timers are scheduled
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(locationHref).toBe(redirectUrl)
  })
})

