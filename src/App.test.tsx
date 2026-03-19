import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

describe('App', () => {
  it('renders checkout route for /checkout/:sessionId', () => {
    render(
      <MemoryRouter initialEntries={['/checkout/SESS-ABC']}>
        <App />
      </MemoryRouter>
    )
    // CheckoutPage shows loading when sessionId is present (route matched)
    expect(screen.getByTestId('loading-state')).toBeInTheDocument()
  })

  it('renders home message at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    )
    expect(screen.getByText(/SecureID Checkout/)).toBeInTheDocument()
    expect(screen.getByText(/checkout\/:sessionId/)).toBeInTheDocument()
  })
})
