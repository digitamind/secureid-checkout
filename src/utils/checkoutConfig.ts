import { getRuntimeConfig } from '../config/runtimeConfig'

const DEFAULT_REDIRECT_DELAY_MS = 4000
const MIN_REDIRECT_DELAY_MS = 1000
const MAX_REDIRECT_DELAY_MS = 30000

export function getMerchantRedirectDelayMs(): number {
  const runtime = getRuntimeConfig().merchantRedirectDelayMs
  if (runtime !== undefined && runtime !== null && Number.isFinite(Number(runtime))) {
    const rounded = Math.round(Number(runtime))
    return Math.max(MIN_REDIRECT_DELAY_MS, Math.min(MAX_REDIRECT_DELAY_MS, rounded))
  }
  const raw = import.meta.env.VITE_MERCHANT_REDIRECT_DELAY_MS
  const parsed = Number(raw)
  if (!Number.isFinite(parsed)) return DEFAULT_REDIRECT_DELAY_MS
  const rounded = Math.round(parsed)
  return Math.max(MIN_REDIRECT_DELAY_MS, Math.min(MAX_REDIRECT_DELAY_MS, rounded))
}

export function toRedirectCountdownSeconds(delayMs: number): number {
  return Math.max(1, Math.ceil(delayMs / 1000))
}

/** URL for "Go home" when no merchant return URL is configured. Defaults to app root. */
export function getHomeUrl(): string {
  const runtime = getRuntimeConfig().homeUrl
  if (runtime !== undefined && runtime !== null && String(runtime).trim() !== '') {
    return String(runtime).trim()
  }
  const url = import.meta.env.VITE_HOME_URL
  if (url !== undefined && url !== null && String(url).trim() !== '') {
    return String(url).trim()
  }
  return '/'
}

export function getCybersourceScriptUrl(): string {
  const runtime = getRuntimeConfig().cybersourceScriptUrl
  if (runtime !== undefined && runtime !== null && String(runtime).trim() !== '') {
    return String(runtime).trim()
  }
  const url = import.meta.env.VITE_CYBERSOURCE_SCRIPT_URL
  if (url !== undefined && url !== null && String(url).trim() !== '') {
    return String(url).trim()
  }
  return ''
}
