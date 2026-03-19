import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Checkout3DSReturnPage } from './Checkout3DSReturnPage'
import * as payApi from '../api/pay'

vi.mock('../api/pay', () => ({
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

const submit3DSReturnMock = vi.mocked(payApi.submit3DSReturn)

function renderPage(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/checkout/:sessionId/3ds-return" element={<Checkout3DSReturnPage />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('Checkout3DSReturnPage', () => {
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

  it('shows success state and proceed button before redirect', async () => {
    submit3DSReturnMock.mockResolvedValue({
      redirectUrl: 'https://merchant.com/ok?status=success',
      transactionReference: 'TX-3DS-1',
    })
    renderPage('/checkout/SESS-1/3ds-return?transactionReference=TX-3DS-1&authenticationTransactionId=AUTH-1')
    expect(await screen.findByTestId('3ds-success-state')).toBeInTheDocument()
    expect(screen.getByTestId('3ds-proceed-merchant')).toBeInTheDocument()
    expect(locationHref).toBe('')
  })

  it('auto-redirects after configured delay', async () => {
    vi.useFakeTimers()
    submit3DSReturnMock.mockResolvedValue({
      redirectUrl: 'https://merchant.com/ok?status=success',
      transactionReference: 'TX-3DS-2',
    })
    renderPage('/checkout/SESS-1/3ds-return?transactionReference=TX-3DS-2&authenticationTransactionId=AUTH-2')
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(screen.getByTestId('3ds-success-state')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(locationHref).toBe('https://merchant.com/ok?status=success')
  })
})

