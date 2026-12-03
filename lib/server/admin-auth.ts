import crypto from 'crypto'
import { promises as fs } from 'fs'
import path from 'path'
import type { NextRequest } from 'next/server'

export const AUTHORIZED_ADMIN_EMAIL = 'reformedbookshouse@gmail.com'

const DATA_DIR = path.join(process.cwd(), 'data')
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json')
const SESSION_TTL_SECONDS = 60 * 60 * 12 // 12 hours
const MAX_FAILED_ATTEMPTS = 10
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000 // 15 minutes

interface StoredAdminAuth {
  email: string
  algorithm: 'scrypt'
  salt: string
  passwordHash: string
  createdAt: string
}

export interface AdminSessionPayload {
  sub: string
  role: 'admin'
  iat: number
  exp: number
}

interface RateLimitEntry {
  count: number
  windowStart: number
}

declare global {
  // eslint-disable-next-line no-var
  var __rbhAdminSessionSecret: Buffer | undefined
  // eslint-disable-next-line no-var
  var __rbhAdminRateLimit: Map<string, RateLimitEntry> | undefined
}

function getSessionSecret(): Buffer {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim()
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest()
  }
  if (!globalThis.__rbhAdminSessionSecret) {
    globalThis.__rbhAdminSessionSecret = crypto.randomBytes(32)
  }
  return globalThis.__rbhAdminSessionSecret
}

function getRateLimitMap(): Map<string, RateLimitEntry> {
  if (!globalThis.__rbhAdminRateLimit) {
    globalThis.__rbhAdminRateLimit = new Map<string, RateLimitEntry>()
  }
  return globalThis.__rbhAdminRateLimit
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  return req.headers.get('x-real-ip')?.trim() || 'local'
}

export function isRateLimited(ip: string): boolean {
  const map = getRateLimitMap()
  const entry = map.get(ip)
  if (!entry) return false
  const now = Date.now()
  if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    map.delete(ip)
    return false
  }
  return entry.count >= MAX_FAILED_ATTEMPTS
}

export function recordAuthFailure(ip: string): void {
  const map = getRateLimitMap()
  const now = Date.now()
  const existing = map.get(ip)
  if (!existing || now - existing.windowStart > RATE_LIMIT_WINDOW_MS) {
    map.set(ip, { count: 1, windowStart: now })
  } else {
    existing.count += 1
  }
}

export function clearAuthFailures(ip: string): void {
  getRateLimitMap().delete(ip)
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isAuthorizedAdminEmail(email: string): boolean {
  return normalizeEmail(email) === AUTHORIZED_ADMIN_EMAIL
}

export function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE?.trim() || ''
  if (!raw || raw === 'MY_ADMIN_PASSCODE') return ''
  return raw
}

async function readAuthFile(): Promise<StoredAdminAuth | null> {
  try {
    const raw = await fs.readFile(AUTH_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<StoredAdminAuth>
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.passwordHash === 'string'
    ) {
      return {
        email: normalizeEmail(parsed.email),
        algorithm: 'scrypt',
        salt: parsed.salt,
        passwordHash: parsed.passwordHash,
        createdAt: parsed.createdAt || ''
      }
    }
    return null
  } catch {
    return null
  }
}

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest()
  const digestB = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(digestA, digestB)
}

export async function getAuthStatus(): Promise<{
  needsSetup: boolean
  envConfigured: boolean
}> {
  const envPasscode = getEnvPasscode()
  if (envPasscode) {
    return { needsSetup: false, envConfigured: true }
  }
  const existing = await readAuthFile()
  return {
    needsSetup: !existing,
    envConfigured: false
  }
}

export async function claimInitialAdminPassword(
  email: string,
  password: string
): Promise<
  | { ok: true; email: string }
  | { ok: false; status: number; code: string; error: string }
