'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck,
  Package,
  BookOpen,
  BellRing,
  Building2,
  HelpCircle,
  CheckCircle2,
  Clock,
  Truck,
  Mail,
  Search,
  ExternalLink,
  LogOut,
  Save,
  Check,
  AlertTriangle,
  QrCode,
  Smartphone,
  Receipt,
  Printer,
  X,
  Send,
  Sparkles,
  Layers,
  FileText,
  Quote,
  Download,
  Upload,
  Globe
} from 'lucide-react'
import {
  OrderRecord,
  BankConfig,
  updateOrderStatus,
  getStoredBankConfig,
  saveBankConfig,
  fetchAdminStore,
  DEFAULT_BANK_CONFIG
} from '@/lib/admin-data'
import {
  getAdminAuthHeaders,
  onAdminUnauthorized,
  setAdminSessionToken
} from '@/lib/admin-auth-client'
import { SiteContent, compressImageFile, formatNPR } from '@/lib/site-content'
import { useSiteContent } from '@/hooks/use-site-content'
import {
  FeaturedBooksEditor,
  MonthlySpotlightEditor,
  LibraryCatalogEditor,
  ArticlesEditor,
  EventsAndPopupEditor,
  CommunityAboutEditor,
  BackupRestorePanel
} from '@/components/admin/cms-editors'

type AdminTab =
  | 'orders'
  | 'bank'
  | 'featured-books'
  | 'monthly'
  | 'library'
  | 'articles'
  | 'events'
  | 'community'
  | 'backup'
  | 'guide'

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 transition-colors'

const labelCls = 'block text-sm font-medium text-slate-800 mb-1.5'

