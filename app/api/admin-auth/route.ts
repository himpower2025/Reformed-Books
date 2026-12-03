import { NextRequest, NextResponse } from 'next/server'
import {
  authenticateAdmin,
  claimInitialAdminPassword,
  clearAuthFailures,
  getAuthStatus,
  getClientIp,
  isRateLimited,
  issueAdminToken,
  recordAuthFailure,
  verifyAdminRequest
} from '@/lib/server/admin-auth'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store'
}

export async function GET(req: NextRequest) {
  const status = await getAuthStatus()
  const session = verifyAdminRequest(req)

  return NextResponse.json(
    {
      needsSetup: status.needsSetup,
      envConfigured: status.envConfigured,
      authenticated: Boolean(session),
      ...(session ? { email: session.email } : {})
    },
    { headers: NO_STORE_HEADERS }
  )
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  if (isRateLimited(ip)) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.'
      },
      { status: 429, headers: NO_STORE_HEADERS }
    )
  }

  try {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Invalid request payload.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const action = body.action
    const email = typeof body.email === 'string' ? body.email : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email.trim() || !password) {
      return NextResponse.json(
        { ok: false, error: 'Email address and password are required.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    if (action === 'setup') {
      const result = await claimInitialAdminPassword(email, password)
      if ('error' in result) {
        recordAuthFailure(ip)
        return NextResponse.json(
          { ok: false, code: result.code, error: result.error },
          { status: result.status, headers: NO_STORE_HEADERS }
        )
      }

      clearAuthFailures(ip)
      const token = issueAdminToken(result.email)
      return NextResponse.json(
        { ok: true, token, email: result.email },
        { headers: NO_STORE_HEADERS }
      )
    }

    if (action === 'login') {
      const result = await authenticateAdmin(email, password)
      if ('error' in result) {
        if (!result.needsSetup) {
          recordAuthFailure(ip)
        }
        return NextResponse.json(
          {
            ok: false,
            code: result.code,
            needsSetup: Boolean(result.needsSetup),
            error: result.error
          },
          { status: result.status, headers: NO_STORE_HEADERS }
        )
      }

      clearAuthFailures(ip)
      const token = issueAdminToken(result.email)
      return NextResponse.json(
        { ok: true, token, email: result.email },
        { headers: NO_STORE_HEADERS }
      )
    }

    return NextResponse.json(
      { ok: false, error: 'Unsupported authentication action.' },
      { status: 400, headers: NO_STORE_HEADERS }
    )
  } catch (error) {
    console.error('Admin auth error:', error)
    return NextResponse.json(
      { ok: false, error: 'Authentication service failed. Please try again.' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
