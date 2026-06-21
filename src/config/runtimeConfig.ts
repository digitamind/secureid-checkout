export interface RuntimeConfig {
  apiBaseUrl?: string
  homeUrl?: string
  merchantRedirectDelayMs?: number
  cybersourceScriptUrl?: string
}

let cached: RuntimeConfig | null = null

export async function loadRuntimeConfig(): Promise<RuntimeConfig> {
  if (cached) return cached
  try {
    const res = await fetch('/config.json', { cache: 'no-store' })
    if (res.ok) {
      cached = (await res.json()) as RuntimeConfig
      return cached
    }
  } catch {
    // Dev / tests: /config.json may be absent; fall back to import.meta.env
  }
  cached = {}
  return cached
}

export function getRuntimeConfig(): RuntimeConfig {
  return cached ?? {}
}

/** @internal test helper */
export function setRuntimeConfigForTests(config: RuntimeConfig | null): void {
  cached = config
}
