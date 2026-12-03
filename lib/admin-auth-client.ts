// Client-side in-memory admin session token store.
// Intentionally kept strictly in JS memory (never localStorage or sessionStorage).

let inMemoryAdminToken: string | null = null
let unauthorizedListener: (() => void) | null = null

export function setAdminSessionToken(token: string | null): void {
  inMemoryAdminToken = token && token.trim() ? token.trim() : null
}

export function getAdminSessionToken(): string | null {
  return inMemoryAdminToken
}

export function getAdminAuthHeaders(): Record<string, string> {
  if (!inMemoryAdminToken) return {}
  return { Authorization: `Bearer ${inMemoryAdminToken}` }
}

export function onAdminUnauthorized(listener: (() => void) | null): void {
  unauthorizedListener = listener
}

export function notifyAdminUnauthorized(): void {
  inMemoryAdminToken = null
  if (unauthorizedListener) {
    unauthorizedListener()
  }
}
