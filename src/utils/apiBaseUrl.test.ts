import { describe, it, expect, afterEach, vi } from 'vitest'
import { setRuntimeConfigForTests } from '../config/runtimeConfig'
import { getApiBaseUrl, getThreeDsReturnBaseUrl } from './apiBaseUrl'

describe('getApiBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    setRuntimeConfigForTests(null)
  })

  it('prefers runtime config apiBaseUrl over VITE_API_BASE_URL', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://vite.example.com')
    setRuntimeConfigForTests({ apiBaseUrl: 'https://runtime.example.com/' })
    expect(getApiBaseUrl()).toBe('https://runtime.example.com')
  })

  it('returns trimmed value without trailing slash when VITE_API_BASE_URL is set', () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.com/')
    expect(getApiBaseUrl()).toBe('https://api.example.com')
  })

  it('returns window.location.origin when VITE_API_BASE_URL is empty', () => {
    vi.stubEnv('VITE_API_BASE_URL', '')
    expect(getApiBaseUrl()).toBe(window.location.origin)
  })
})

describe('getThreeDsReturnBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    setRuntimeConfigForTests(null)
  })

  it('falls back to the page origin when the API base is localhost (avoids Private Network Access block)', () => {
    setRuntimeConfigForTests({ apiBaseUrl: 'http://localhost:16767' })
    expect(getThreeDsReturnBaseUrl()).toBe(window.location.origin)
  })

  it('falls back to the page origin for private LAN API hosts', () => {
    setRuntimeConfigForTests({ apiBaseUrl: 'http://192.168.1.20:16767' })
    expect(getThreeDsReturnBaseUrl()).toBe(window.location.origin)
  })

  it('keeps a genuinely public API domain', () => {
    setRuntimeConfigForTests({ apiBaseUrl: 'https://api.example.com' })
    expect(getThreeDsReturnBaseUrl()).toBe('https://api.example.com')
  })

  it('returns the page origin when API base is empty', () => {
    setRuntimeConfigForTests({ apiBaseUrl: '' })
    expect(getThreeDsReturnBaseUrl()).toBe(window.location.origin)
  })
})