> {
  if (!isAuthorizedAdminEmail(email)) {
    return {
      ok: false,
      status: 403,
      code: 'UNAUTHORIZED_EMAIL',
      error: 'This email address is not authorized for administrator access.'
    }
  }

  if (getEnvPasscode()) {
    return {
      ok: false,
      status: 403,
      code: 'ENV_PASSCODE_ACTIVE',
      error: 'Administrator sign-in is configured via environment secret.'
    }
  }

  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_PASSWORD',
      error: 'Password must be between 8 and 128 characters.'
    }
  }

  const saltBuf = crypto.randomBytes(16)
  const hashBuf = await scryptAsync(password, saltBuf)

  const record: StoredAdminAuth = {
    email: AUTHORIZED_ADMIN_EMAIL,
    algorithm: 'scrypt',
    salt: saltBuf.toString('hex'),
    passwordHash: hashBuf.toString('hex'),
    createdAt: new Date().toISOString()
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    await fs.writeFile(AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf-8',
      flag: 'wx'
    })
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code
    if (code === 'EEXIST') {
      return {
        ok: false,
        status: 409,
        code: 'ALREADY_CLAIMED',
        error: 'Administrator password has already been set. Please sign in.'
      }
    }
    if (code === 'EROFS' || code === 'EACCES' || code === 'EPERM') {
      return {
        ok: false,
        status: 503,
        code: 'STORAGE_READONLY',
        error:
          'Server disk storage is read-only in this environment. Please configure ADMIN_PASSCODE in environment secrets.'
      }
    }
    throw err
  }

  return { ok: true, email: AUTHORIZED_ADMIN_EMAIL }
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<
  | { ok: true; email: string }
  | { ok: false; status: number; code: string; needsSetup?: boolean; error: string }
> {
  if (!isAuthorizedAdminEmail(email)) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid email address or password.'
    }
  }

  if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid email address or password.'
    }
  }

  const envPasscode = getEnvPasscode()
  if (envPasscode) {
    if (!timingSafeCompareStrings(password, envPasscode)) {
      return {
        ok: false,
        status: 401,
        code: 'INVALID_CREDENTIALS',
        error: 'Invalid email address or password.'
      }
    }
    return { ok: true, email: AUTHORIZED_ADMIN_EMAIL }
  }

  const stored = await readAuthFile()
  if (!stored) {
    return {
      ok: false,
      status: 409,
      code: 'NEEDS_SETUP',
      needsSetup: true,
      error: 'No administrator password has been set yet. Please create your initial password.'
    }
  }

  if (stored.email !== AUTHORIZED_ADMIN_EMAIL) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid email address or password.'
    }
  }

  const saltBuf = Buffer.from(stored.salt, 'hex')
  const storedHashBuf = Buffer.from(stored.passwordHash, 'hex')
  const candidateHashBuf = await scryptAsync(password, saltBuf)

  if (
    storedHashBuf.length !== candidateHashBuf.length ||
    !crypto.timingSafeEqual(storedHashBuf, candidateHashBuf)
  ) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid email address or password.'
    }
  }

  return { ok: true, email: AUTHORIZED_ADMIN_EMAIL }
}

export function issueAdminToken(email: string): string {
  const nowSec = Math.floor(Date.now() / 1000)
  const payload: AdminSessionPayload = {
    sub: normalizeEmail(email),
    role: 'admin',
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url')
  const sigB64 = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url')
  return `${payloadB64}.${sigB64}`
}

export function verifyAdminToken(token: string | null | undefined): { email: string } | null {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payloadB64, sigB64] = parts
  if (!payloadB64 || !sigB64) return null

  try {
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payloadB64)
      .digest()
    const providedSig = Buffer.from(sigB64, 'base64url')

    if (expectedSig.length !== providedSig.length) return null
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null

    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8')
    ) as Partial<AdminSessionPayload>

    const nowSec = Math.floor(Date.now() / 1000)
    if (
      parsed.role !== 'admin' ||
      typeof parsed.sub !== 'string' ||
      !isAuthorizedAdminEmail(parsed.sub) ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= nowSec
    ) {
      return null
    }

    return { email: parsed.sub }
  } catch {
    return null
  }
}

export function verifyAdminRequest(req: NextRequest): { email: string } | null {
  const authHeader = req.headers.get('authorization')
  if (!authHeader) return null
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  if (!match) return null
  return verifyAdminToken(match[1].trim())
}
