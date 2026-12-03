import { promises as fs } from 'fs'
import path from 'path'
import { NextRequest, NextResponse } from 'next/server'
import { DEFAULT_BANK_CONFIG, INITIAL_SAMPLE_ORDERS, OrderRecord, BankConfig, stripFakeSampleOrders } from '@/lib/admin-data'
import { verifyAdminRequest } from '@/lib/server/admin-auth'

const DATA_DIR = path.join(process.cwd(), 'data')
const ADMIN_FILE = path.join(DATA_DIR, 'admin-store.json')

interface AdminStorePayload {
  orders: OrderRecord[]
  bankConfig: BankConfig
}

async function readStore(): Promise<AdminStorePayload> {
  try {
    const raw = await fs.readFile(ADMIN_FILE, 'utf-8')
    const parsed = JSON.parse(raw)
    return {
      orders: Array.isArray(parsed.orders) ? stripFakeSampleOrders(parsed.orders) : INITIAL_SAMPLE_ORDERS,
      bankConfig: { ...DEFAULT_BANK_CONFIG, ...(parsed.bankConfig || {}) }
    }
  } catch {
    return {
      orders: INITIAL_SAMPLE_ORDERS,
      bankConfig: DEFAULT_BANK_CONFIG
    }
  }
}

async function writeStore(payload: AdminStorePayload): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(ADMIN_FILE, JSON.stringify(payload, null, 2), 'utf-8')
}

function sanitizeIncomingOrder(raw: unknown): OrderRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>

  const bookId = typeof o.bookId === 'string' ? o.bookId.trim() : ''
  const bookTitle = typeof o.bookTitle === 'string' ? o.bookTitle.trim() : ''
  const bookAuthor = typeof o.bookAuthor === 'string' ? o.bookAuthor.trim() : ''
  const buyerName = typeof o.buyerName === 'string' ? o.buyerName.trim() : ''
  const buyerEmail = typeof o.buyerEmail === 'string' ? o.buyerEmail.trim() : ''
  const buyerPhone = typeof o.buyerPhone === 'string' ? o.buyerPhone.trim() : ''
  const depositorName = typeof o.depositorName === 'string' ? o.depositorName.trim() : ''
  const shippingAddress = typeof o.shippingAddress === 'string' ? o.shippingAddress.trim() : undefined
  const format = o.format === 'ebook' ? 'ebook' : o.format === 'paperback' ? 'paperback' : null
  const paymentMethod = o.paymentMethod === 'esewa' ? 'esewa' : o.paymentMethod === 'qr' ? 'qr' : null
  const quantity = typeof o.quantity === 'number' && Number.isInteger(o.quantity) ? o.quantity : 0
  const price = typeof o.price === 'number' && Number.isFinite(o.price) ? o.price : -1
  const totalAmount = typeof o.totalAmount === 'number' && Number.isFinite(o.totalAmount) ? o.totalAmount : -1

  if (
    !bookId ||
    !bookTitle ||
    !buyerName ||
    !buyerEmail ||
    !buyerPhone ||
    !depositorName ||
    !format ||
    !paymentMethod ||
    quantity < 1 ||
    quantity > 100 ||
    price < 0 ||
    totalAmount < 0
  ) {
    return null
  }

  const orderId =
    typeof o.id === 'string' && /^RBH-[A-Z0-9-]{4,32}$/i.test(o.id.trim())
      ? o.id.trim()
      : `RBH-${Date.now().toString().slice(-7)}`

  return {
    id: orderId,
    bookId: bookId.slice(0, 120),
    bookTitle: bookTitle.slice(0, 240),
    bookAuthor: bookAuthor.slice(0, 160),
    format,
    quantity,
    price,
    totalAmount,
    paymentMethod,
    depositorName: depositorName.slice(0, 160),
    buyerName: buyerName.slice(0, 160),
    buyerEmail: buyerEmail.slice(0, 160),
    buyerPhone: buyerPhone.slice(0, 60),
    ...(shippingAddress ? { shippingAddress: shippingAddress.slice(0, 400) } : {}),
    status: 'PENDING_VERIFICATION',
    createdAt: new Date().toISOString()
  }
}

export async function GET(req: NextRequest) {
  const session = verifyAdminRequest(req)
  const store = await readStore()

  if (!session) {
    return NextResponse.json(
      {
        orders: [],
        bankConfig: store.bankConfig,
        authenticated: false
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  }

  return NextResponse.json(
    {
      orders: store.orders,
      bankConfig: store.bankConfig,
      authenticated: true
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 })
    }

    const current = await readStore()

    if (body.action === 'addOrder') {
      const sanitizedOrder = sanitizeIncomingOrder(body.order)
      if (!sanitizedOrder) {
        return NextResponse.json({ ok: false, error: 'Invalid order details' }, { status: 400 })
      }
      const next: AdminStorePayload = {
        ...current,
        orders: [sanitizedOrder, ...current.orders]
      }
      await writeStore(next)
      return NextResponse.json({ ok: true, order: sanitizedOrder })
    }

    const session = verifyAdminRequest(req)
    if (!session) {
      return NextResponse.json(
        { ok: false, error: 'Administrator sign-in required.' },
        { status: 401 }
      )
    }

    if (body.action === 'saveOrders' && Array.isArray(body.orders)) {
      const next: AdminStorePayload = {
        ...current,
        orders: stripFakeSampleOrders(body.orders)
      }
      await writeStore(next)
      return NextResponse.json({ ok: true, ...next })
    }

    if (body.action === 'saveBankConfig' && body.bankConfig && typeof body.bankConfig === 'object') {
      const next: AdminStorePayload = {
        ...current,
        bankConfig: { ...DEFAULT_BANK_CONFIG, ...body.bankConfig }
      }
      await writeStore(next)
      return NextResponse.json({ ok: true, bankConfig: next.bankConfig })
    }

    return NextResponse.json({ ok: false, error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    console.error('Admin store error:', error)
    return NextResponse.json({ ok: false, error: 'Failed to update admin store' }, { status: 500 })
  }
}
