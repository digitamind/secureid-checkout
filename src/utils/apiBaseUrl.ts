import { getRuntimeConfig } from '../config/runtimeConfig'

/**
 * Base URL for checkout HTTP API calls (no trailing slash).
 * Runtime config (`/config.json`) overrides `VITE_API_BASE_URL` at deploy time.
 * When both are unset, uses the current page origin (same host behind nginx /api proxy).
 */
export function getApiBaseUrl(): string {
  const runtime = getRuntimeConfig().apiBaseUrl
  const runtimeConfigured = runtime === undefined || runtime === null ? '' : String(runtime).trim()
  if (runtimeConfigured !== '') {
    return runtimeConfigured.replace(/\/$/, '')
  }
  const raw = import.meta.env.VITE_API_BASE_URL
  const configured = (raw === undefined || raw === null ? '' : String(raw)).trim()
  if (configured !== '') {
    return configured.replace(/\/$/, '')
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return ''
}

/**
 * True when `hostname` is a loopback, link-local, private, or mDNS address.
 * Chrome's Private Network Access blocks requests from a public page to these
 * address spaces, so we must not hand such a host to a third-party iframe.
 */
function isLocalOrPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (host === '::1' || host === '0.0.0.0' || host === '::') return true
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (v4) {
    const a = Number(v4[1])
    const b = Number(v4[2])
    if (a === 127 || a === 10) return true
    if (a === 192 && b === 168) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 169 && b === 254) return true
  }
  return false
}

/**
 * Base URL for the Cardinal 3DS step-up TermUrl (no trailing slash).
 */
export function getThreeDsReturnBaseUrl(): string {
  const base = getApiBaseUrl()
  if (typeof window === 'undefined' || !window.location?.origin) {
    return base
  }
  try {
    if (isLocalOrPrivateHostname(new URL(base).hostname)) {
      return window.location.origin
    }
  } catch {
    return window.location.origin
  }
  return base
}