export default function AdminPage() {
  // Authentication State (session token held strictly in memory)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authStatusLoaded, setAuthStatusLoaded] = useState(false)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false)
  const [adminId, setAdminId] = useState('')
  const [loginInputId, setLoginInputId] = useState('')
  const [loginInputPassword, setLoginInputPassword] = useState('')
  const [confirmSetupPassword, setConfirmSetupPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<AdminTab>('orders')

  // Live CMS Website Content
  const { content, isLoaded: isContentLoaded, updateContent } = useSiteContent()
  const [isSavingContent, setIsSavingContent] = useState(false)
  const [saveErrorMessage, setSaveErrorMessage] = useState('')

  // Orders State
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [orderSearch, setOrderSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'FULFILLED'>('ALL')
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'paperback' | 'ebook'>('ALL')
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<OrderRecord | null>(null)
  const [emailModalOrder, setEmailModalOrder] = useState<OrderRecord | null>(null)
  const [trackingModalOrder, setTrackingModalOrder] = useState<OrderRecord | null>(null)
  const [inputTrackingNumber, setInputTrackingNumber] = useState('')
  const [actionSuccessMessage, setActionSuccessMessage] = useState('')

  // Bank Info State
  const [bankConfig, setBankConfig] = useState<BankConfig>(DEFAULT_BANK_CONFIG)
  const [bankSavedMessage, setBankSavedMessage] = useState(false)
  const [qrUploading, setQrUploading] = useState(false)
  const [qrUploadError, setQrUploadError] = useState('')

  // Popup Config State
  const [popupActive, setPopupActive] = useState(false)
  const [popupTitle, setPopupTitle] = useState("Writer's Workshop")
  const [popupSubtitle, setPopupSubtitle] = useState('Presented by Reformed Books House')
  const [popupDate, setPopupDate] = useState('Aug 2 (Sun) – Aug 4 (Tue), 2026')
  const [popupVenue, setPopupVenue] = useState('Happy Tree Cafe')

  // Load server auth status, bank settings, and popup settings
  useEffect(() => {
    let active = true

    onAdminUnauthorized(() => {
      setAdminSessionToken(null)
      setIsAuthenticated(false)
      setAdminId('')
      setOrders([])
      setLoginInputPassword('')
      setConfirmSetupPassword('')
      setLoginError('Your administrator session expired. Please sign in again.')
    })

    setBankConfig(getStoredBankConfig())

    fetch('/api/admin-auth', {
      cache: 'no-store',
      headers: { ...getAdminAuthHeaders() }
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }
        return res.json()
      })
      .then((status) => {
        if (!active) return
        setNeedsSetup(Boolean(status.needsSetup))
        if (status.authenticated && status.email) {
          setIsAuthenticated(true)
          setAdminId(status.email)
          fetchAdminStore().then(({ orders: syncedOrders, bankConfig: syncedBank }) => {
            if (!active) return
            setOrders(syncedOrders)
            setBankConfig(syncedBank)
          })
        } else {
          fetchAdminStore().then(({ bankConfig: syncedBank }) => {
            if (!active) return
            setBankConfig(syncedBank)
          })
        }
      })
      .catch(() => {
        if (active) {
          setLoginError('Unable to verify server authentication status. Please check your connection or refresh.')
        }
      })
      .finally(() => {
        if (active) setAuthStatusLoaded(true)
      })

    try {
      const storedPopup = localStorage.getItem('reformed_books_popup_config')
      if (storedPopup) {
        const parsed = JSON.parse(storedPopup)
        setPopupActive(parsed.isActive ?? false)
        if (parsed.standard) {
          setPopupTitle(parsed.standard.title || "Writer's Workshop")
          setPopupSubtitle(parsed.standard.subtitle || 'Presented by Reformed Books House')
          setPopupDate(parsed.standard.date || 'Aug 2 (Sun) – Aug 4 (Tue), 2026')
          setPopupVenue(parsed.standard.venue || 'Happy Tree Cafe')
        }
      }
    } catch (e) {
      console.error(e)
    }

    return () => {
      active = false
      onAdminUnauthorized(null)
    }
  }, [])

  // Handle First-Time Password Setup or Sign In
  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    const normalizedEmail = loginInputId.trim()
    if (!normalizedEmail) {
      setLoginError('Please enter your administrator email address.')
      return
    }
    if (!loginInputPassword) {
      setLoginError('Please enter your password.')
      return
    }

    if (needsSetup) {
      if (loginInputPassword.length < 8) {
        setLoginError('Password must be at least 8 characters long.')
        return
      }
      if (loginInputPassword !== confirmSetupPassword) {
        setLoginError('Passwords do not match. Please confirm your password.')
        return
      }
    }

    setIsAuthSubmitting(true)
    setLoginError('')

    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          email: normalizedEmail,
          password: loginInputPassword
        })
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok || !data.ok || !data.token) {
        if (data.needsSetup) {
          setNeedsSetup(true)
        } else if (data.code === 'ALREADY_CLAIMED') {
          setNeedsSetup(false)
        }
        setLoginError(data.error || 'Sign in failed. Please check your credentials.')
        return
      }

      setAdminSessionToken(data.token)
      setNeedsSetup(false)
      setIsAuthenticated(true)
      setAdminId(data.email || normalizedEmail.toLowerCase())
      setLoginInputPassword('')
      setConfirmSetupPassword('')
      setLoginError('')

      const synced = await fetchAdminStore()
      setOrders(synced.orders)
      setBankConfig(synced.bankConfig)
    } catch {
      setLoginError('Unable to reach the authentication server. Please try again.')
    } finally {
      setIsAuthSubmitting(false)
    }
  }

  // Handle Sign Out
  const handleLogout = () => {
    setAdminSessionToken(null)
    setIsAuthenticated(false)
    setAdminId('')
    setOrders([])
    setLoginInputId('')
    setLoginInputPassword('')
    setConfirmSetupPassword('')
    setLoginError('')
    try {
      localStorage.removeItem('reformed_books_orders')
    } catch {}
  }

  // Flash a success banner
  const triggerSuccess = (msg: string) => {
    setSaveErrorMessage('')
    setActionSuccessMessage(msg)
    setTimeout(() => setActionSuccessMessage(''), 4000)
  }

  // Save SiteContent wrapper for all CMS tabs
  const handleSaveSiteContent = async (next: SiteContent, successMsg: string) => {
    setIsSavingContent(true)
    setSaveErrorMessage('')
    try {
      const result = await updateContent(next)
      if (result.unauthorized) {
        setSaveErrorMessage('Your administrator session expired. Please sign in again.')
      } else if (result.savedToServer) {
        triggerSuccess(successMsg)
      } else {
        triggerSuccess(`${successMsg} (Saved in this browser)`)
      }
    } catch {
      setSaveErrorMessage('Unable to save changes right now. Please try again.')
    } finally {
      setIsSavingContent(false)
    }
  }

  // Order Actions
  const handleVerifyPayment = (orderId: string) => {
    const updated = updateOrderStatus(
      orderId,
      'PAYMENT_CONFIRMED',
      {
        adminNotes: `Payment verified by ${adminId || 'Admin'} on ${new Date().toLocaleDateString()}.`
      },
      orders
    )
    setOrders(updated)
    triggerSuccess(`Order ${orderId} payment verified.`)
  }

  const handleOpenTrackingModal = (order: OrderRecord) => {
    setTrackingModalOrder(order)
    setInputTrackingNumber(order.trackingNumber || `NP-EXP-${Math.floor(10000 + Math.random() * 90000)}`)
  }

  const handleConfirmShipping = () => {
    if (!trackingModalOrder) return
    const updated = updateOrderStatus(
      trackingModalOrder.id,
      'FULFILLED',
      {
        trackingNumber: inputTrackingNumber,
        adminNotes: `Dispatched with courier tracking ${inputTrackingNumber}.`
      },
      orders
    )
    setOrders(updated)
    setTrackingModalOrder(null)
    triggerSuccess(`Order ${trackingModalOrder.id} marked as shipped.`)
  }

  const handleFulfillEbook = (order: OrderRecord) => {
    const updated = updateOrderStatus(
      order.id,
      'FULFILLED',
      {
        adminNotes: `E-Book download link delivered to ${order.buyerEmail} on ${new Date().toLocaleDateString()}.`
      },
      orders
    )
    setOrders(updated)
    setEmailModalOrder(null)
    triggerSuccess(`E-Book link sent for order ${order.id}.`)
  }

  // Save Bank Details
  const handleSaveBankConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    const result = await saveBankConfig(bankConfig)
    if (result.unauthorized) {
      setSaveErrorMessage('Your administrator session expired. Please sign in again.')
      return
    }
    setBankSavedMessage(true)
    setTimeout(() => setBankSavedMessage(false), 3500)
    triggerSuccess(
      result.savedToServer
        ? 'Payment & QR settings updated.'
        : 'Payment & QR settings saved in this browser.'
    )
  }

  const handleQrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setQrUploading(true)
    setQrUploadError('')
    try {
      const dataUrl = await compressImageFile(file, 720, 0.86)
      setBankConfig((prev) => ({ ...prev, qrImageUrl: dataUrl }))
    } catch (err: any) {
      setQrUploadError(err?.message || 'Unable to process QR image file.')
    } finally {
      setQrUploading(false)
    }
  }

  // Save Popup Details
  const handleSavePopupConfig = (e: React.FormEvent) => {
    e.preventDefault()
    const currentStored = localStorage.getItem('reformed_books_popup_config')
    let base = {}
    try {
      if (currentStored) base = JSON.parse(currentStored)
    } catch {}

    const newConfig = {
      ...base,
      isActive: popupActive,
      mode: 'standard',
      standard: {
        title: popupTitle,
        subtitle: popupSubtitle,
        description:
          '"Unleash your voice, refine your craft, and explore theological depth in writing under the guidance of seasoned editors."',
        date: popupDate,
        scheduleNote: 'Special Program',
        venue: popupVenue,
        venueNote: 'Main Hall',
        buttonText: 'View Event Details',
        buttonLink: '/events'
      }
    }
    localStorage.setItem('reformed_books_popup_config', JSON.stringify(newConfig))
    window.dispatchEvent(new CustomEvent('reformed_books_popup_config_changed', { detail: newConfig }))
    triggerSuccess(popupActive ? 'Homepage popup saved and turned ON.' : 'Homepage popup saved (currently OFF).')
  }

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.buyerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.buyerEmail.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.bookTitle.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.depositorName.toLowerCase().includes(orderSearch.toLowerCase())

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'PENDING'
        ? order.status === 'PENDING_VERIFICATION'
        : statusFilter === 'CONFIRMED'
        ? order.status === 'PAYMENT_CONFIRMED'
        : order.status === 'FULFILLED'

    const matchesFormat = formatFilter === 'ALL' ? true : order.format === formatFilter

    return matchesSearch && matchesStatus && matchesFormat
  })

  const pendingCount = orders.filter((o) => o.status === 'PENDING_VERIFICATION').length
  const readyToShipCount = orders.filter((o) => o.status === 'PAYMENT_CONFIRMED' && o.format === 'paperback').length
  const readyEbookCount = orders.filter((o) => o.status === 'PAYMENT_CONFIRMED' && o.format === 'ebook').length
  const fulfilledCount = orders.filter((o) => o.status === 'FULFILLED').length

  // Sidebar Navigation Groups
  const navGroups: {
    groupLabel: string
    items: {
      id: AdminTab
      label: string
      hint: string
      icon: React.ReactNode
      badge?: number
      dotActive?: boolean
    }[]
  }[] = [
    {
      groupLabel: 'Orders & Payments',
      items: [
        {
          id: 'orders',
          label: 'Orders',
          hint: 'Verify QR & ship books',
          icon: <Package className="w-4 h-4" />,
          badge: pendingCount > 0 ? pendingCount : undefined
        },
        {
          id: 'bank',
          label: 'Bank & QR',
          hint: 'Account, QR, eSewa/Khalti',
          icon: <Building2 className="w-4 h-4" />
        }
      ]
    },
    {
      groupLabel: 'Website Sections',
      items: [
        {
          id: 'featured-books',
          label: 'Top 3D Books',
          hint: 'Top homepage slider',
          icon: <Sparkles className="w-4 h-4" />
        },
        {
          id: 'monthly',
          label: 'Monthly Picks & Banners',
          hint: 'Cards, top bar & 4 highlights',
          icon: <Layers className="w-4 h-4" />
        },
        {
          id: 'library',
          label: 'Book Catalog',
          hint: `${content.books.length} books & NPR prices`,
          icon: <BookOpen className="w-4 h-4" />
        },
        {
          id: 'articles',
          label: 'Articles',
          hint: `${content.articles.length} published essays`,
          icon: <FileText className="w-4 h-4" />
        },
        {
          id: 'events',
          label: 'Events & Popup',
          hint: 'Events & notice bar',
          icon: <BellRing className="w-4 h-4" />,
          dotActive: popupActive
        },
        {
          id: 'community',
          label: 'Reviews & About',
          hint: 'Reader quotes & story',
          icon: <Quote className="w-4 h-4" />
        }
      ]
    },
    {
      groupLabel: 'Backup & Help',
      items: [
        {
          id: 'backup',
          label: 'Backup & Reset',
          hint: 'Save or restore data',
          icon: <Download className="w-4 h-4" />
        },
        {
          id: 'guide',
          label: 'Quick Help',
          hint: 'How everything works',
          icon: <HelpCircle className="w-4 h-4" />
        }
      ]
    }
  ]

  // ==========================================
  // VIEW: CLEAN LOGIN / FIRST-TIME SETUP SCREEN
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6 font-sans text-slate-900">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              {!authStatusLoaded
                ? 'Admin Portal'
                : needsSetup
                ? 'Admin First-Time Setup'
                : 'Admin Login'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {!authStatusLoaded
                ? 'Checking administrator sign-in status...'
                : needsSetup
                ? 'Sign in with the authorized administrator email and set your permanent password. This password will be saved for all future logins.'
                : 'Sign in with your authorized administrator email and password to manage Reformed Books House.'}
            </p>
          </div>

          {!authStatusLoaded ? (
            <div className="py-6 flex justify-center">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {loginError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleManualLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-email-input" className={labelCls}>
                    Administrator Email
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    autoComplete="username"
                    placeholder="Enter administrator email"
                    value={loginInputId}
                    onChange={(e) => setLoginInputId(e.target.value)}
                    className={inputCls}
                    disabled={isAuthSubmitting}
                  />
                </div>

                <div>
                  <label htmlFor="admin-password-input" className={labelCls}>
                    {needsSetup ? 'Create Password' : 'Password'}
                  </label>
                  <input
                    id="admin-password-input"
                    type="password"
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    placeholder={needsSetup ? 'Minimum 8 characters' : '••••••••'}
                    value={loginInputPassword}
                    onChange={(e) => setLoginInputPassword(e.target.value)}
                    className={inputCls}
                    disabled={isAuthSubmitting}
                  />
                </div>

                {needsSetup && (
                  <div>
                    <label htmlFor="admin-password-confirm" className={labelCls}>
                      Confirm Password
                    </label>
                    <input
                      id="admin-password-confirm"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmSetupPassword}
                      onChange={(e) => setConfirmSetupPassword(e.target.value)}
                      className={inputCls}
                      disabled={isAuthSubmitting}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isAuthSubmitting}
                  className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-medium text-sm rounded-lg transition-colors"
                >
                  {isAuthSubmitting
                    ? 'Please wait...'
                    : needsSetup
                    ? 'Save Password & Sign In'
                    : 'Sign In'}
                </button>
              </form>
            </>
          )}

          <div className="pt-4 text-center border-t border-slate-100">
            <Link
              href="/"
              className="text-sm text-slate-600 hover:text-slate-900 transition-colors underline"
            >
              Back to Bookstore
            </Link>
          </div>
        </motion.div>
      </div>
    )
  }

  // ==========================================
  // VIEW: CLEAN ADMIN WORKSPACE
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Clean White Sticky Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/admin" className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-base font-semibold text-slate-900 truncate">
                  <span>Reformed Books House</span>
                  <span className="text-slate-300 font-normal" aria-hidden="true">·</span>
                  <span className="text-slate-600 font-medium">Admin</span>
                </div>
                {isContentLoaded && content.updatedAt && (
                  <p className="text-xs text-slate-500 hidden sm:block">
                    Last saved {new Date(content.updatedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="text-sm text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-300 transition-colors inline-flex items-center gap-2 font-medium"
            >
              <Globe className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">View Website</span>
              <span className="sm:hidden">Site</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>

            {adminId && (
              <span className="hidden lg:inline text-sm text-slate-500 px-2 border-l border-slate-200">
                {adminId}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="text-sm text-slate-700 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-lg border border-slate-300 hover:border-rose-200 transition-colors inline-flex items-center gap-1.5 font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Success Toast */}
      <AnimatePresence>
        {actionSuccessMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium max-w-[92vw]"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{actionSuccessMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 space-y-5">
        {saveErrorMessage && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{saveErrorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setSaveErrorMessage('')}
              className="text-rose-700 hover:text-rose-900 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Mobile / Tablet Quick Horizontal Section Tabs */}
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-2">
          {navGroups.flatMap((group) =>
            group.items.map((item) => {
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="bg-amber-400 text-slate-950 text-xs font-semibold px-1.5 py-0.5 rounded-md">
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        {/* Desktop 2-Column Layout: Simple Sidebar + Workspace */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Left Navigation Rail */}
          <aside className="hidden lg:block w-72 shrink-0 sticky top-24 space-y-5 bg-white rounded-xl border border-slate-200 p-4">
            {navGroups.map((group) => (
              <div key={group.groupLabel} className="space-y-1">
                <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {group.groupLabel}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const active = activeTab === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center gap-3 ${
                          active
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className={`shrink-0 ${active ? 'text-white' : 'text-slate-500'}`}>
                          {item.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{item.label}</div>
                          <div
                            className={`text-xs truncate ${
                              active ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {item.hint}
                          </div>
                        </div>
                        {item.badge !== undefined && (
                          <span className="bg-amber-400 text-slate-950 text-xs font-semibold px-2 py-0.5 rounded-md shrink-0">
                            {item.badge}
                          </span>
                        )}
                        {item.dotActive !== undefined && (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              item.dotActive ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </aside>

          {/* Main Workspace Area */}
          <main className="flex-1 min-w-0 w-full">
            {/* ========================================================= */}
            {/* TAB 1: ORDERS & FULFILLMENT                               */}
            {/* ========================================================= */}
            {activeTab === 'orders' && (
              <div className="space-y-5">
                {/* Page Header */}
                <div className="bg-white p-6 rounded-xl border border-slate-200">
                  <h2 className="text-xl font-semibold text-slate-900">Orders &amp; Fulfillment</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Follow the 3 simple steps below: first check the bank deposit, then either ship the paperback or send the e-book link.
                  </p>

                  {/* 4 Clean Workflow Tiles */}
                  <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('PENDING')
                        setFormatFilter('ALL')
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        statusFilter === 'PENDING'
                          ? 'bg-amber-50 border-amber-400'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-slate-600 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          1. Check Payment
                        </span>
                        <Clock className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="text-2xl font-semibold text-slate-900">{pendingCount}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Verify QR / wallet deposit</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('CONFIRMED')
                        setFormatFilter('paperback')
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        statusFilter === 'CONFIRMED' && formatFilter === 'paperback'
                          ? 'bg-sky-50 border-sky-400'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-slate-600 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          2. Ship Paperback
                        </span>
                        <Truck className="w-4 h-4 text-sky-600" />
                      </div>
                      <div className="text-2xl font-semibold text-slate-900">{readyToShipCount}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Add courier tracking</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('CONFIRMED')
                        setFormatFilter('ebook')
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        statusFilter === 'CONFIRMED' && formatFilter === 'ebook'
                          ? 'bg-indigo-50 border-indigo-400'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-slate-600 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          3. Send E-Book
                        </span>
                        <Mail className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div className="text-2xl font-semibold text-slate-900">{readyEbookCount}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Send download link</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('FULFILLED')
                        setFormatFilter('ALL')
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        statusFilter === 'FULFILLED'
                          ? 'bg-emerald-50 border-emerald-400'
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-slate-600 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wide">
                          Completed
                        </span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="text-2xl font-semibold text-slate-900">{fulfilledCount}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Finished orders</div>
                    </button>
                  </div>
                </div>

                {/* Search & Segmented Filter Bar */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      placeholder="Search by Order ID, customer name, email, or book title..."
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('ALL')
                        setFormatFilter('ALL')
                      }}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        statusFilter === 'ALL'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All ({orders.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('PENDING')
                        setFormatFilter('ALL')
                      }}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        statusFilter === 'PENDING'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Pending ({pendingCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('CONFIRMED')
                        setFormatFilter('ALL')
                      }}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        statusFilter === 'CONFIRMED'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Ready ({readyToShipCount + readyEbookCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('FULFILLED')
                        setFormatFilter('ALL')
                      }}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                        statusFilter === 'FULFILLED'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Completed ({fulfilledCount})
                    </button>
                  </div>
                </div>

                {/* Orders List */}
                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-xl p-12 text-center border border-slate-200 space-y-3">
                    <Package className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-lg font-semibold text-slate-900">
                      {orders.length === 0 ? 'No customer orders yet' : 'No matching orders found'}
                    </h3>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      {orders.length === 0
                        ? 'When a reader places an order on the website, it will show up here for payment check and delivery.'
                        : 'Try clearing your search or choosing "All" above.'}
                    </p>
                    {orders.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setOrderSearch('')
                          setStatusFilter('ALL')
                          setFormatFilter('ALL')
                        }}
                        className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                      >
                        Show All Orders
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredOrders.map((order) => {
                      const isPending = order.status === 'PENDING_VERIFICATION'
                      const isConfirmed = order.status === 'PAYMENT_CONFIRMED'
                      const isFulfilled = order.status === 'FULFILLED'

                      return (
                        <div
                          key={order.id}
                          className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5 sm:gap-6"
                        >
                          <div className="space-y-3 flex-1">
                            {/* Clean Inline Metadata Row */}
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-mono font-semibold text-slate-900">{order.id}</span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-slate-500">
                                {new Date(order.createdAt).toLocaleDateString()} at{' '}
                                {new Date(order.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="font-medium text-slate-700">
                                {order.format === 'paperback' ? 'Paperback' : 'E-Book'}
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              {isPending && (
                                <span className="font-semibold text-amber-700">Awaiting Payment Check</span>
                              )}
                              {isConfirmed && (
                                <span className="font-semibold text-sky-700">Payment Verified</span>
                              )}
                              {isFulfilled && (
                                <span className="font-semibold text-emerald-700">Completed</span>
                              )}
                            </div>

                            <div>
                              <h4 className="text-base font-semibold text-slate-900">
                                {order.bookTitle}{' '}
                                <span className="text-sm text-slate-500 font-normal">by {order.bookAuthor}</span>
                              </h4>
                              <div className="text-sm text-slate-600 mt-0.5">
                                Qty {order.quantity} · Total:{' '}
                                <strong className="text-slate-900">{formatNPR(order.totalAmount)}</strong>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-lg border border-slate-200/80">
                              <div>
                                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 block mb-1">
                                  Customer
                                </span>
                                <div className="font-medium text-slate-900">{order.buyerName}</div>
                                <div className="text-slate-600 break-all">{order.buyerEmail}</div>
                                {order.buyerPhone && <div className="text-slate-600">{order.buyerPhone}</div>}
                              </div>

                              <div>
                                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 block mb-1">
                                  Payment Details
                                </span>
                                <div className="font-medium text-slate-900 flex items-center gap-1.5">
                                  {order.paymentMethod === 'qr' ? (
                                    <>
                                      <QrCode className="w-4 h-4 text-slate-600" />
                                      <span>Bank QR (Fonepay)</span>
                                    </>
                                  ) : (
                                    <>
                                      <Smartphone className="w-4 h-4 text-slate-600" />
                                      <span>eSewa / Khalti</span>
                                    </>
                                  )}
                                </div>
                                <div className="text-slate-600 mt-0.5">
                                  Sender: <strong className="text-slate-900">{order.depositorName}</strong>
                                </div>
                              </div>

                              {order.shippingAddress && (
                                <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 block mb-0.5">
                                    Delivery Address
                                  </span>
                                  <div className="text-slate-800">{order.shippingAddress}</div>
                                </div>
                              )}

                              {order.trackingNumber && (
                                <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700 block mb-0.5">
                                    Courier Tracking
                                  </span>
                                  <div className="font-mono font-semibold text-emerald-900">
                                    {order.trackingNumber}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row xl:flex-col gap-2.5 shrink-0 justify-center border-t xl:border-t-0 xl:border-l border-slate-200 pt-4 xl:pt-0 xl:pl-6">
                            {isPending && (
                              <button
                                type="button"
                                onClick={() => handleVerifyPayment(order.id)}
                                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Confirm Payment</span>
                              </button>
                            )}

                            {isConfirmed && order.format === 'paperback' && (
                              <button
                                type="button"
                                onClick={() => handleOpenTrackingModal(order)}
                                className="px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-medium text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                              >
                                <Truck className="w-4 h-4" />
                                <span>Mark Shipped</span>
                              </button>
                            )}

                            {isConfirmed && order.format === 'ebook' && (
                              <button
                                type="button"
                                onClick={() => setEmailModalOrder(order)}
                                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-lg transition-colors inline-flex items-center justify-center gap-2"
                              >
                                <Mail className="w-4 h-4" />
                                <span>Send E-Book Link</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedReceiptOrder(order)}
                              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-lg border border-slate-300 transition-colors inline-flex items-center justify-center gap-2"
                            >
                              <Receipt className="w-4 h-4 text-slate-500" />
                              <span>View Receipt</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ========================================================= */}
            {/* TAB 2: BANK QR & PAYMENT GATEWAY SETUP                    */}
            {/* ========================================================= */}
            {activeTab === 'bank' && (
              <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200 space-y-6">
                <div className="pb-4 border-b border-slate-200">
                  <h2 className="text-xl font-semibold text-slate-900">
                    Bank Account, Fonepay QR &amp; Digital Wallets
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Customers see these details during checkout. Upload your QR image file directly from your computer.
                  </p>
                </div>

                <form onSubmit={handleSaveBankConfig} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: Bank Account */}
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
                      Bank Account Details
                    </h3>

                    <div>
                      <label className={labelCls}>Bank Name</label>
                      <input
                        type="text"
                        value={bankConfig.bankName}
                        onChange={(e) => setBankConfig({ ...bankConfig, bankName: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Branch Name</label>
                      <input
                        type="text"
                        value={bankConfig.branchName}
                        onChange={(e) => setBankConfig({ ...bankConfig, branchName: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Account Holder Name</label>
                      <input
                        type="text"
                        value={bankConfig.accountName}
                        onChange={(e) => setBankConfig({ ...bankConfig, accountName: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Account Number</label>
                      <input
                        type="text"
                        value={bankConfig.accountNumber}
                        onChange={(e) => setBankConfig({ ...bankConfig, accountNumber: e.target.value })}
                        className={`${inputCls} font-mono font-semibold`}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Fonepay Merchant ID</label>
                      <input
                        type="text"
                        value={bankConfig.fonepayTerminalId}
                        onChange={(e) => setBankConfig({ ...bankConfig, fonepayTerminalId: e.target.value })}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>

                  {/* Right: QR Upload, Wallets & Contact */}
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-slate-900 pb-2 border-b border-slate-100">
                      QR Image &amp; Digital Wallets
                    </h3>

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                      <label className={labelCls}>Fonepay / Bank QR Code Image</label>
                      <div className="flex flex-col sm:flex-row items-start gap-4">
                        <div className="w-24 h-24 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                          {bankConfig.qrImageUrl ? (
                            <img
                              src={bankConfig.qrImageUrl}
                              alt="Bank QR Preview"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <QrCode className="w-8 h-8 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1 w-full space-y-2.5">
                          <input
                            type="text"
                            value={bankConfig.qrImageUrl}
                            onChange={(e) => setBankConfig({ ...bankConfig, qrImageUrl: e.target.value })}
                            placeholder="/fonepay-qr.jpg or upload below"
                            className={inputCls}
                          />
                          <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors">
                            <Upload className="w-4 h-4" />
                            <span>{qrUploading ? 'Uploading...' : 'Upload QR Image'}</span>
                            <input type="file" accept="image/*" onChange={handleQrFileUpload} className="hidden" />
                          </label>
                          {qrUploadError && <p className="text-xs text-rose-600">{qrUploadError}</p>}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>eSewa Number</label>
                        <input
                          type="text"
                          value={bankConfig.esewaNumber}
                          onChange={(e) => setBankConfig({ ...bankConfig, esewaNumber: e.target.value })}
                          className={`${inputCls} font-mono`}
                        />
                      </div>

                      <div>
                        <label className={labelCls}>Khalti Number</label>
                        <input
                          type="text"
                          value={bankConfig.khaltiNumber}
                          onChange={(e) => setBankConfig({ ...bankConfig, khaltiNumber: e.target.value })}
                          className={`${inputCls} font-mono`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Support Phone</label>
                        <input
                          type="text"
                          value={bankConfig.contactPhone}
                          onChange={(e) => setBankConfig({ ...bankConfig, contactPhone: e.target.value })}
                          className={inputCls}
                        />
                      </div>

                      <div>
                        <label className={labelCls}>Support Email</label>
                        <input
                          type="email"
                          value={bankConfig.contactEmail}
                          onChange={(e) => setBankConfig({ ...bankConfig, contactEmail: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-3">
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-lg transition-colors inline-flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        <span>Save Payment Settings</span>
                      </button>
                      {bankSavedMessage && (
                        <span className="text-sm text-emerald-700 font-medium inline-flex items-center gap-1">
                          <Check className="w-4 h-4" />
                          Saved
                        </span>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* ========================================================= */}
            {/* TAB 3-8: WEBSITE CONTENT EDITORS                          */}
            {/* ========================================================= */}
            {activeTab === 'featured-books' && (
              <FeaturedBooksEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {activeTab === 'monthly' && (
              <MonthlySpotlightEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {activeTab === 'library' && (
              <LibraryCatalogEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {activeTab === 'articles' && (
              <ArticlesEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {activeTab === 'events' && (
              <EventsAndPopupEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
                popupActive={popupActive}
                setPopupActive={setPopupActive}
                popupTitle={popupTitle}
                setPopupTitle={setPopupTitle}
                popupSubtitle={popupSubtitle}
                setPopupSubtitle={setPopupSubtitle}
                popupDate={popupDate}
                setPopupDate={setPopupDate}
                popupVenue={popupVenue}
                setPopupVenue={setPopupVenue}
                onSavePopup={handleSavePopupConfig}
              />
            )}

            {activeTab === 'community' && (
              <CommunityAboutEditor
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {/* ========================================================= */}
            {/* TAB 9: BACKUP & RESET                                     */}
            {/* ========================================================= */}
            {activeTab === 'backup' && (
              <BackupRestorePanel
                content={content}
                onSave={handleSaveSiteContent}
                isSaving={isSavingContent}
              />
            )}

            {/* ========================================================= */}
            {/* TAB 10: QUICK HELP                                        */}
            {/* ========================================================= */}
            {activeTab === 'guide' && (
              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                <div className="border-b border-slate-200 pb-4">
                  <h2 className="text-xl font-semibold text-slate-900">Quick Help</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    You do not need any coding skills. Choose any menu item on the left, edit the text or image, and click Save.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-900">1. Handling New Orders</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Check the sender name in your bank or wallet app, click <strong>Confirm Payment</strong>, and then click <strong>Mark Shipped</strong> or <strong>Send E-Book Link</strong>.
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-900">2. Changing Bank QR or Wallets</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Open <strong>Bank &amp; QR</strong> to update your account details or upload a new QR photo. The checkout screen updates immediately.
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-900">3. Adding or Updating Books</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Use <strong>Top 3D Books</strong> for the top slider, <strong>Monthly Picks &amp; Banners</strong> for the 3 cards and 4 highlight boxes, and <strong>Book Catalog</strong> for all books and NPR prices.
                    </p>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="text-base font-semibold text-slate-900">4. Keeping Safe Backups</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Before updating hosting files or moving servers, open <strong>Backup &amp; Reset</strong> and download a backup file so nothing is ever lost.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODAL: OFFICIAL PRINTABLE RECEIPT                         */}
      {/* ========================================================= */}
      <AnimatePresence>
        {selectedReceiptOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-slate-700" />
                  <h3 className="text-base font-semibold text-slate-900">Official Receipt</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReceiptOrder(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-800 flex-1">
                <div className="text-center border-b border-slate-200 pb-4">
                  <h4 className="text-lg font-semibold text-slate-900">Reformed Books House</h4>
                  <p className="text-xs text-slate-500 mt-0.5 break-all">
                    Kathmandu, Nepal · {bankConfig.contactEmail}
                  </p>
                  <div className="mt-2 font-mono text-xs font-semibold text-slate-700">
                    Receipt #{selectedReceiptOrder.id}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 uppercase font-semibold block">Billed To</span>
                    <div className="font-semibold text-slate-900">{selectedReceiptOrder.buyerName}</div>
                    <div className="text-slate-600 text-xs break-all">{selectedReceiptOrder.buyerEmail}</div>
                    {selectedReceiptOrder.buyerPhone && (
                      <div className="text-slate-600 text-xs">{selectedReceiptOrder.buyerPhone}</div>
                    )}
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 uppercase font-semibold block">Order Date</span>
                    <div className="text-slate-800">
                      {new Date(selectedReceiptOrder.createdAt).toLocaleDateString()}
                    </div>
                    <span className="text-xs text-slate-500 uppercase font-semibold block mt-2">
                      Payment Method
                    </span>
                    <div className="font-medium text-slate-900">
                      {selectedReceiptOrder.paymentMethod === 'qr' ? 'Bank QR (Fonepay)' : 'eSewa / Khalti'}
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full min-w-[380px] text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="p-3 font-medium">Item</th>
                        <th className="p-3 text-center font-medium">Format</th>
                        <th className="p-3 text-center font-medium">Qty</th>
                        <th className="p-3 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="p-3 font-medium text-slate-900">{selectedReceiptOrder.bookTitle}</td>
                        <td className="p-3 text-center text-slate-600 capitalize">
                          {selectedReceiptOrder.format}
                        </td>
                        <td className="p-3 text-center text-slate-600">{selectedReceiptOrder.quantity}</td>
                        <td className="p-3 text-right font-semibold text-slate-900">
                          {formatNPR(selectedReceiptOrder.totalAmount)}
                        </td>
                      </tr>
                    </tbody>
                    <tfoot className="bg-slate-50 font-semibold text-slate-900 border-t border-slate-200">
                      <tr>
                        <td colSpan={3} className="p-3 text-right">
                          Total Paid
                        </td>
                        <td className="p-3 text-right text-emerald-700">
                          {formatNPR(selectedReceiptOrder.totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {selectedReceiptOrder.shippingAddress && (
                  <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-sm">
                    <span className="text-xs text-slate-500 uppercase font-semibold block mb-0.5">
                      Shipping Address
                    </span>
                    <div className="text-slate-800">{selectedReceiptOrder.shippingAddress}</div>
                  </div>
                )}
              </div>

              <div className="px-4 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedReceiptOrder(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 inline-flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL: COURIER TRACKING                                   */}
      {/* ========================================================= */}
      <AnimatePresence>
        {trackingModalOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
                  <Truck className="w-5 h-5 text-sky-600" />
                  <span>Mark Order Shipped</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTrackingModalOrder(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="text-sm text-slate-600 space-y-1">
                <div>
                  Order: <strong className="text-slate-900">{trackingModalOrder.id}</strong>
                </div>
                <div>
                  Customer: <strong className="text-slate-900">{trackingModalOrder.buyerName}</strong>
                </div>
                <div>
                  Address: <span className="text-slate-800">{trackingModalOrder.shippingAddress}</span>
                </div>
              </div>

              <div>
                <label className={labelCls}>Courier Tracking Number</label>
                <input
                  type="text"
                  value={inputTrackingNumber}
                  onChange={(e) => setInputTrackingNumber(e.target.value)}
                  placeholder="e.g. Kathmandu Courier NP-EXP-8841"
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTrackingModalOrder(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmShipping}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm Shipped</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL: E-BOOK DOWNLOAD LINK                               */}
      {/* ========================================================= */}
      <AnimatePresence>
        {emailModalOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-4 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-base">
                  <Mail className="w-5 h-5 text-indigo-600" />
                  <span>Send E-Book Download Link</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailModalOrder(null)}
                  className="p-1 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm space-y-2 text-slate-700">
                <div className="font-semibold text-slate-900">To: {emailModalOrder.buyerEmail}</div>
                <p className="leading-relaxed">
                  &quot;Dear {emailModalOrder.buyerName}, thank you for ordering{' '}
                  <strong>{emailModalOrder.bookTitle}</strong>. Your payment has been verified. Download your DRM-free PDF and EPUB files below.&quot;
                </p>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 font-mono text-xs text-indigo-700 break-all">
                  https://reformedbooks.com/download/{emailModalOrder.id}?key=rbh_secure_8831
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalOrder(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleFulfillEbook(emailModalOrder)}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Send &amp; Complete</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
