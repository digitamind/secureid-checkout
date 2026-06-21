import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useEffect } from 'react'
import { CheckoutActions } from './CheckoutActions'
import type { CheckoutSession } from '../types/session'
import * as payApi from '../api/pay'
import type { CardDetails } from './CardPaymentForm'

vi.mock('./DDCIframe', () => ({
  DDCIframe: ({ onComplete }: { onComplete: () => void }) => {
    useEffect(() => {
      onComplete()
    }, [onComplete])
    return null
  },
}))

vi.mock('./StepUpIframe', () => ({
  StepUpIframe: ({ onComplete }: { onComplete: (authenticationTransactionId: string) => void }) => {
    useEffect(() => {
      onComplete('auth-tx-1')
    }, [onComplete])
    return <div data-testid="stepup-iframe-mock" />
  },
}))

vi.mock('../api/pay', () => ({
  submitPay: vi.fn(),
  fetch3DSSetup: vi.fn(),
  submit3DSReturn: vi.fn(),
  PayError: class PayError extends Error {
    constructor(
      public status: number,
      message: string,
      public code?: string,
      public suggestedAction?: string
    ) {
      super(message)
      this.name = 'PayError'
    }
  },
}))

describe('CheckoutActions', () => {
  let locationHref: string
  const originalLocation = window.location

  beforeEach(() => {
    vi.stubEnv('VITE_MERCHANT_REDIRECT_DELAY_MS', '2500')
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

  it('renders Pay (disabled) and Cancel when session has cancelUrl', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-1',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    render(<CheckoutActions session={session} onOutcome={vi.fn()} />)
    expect(screen.getByTestId('pay-button')).toBeInTheDocument()
    expect(screen.getByTestId('pay-button')).toBeDisabled()
    expect(screen.getByTestId('cancel-button')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /pay/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cancel and return/i })).toBeInTheDocument()
  })

  it('redirects to cancelUrl with status and sessionId on Cancel click', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-ABC',
      amount: 99,
      currency: 'EUR',
      cancelUrl: 'https://merchant.com/checkout-cancel',
    }
    const onOutcome = vi.fn()
    render(<CheckoutActions session={session} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('cancel-button'))
    expect(onOutcome).toHaveBeenCalledTimes(1)
    const payload = onOutcome.mock.calls[0][0]
    expect(payload.type).toBe('cancelled')
    expect(payload.message).toMatch(/Payment cancelled/i)
    expect(payload.redirectUrl).toContain('https://merchant.com/checkout-cancel')
    expect(payload.redirectUrl).toContain('status=cancelled')
    expect(payload.redirectUrl).toContain('sessionId=SESS-ABC')
  })

  it('shows Back to Merchant when session has no cancelUrl', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-2',
      amount: 0,
      currency: 'USD',
      cancelUrl: null,
    }
    render(<CheckoutActions session={session} onOutcome={vi.fn()} />)
    expect(screen.getByTestId('pay-button')).toBeInTheDocument()
    expect(screen.queryByTestId('cancel-button')).not.toBeInTheDocument()
    expect(screen.getByTestId('back-to-merchant-label')).toHaveTextContent('Back to Merchant')
  })

  it('tab order: Pay first, then Cancel', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-3',
      amount: 5,
      currency: 'GBP',
      cancelUrl: 'https://merchant.com/back',
    }
    render(<CheckoutActions session={session} onOutcome={vi.fn()} />)
    const pay = screen.getByTestId('pay-button')
    const cancel = screen.getByTestId('cancel-button')
    expect(pay.tabIndex).toBe(0)
    expect(cancel.tabIndex).toBe(0)
    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toBe(pay)
    expect(buttons[1]).toBe(cancel)
  })

  it('enables Pay when card details provider is present', () => {
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={vi.fn()} />)
    expect(screen.getByTestId('pay-button')).not.toBeDisabled()
  })

  it('calls submitPay and redirects on Pay success', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt-setup',
      referenceId: 'ref-1',
    })
    vi.mocked(payApi.submitPay).mockResolvedValue({
      redirectUrl: 'https://merchant.com/success?ref=TX-1',
      transactionReference: 'TX-1',
    })
    const onOutcome = vi.fn()
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    await waitFor(() => {
      expect(payApi.fetch3DSSetup).toHaveBeenCalledWith('SESS-PAY', card)
    })
    await waitFor(() => {
      expect(payApi.submitPay).toHaveBeenCalledWith('SESS-PAY', card, expect.any(String), 'ref-1')
    })
    expect(onOutcome).toHaveBeenCalledTimes(1)
    expect(onOutcome.mock.calls[0][0]).toMatchObject({
      type: 'success',
      redirectUrl: 'https://merchant.com/success?ref=TX-1',
      transactionReference: 'TX-1',
    })
  })

  it('shows 3DS security message when pay returns threeDsRequired', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt-setup',
      referenceId: 'ref-3ds',
    })
    vi.mocked(payApi.submitPay).mockResolvedValue({
      transactionReference: 'CHK-3DS-1',
      threeDsRequired: true,
      stepUpUrl: 'https://acs.example/stepup',
      accessToken: 'token-3ds',
    })
    vi.mocked(payApi.submit3DSReturn).mockResolvedValue({
      redirectUrl: 'https://merchant.com/success?ref=CHK-3DS-1',
      transactionReference: 'CHK-3DS-1',
    })
    const onOutcome = vi.fn()
    const session: CheckoutSession = {
      sessionId: 'SESS-3DS',
      amount: 50,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    await waitFor(() => {
      expect(payApi.fetch3DSSetup).toHaveBeenCalledWith('SESS-3DS', card)
    })
    await waitFor(() => {
      expect(screen.getByTestId('3ds-challenge-modal')).toBeInTheDocument()
      expect(screen.getByText(/Verify your payment/i)).toBeInTheDocument()
      expect(screen.getByText(/Your bank may ask you to confirm this payment/i)).toBeInTheDocument()
      expect(screen.getByTestId('stepup-iframe-mock')).toBeInTheDocument()
    })
    expect(screen.getByTestId('pay-button')).toBeDisabled()
    expect(payApi.submitPay).toHaveBeenCalledWith('SESS-3DS', card, expect.stringContaining('/api/v1/public/checkout/sessions/SESS-3DS/3ds-return'), 'ref-3ds')
    await waitFor(() => {
      expect(payApi.submit3DSReturn).toHaveBeenCalledWith('SESS-3DS', {
        transactionReference: 'CHK-3DS-1',
        authenticationTransactionId: 'auth-tx-1',
      })
    })
    await waitFor(() => {
      expect(onOutcome).toHaveBeenCalled()
    })
  })

  it('does not redirect on success inside CheckoutActions', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt',
      referenceId: 'ref-2',
    })
    const onOutcome = vi.fn()
    vi.mocked(payApi.submitPay).mockResolvedValue({
      redirectUrl: 'https://merchant.com/success?ref=TX-2',
      transactionReference: 'TX-2',
    })
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    await waitFor(() => {
      expect(onOutcome).toHaveBeenCalled()
    })
    expect(locationHref).toBe('')
    expect(onOutcome.mock.calls[0][0]).toMatchObject({
      type: 'success',
      redirectUrl: 'https://merchant.com/success?ref=TX-2',
      transactionReference: 'TX-2',
    })
  })

  it('sets redirectUrl to null on success when redirectUrl is missing', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt',
      referenceId: 'ref-3',
    })
    const onOutcome = vi.fn()
    vi.mocked(payApi.submitPay).mockResolvedValue({
      redirectUrl: '',
      transactionReference: 'TX-3',
    })
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    await waitFor(() => {
      expect(onOutcome).toHaveBeenCalled()
    })
    expect(onOutcome.mock.calls[0][0]).toMatchObject({
      type: 'success',
      redirectUrl: null,
      transactionReference: 'TX-3',
    })
  })

  it('shows pay error when 3DS setup fails', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockRejectedValue(new payApi.PayError(502, 'Setup failed', undefined, 'try_again'))
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={vi.fn()} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    await waitFor(() => {
      expect(screen.getByTestId('pay-error')).toBeInTheDocument()
      expect(screen.getByText(/Setup failed/)).toBeInTheDocument()
    })
  })

  it('shows pay error and Try again on pay failure', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt',
      referenceId: 'ref-fail',
    })
    vi.mocked(payApi.submitPay).mockRejectedValue(
      new (payApi.PayError as any)(400, 'Card declined', 'CARD_DECLINED', 'try_again')
    )
    const onOutcome = vi.fn()
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    expect(await screen.findByTestId('pay-error')).toBeInTheDocument()
    expect(screen.getByText('Card declined')).toBeInTheDocument()
    expect(screen.getByTestId('pay-error-try-again')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('pay-error-try-again'))
    expect(screen.queryByTestId('pay-error')).not.toBeInTheDocument()
  })

  it('shows Back to merchant on pay error when suggestedAction is back_to_merchant', async () => {
    vi.mocked(payApi.fetch3DSSetup).mockResolvedValue({
      deviceDataCollectionUrl: 'https://example.com/ddc',
      accessToken: 'jwt',
      referenceId: 'ref-back',
    })
    vi.mocked(payApi.submitPay).mockRejectedValue(
      new (payApi.PayError as any)(403, 'Session expired', 'SESSION_EXPIRED', 'back_to_merchant')
    )
    const onOutcome = vi.fn()
    const session: CheckoutSession = {
      sessionId: 'SESS-PAY',
      amount: 10,
      currency: 'USD',
      cancelUrl: 'https://merchant.com/cancel',
    }
    const card: CardDetails = {
      number: '4111111111111111',
      expirationMonth: '12',
      expirationYear: '2030',
      securityCode: '123',
    }
    render(<CheckoutActions session={session} getCardDetails={() => card} onOutcome={onOutcome} />)
    fireEvent.click(screen.getByTestId('pay-button'))
    expect(await screen.findByTestId('pay-error-back')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('pay-error-back'))
    expect(locationHref).toContain('https://merchant.com/cancel')
    expect(locationHref).toContain('status=cancelled')
  })
})
