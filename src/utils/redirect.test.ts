import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { buildCancelRedirectUrl, buildMerchantRedirectUrl } from './redirect'

describe('buildCancelRedirectUrl', () => {
  const originalLocation = window.location

  beforeEach(() => {
    // jsdom has origin; we need consistent base for relative URLs
    Object.defineProperty(window, 'location', {
      value: { origin: 'https://checkout.example.com' },
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    })
  })

  it('appends status=cancelled and sessionId to absolute URL', () => {
    const url = buildCancelRedirectUrl('https://merchant.com/cancel', 'SESS-ABC')
    expect(url).toContain('status=cancelled')
    expect(url).toContain('sessionId=SESS-ABC')
    expect(url).toMatch(/^https:\/\/merchant\.com\/cancel/)
  })

  it('preserves existing query params and adds new ones', () => {
    const url = buildCancelRedirectUrl('https://merchant.com/return?foo=bar', 'SESS-123')
    expect(url).toContain('foo=bar')
    expect(url).toContain('status=cancelled')
    expect(url).toContain('sessionId=SESS-123')
  })

  it('resolves relative cancelUrl against current origin', () => {
    const url = buildCancelRedirectUrl('/merchant/cancel', 'SESS-X')
    expect(url).toMatch(/https:\/\/checkout\.example\.com\/merchant\/cancel/)
    expect(url).toContain('status=cancelled')
    expect(url).toContain('sessionId=SESS-X')
  })
})

describe('buildMerchantRedirectUrl', () => {
  const originalLocation = window.location

  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      value: { origin: 'https://checkout.example.com' },
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
    })
  })

  it('includes status and sessionId', () => {
    const url = buildMerchantRedirectUrl('https://m.com/done', { sessionId: 'SESS-1', status: 'expired' })
    expect(url).toContain('status=expired')
    expect(url).toContain('sessionId=SESS-1')
  })

  it('includes transactionReference when provided', () => {
    const url = buildMerchantRedirectUrl('https://m.com/ok', {
      sessionId: 'SESS-2',
      status: 'success',
      transactionReference: 'TXN-ABC',
    })
    expect(url).toContain('transactionReference=TXN-ABC')
    expect(url).toContain('status=success')
  })
})
