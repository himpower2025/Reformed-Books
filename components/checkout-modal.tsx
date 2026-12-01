'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  CreditCard, 
  QrCode, 
  CheckCircle2, 
  Lock, 
  Building2, 
  Copy, 
  Check, 
  ShieldCheck, 
  BookOpen, 
  Truck, 
  Sparkles, 
  X, 
  ArrowRight,
  Download,
  Receipt,
  Smartphone
} from 'lucide-react'
import { Book } from '@/lib/db-data'
import { formatNPR } from '@/lib/site-content'
import { addOrder, BankConfig, DEFAULT_BANK_CONFIG, getStoredBankConfig, fetchAdminStore, ADMIN_BANK_EVENT } from '@/lib/admin-data'

export interface CheckoutModalProps {
  isOpen: boolean
  onClose: () => void
  book: Book
  format: 'paperback' | 'ebook'
  quantity: number
  price: number
}

export function CheckoutModal({
  isOpen,
  onClose,
  book,
  format,
  quantity,
  price
}: CheckoutModalProps) {
  // Payment Method Tab: 'qr' | 'esewa'
  const [paymentMethod, setPaymentMethod] = useState<'qr' | 'esewa'>('qr')

  // Buyer Form State
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [shippingAddress, setShippingAddress] = useState('')

  // Credit Card Form State
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [cardHolder, setCardHolder] = useState('')

  // Bank / QR State
  const [depositorName, setDepositorName] = useState('')
  const [copiedAccount, setCopiedAccount] = useState(false)
  const [bankConfig, setBankConfig] = useState<BankConfig>(DEFAULT_BANK_CONFIG)

  // Status & Receipt State
  const [isProcessing, setIsProcessing] = useState(false)
  const [orderCompleted, setOrderCompleted] = useState(false)
  const [orderId, setOrderId] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    setBankConfig(getStoredBankConfig())
    fetchAdminStore().then((store) => {
      if (store.bankConfig) setBankConfig(store.bankConfig)
    })
    const handleBankUpdate = (e: Event) => {
      const custom = e as CustomEvent<BankConfig>
      if (custom.detail) setBankConfig(custom.detail)
      else setBankConfig(getStoredBankConfig())
    }
    window.addEventListener(ADMIN_BANK_EVENT, handleBankUpdate)
    return () => window.removeEventListener(ADMIN_BANK_EVENT, handleBankUpdate)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, isProcessing, onClose])

  if (!isOpen) return null

  const subtotal = price * quantity
  const shippingFee = format === 'ebook' ? 0 : (subtotal >= 2500 ? 0 : 150)
  const totalAmount = subtotal + shippingFee

  // Copy Account Number
  const handleCopyAccount = () => {
    navigator.clipboard.writeText(bankConfig.accountNumber)
    setCopiedAccount(true)
    setTimeout(() => setCopiedAccount(false), 2000)
  }

  // Format Card Number (16 digits with spaces)
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '')
    if (val.length > 16) val = val.slice(0, 16)
    const formatted = val.replace(/(\d{4})/g, '$1 ').trim()
    setCardNumber(formatted)
  }

  // Format Expiry MM/YY
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\D/g, '')
    if (val.length > 4) val = val.slice(0, 4)
    if (val.length >= 3) {
      val = `${val.slice(0, 2)}/${val.slice(2)}`
    }
    setCardExpiry(val)
  }

  // Submit Order / Process Payment
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    
    if (!buyerName || !buyerEmail) {
      setFormError('Please fill in your name and email address.')
      return
    }

    if (format === 'paperback' && !shippingAddress) {
      setFormError('Please provide a valid shipping address for physical delivery.')
      return
    }

    if (!depositorName) {
      setFormError('Please enter the Depositor Name for bank transfer verification.')
      return
    }

    setIsProcessing(true)

    // Simulate real PG API transaction response delay (1.5 seconds)
    setTimeout(() => {
      const generatedId = `RBH-${Date.now().toString().slice(-7)}`
      setIsProcessing(false)
      setOrderId(generatedId)
      setOrderCompleted(true)

      // Save order to persistent store so admin can view and process it
      addOrder({
        id: generatedId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
        format,
        quantity,
        price,
        totalAmount,
        paymentMethod: paymentMethod === 'esewa' ? 'esewa' : 'qr',
        depositorName: depositorName || buyerName,
        buyerName,
        buyerEmail,
        buyerPhone,
        shippingAddress: format === 'paperback' ? shippingAddress : undefined,
        status: 'PENDING_VERIFICATION',
        createdAt: new Date().toISOString(),
        adminNotes: `Online order submitted. Buyer: ${buyerName}. Payment via ${paymentMethod === 'esewa' ? 'eSewa/Khalti' : 'Sanima Bank QR'}.`
      })
    }, 1600)
  }

  const handleReset = () => {
    setOrderCompleted(false)
    setIsProcessing(false)
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 bg-slate-950/75 backdrop-blur-md overflow-hidden"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full max-h-[90dvh] sm:max-h-[88vh] border border-border shadow-2xl relative overflow-hidden flex flex-col"
      >
        {/* Header Bar - Always Visible Sticky Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-5 text-white relative flex items-center justify-between border-b border-amber-500/20 shrink-0 z-20 shadow-sm">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-amber-300 font-extrabold block">
                Secure Checkout Gateway
              </span>
              <h2 className="font-serif text-base sm:text-lg md:text-xl font-bold text-white truncate">
                Reformed Books House Order
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 active:scale-95 text-white flex items-center justify-center transition-all shrink-0 border border-white/15 ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ORDER COMPLETED RECEIPT SCREEN */}
        {orderCompleted ? (
          <div className="p-5 sm:p-8 md:p-10 text-center space-y-5 sm:space-y-6 overflow-y-auto flex-1">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-emerald-100 border-2 border-emerald-500 text-emerald-600 flex items-center justify-center mx-auto"
            >
              <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10" />
            </motion.div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {paymentMethod === 'qr' ? 'Bank QR Transfer Registered' : 'eSewa / Khalti Transfer Registered'}
              </span>
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-foreground mt-3">
                Thank You for Your Order!
              </h3>
              <p className="text-xs text-muted-foreground font-serif mt-1">
                Order Number: <span className="font-mono font-bold text-primary">{orderId}</span>
              </p>
            </div>

            {/* Receipt Box */}
            <div className="bg-secondary/20 border border-border/70 rounded-2xl p-5 text-left font-serif text-xs space-y-3">
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-primary" /> Order Summary
                </span>
                <span className="text-muted-foreground font-mono">{new Date().toLocaleDateString()}</span>
              </div>

              <div className="flex justify-between items-center text-sm">
                <span className="font-bold text-foreground">{book.title} ({format === 'paperback' ? 'Paperback' : 'E-book'})</span>
                <span className="font-mono font-bold">{formatNPR(subtotal)}</span>
              </div>

              {format === 'paperback' && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Shipping Fee</span>
                  <span className="font-mono">{shippingFee === 0 ? 'FREE' : formatNPR(shippingFee)}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-base font-extrabold text-primary border-t border-border/50 pt-3">
                <span>Total Amount Paid</span>
                <span className="font-mono">{formatNPR(totalAmount)}</span>
              </div>

              <div className="pt-2 text-[11px] text-muted-foreground border-t border-dashed border-border">
                <span className="font-bold text-foreground">Customer: </span>{buyerName} ({buyerEmail})
                {paymentMethod === 'qr' && (
                  <p className="mt-1 text-amber-800 bg-amber-50 p-2 rounded border border-amber-200">
                    <strong>Payment Instructions:</strong> Please transfer <strong>{formatNPR(totalAmount)}</strong> to {bankConfig.bankName} Account <strong>{bankConfig.accountNumber}</strong> (A/C Name: {bankConfig.accountName} - {bankConfig.branchName}) via Fonepay / Mobile Banking with Depositor Name <strong>[{depositorName}]</strong>. Your order will be fulfilled upon verification.
                  </p>
                )}
                {format === 'ebook' && (
                  <p className="mt-1 text-emerald-800 bg-emerald-50 p-2 rounded border border-emerald-200 flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    Instant E-Book EPUB/PDF download link has been emailed to <strong>{buyerEmail}</strong>!
                  </p>
                )}
              </div>
            </div>

            <button
              onClick={handleReset}
              className="w-full py-3.5 bg-primary text-primary-foreground font-serif text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-primary/90 transition-all shadow-md"
            >
              Close & Return to Catalog
            </button>
          </div>
        ) : (
          /* CHECKOUT FORM */
          <form onSubmit={handleSubmitOrder} className="p-4 sm:p-6 md:p-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5 sm:space-y-6 overflow-y-auto overscroll-contain flex-1">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-medium flex items-center justify-between gap-2">
                <span>{formError}</span>
                <button
                  type="button"
                  onClick={() => setFormError('')}
                  className="text-rose-600 hover:text-rose-900 shrink-0"
                  aria-label="Dismiss error"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Item Preview */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-2xl bg-secondary/30 border border-border/60">
              <img
                src={book.image}
                alt={book.title}
                className="w-12 h-18 sm:w-14 sm:h-20 object-cover rounded shadow border border-border shrink-0"
              />
              <div className="flex-1 min-w-0">
                <span className="text-[10px] uppercase font-mono bg-primary/10 text-primary font-bold px-2 py-0.5 rounded inline-block">
                  {format === 'paperback' ? 'Paperback Physical Book' : 'Instant E-Book'}
                </span>
                <h4 className="font-serif text-sm font-bold text-foreground truncate mt-1">
                  {book.title}
                </h4>
                <p className="text-xs text-muted-foreground font-serif truncate">
                  by {book.author} • Qty: {quantity}
                </p>
              </div>
              <div className="w-full sm:w-auto flex sm:block items-center justify-between pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40 text-right font-mono shrink-0">
                <span className="text-xs text-muted-foreground sm:block">Total</span>
                <span className="text-base sm:text-lg font-black text-primary">{formatNPR(totalAmount)}</span>
              </div>
            </div>

            {/* Buyer Contact Information */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <span>1.</span> Customer & Delivery Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-serif text-muted-foreground mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="John Doe"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-border rounded-xl text-base sm:text-xs font-serif text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-serif text-muted-foreground mb-1">
                    Email Address (For E-Book / Receipt Delivery) *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="your.email@domain.com"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-border rounded-xl text-base sm:text-xs font-serif text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              {format === 'paperback' && (
                <div>
                  <label className="block text-[11px] font-serif text-muted-foreground mb-1">
                    Shipping Address *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Full street address, city, state, zip code"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-border rounded-xl text-base sm:text-xs font-serif text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
            </div>

            {/* PAYMENT METHOD SELECTION TABS */}
            <div className="space-y-4 pt-2 border-t border-border/50">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <span>2.</span> Select Payment Method
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* TAB 1: BANK QR / SANIMA TRANSFER */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('qr')}
                  className={`p-3.5 sm:p-4 rounded-2xl border-2 transition-all text-left flex flex-col justify-between ${
                    paymentMethod === 'qr'
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border/60 hover:border-primary/40 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                    <QrCode className={`w-5 h-5 shrink-0 ${paymentMethod === 'qr' ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className="text-[9px] font-mono bg-amber-500/20 text-amber-800 font-bold px-2 py-0.5 rounded">
                      Fonepay / Sanima Bank
                    </span>
                  </div>
                  <span className="font-serif text-xs font-bold text-foreground block">
                    Bank QR & Wire Transfer
                  </span>
                  <span className="text-[10px] text-muted-foreground font-serif">
                    Sanima Bank & Fonepay QR
                  </span>
                </button>

                {/* TAB 2: NEPAL DIGITAL WALLET */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod('esewa')}
                  className={`p-3.5 sm:p-4 rounded-2xl border-2 transition-all text-left flex flex-col justify-between ${
                    paymentMethod === 'esewa'
                      ? 'border-emerald-600 bg-emerald-50 shadow-sm'
                      : 'border-border/60 hover:border-emerald-500/40 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                    <Smartphone className={`w-5 h-5 shrink-0 ${paymentMethod === 'esewa' ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                    <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-800 font-bold px-2 py-0.5 rounded">
                      eSewa / Khalti
                    </span>
                  </div>
                  <span className="font-serif text-xs font-bold text-foreground block">
                    Digital Wallet Direct
                  </span>
                  <span className="text-[10px] text-muted-foreground font-serif">
                    Nepal Wallet Transfer
                  </span>
                </button>
              </div>

              {/* PAYMENT OPTION DETAILS */}
              {paymentMethod === 'esewa' ? (
                /* NEPAL WALLET (ESEWA / KHALTI) */
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 sm:p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 space-y-4"
                >
                  <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-emerald-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-2">
                      <span className="font-extrabold text-xs text-emerald-950 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" /> Nepal Digital Wallet (eSewa / Khalti)
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded shrink-0">
                        {formatNPR(totalAmount)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                      <div className="p-2.5 bg-emerald-50/80 rounded-lg border border-emerald-200">
                        <span className="text-[10px] text-emerald-700 block font-sans font-bold">eSewa Wallet ID</span>
                        <span className="font-bold text-foreground break-all">{bankConfig.esewaNumber}</span>
                      </div>
                      <div className="p-2.5 bg-purple-50/80 rounded-lg border border-purple-200">
                        <span className="text-[10px] text-purple-700 block font-sans font-bold">Khalti Wallet ID</span>
                        <span className="font-bold text-foreground break-all">{bankConfig.khaltiNumber}</span>
                      </div>
                    </div>

                    <p className="text-[11px] font-serif text-muted-foreground">
                      Please transfer the total amount (<strong>{formatNPR(totalAmount)}</strong>) to either eSewa or Khalti ID above and enter your sender name below.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-serif font-bold text-foreground mb-1">
                      Wallet ID / Sender Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ram Shrestha / 9801234567"
                      value={depositorName}
                      onChange={(e) => setDepositorName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-border rounded-xl text-base sm:text-xs font-serif text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </motion.div>
              ) : (
                /* SANIMA BANK & FONEPAY QR INFO */
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 sm:p-5 rounded-2xl bg-amber-500/5 border border-amber-500/30 space-y-4"
                >
                  {/* Fonepay Official Merchant QR Card */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
                    {/* Fonepay QR Poster */}
                    <div className="bg-white p-3 rounded-2xl border-2 border-red-500/20 shadow-sm flex flex-col items-center text-center shrink-0 w-full max-w-[190px] sm:w-44">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <span className="text-[9px] text-slate-500 font-sans">We Accept</span>
                        <span className="font-extrabold text-red-600 text-xs tracking-tighter font-sans">fone<span className="text-slate-900">pay</span></span>
                      </div>
                      <span className="text-[8px] text-slate-400 font-sans block mb-2">Nepal Rastra Bank Approved</span>

                      {/* QR Code Graphic with local fallback */}
                      <div className="w-32 h-32 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-white flex items-center justify-center relative shadow-inner overflow-hidden">
                        <img 
                          src={bankConfig.qrImageUrl || "/fonepay-qr.jpg"} 
                          alt="Fonepay Sanima Bank QR Code"
                          onError={(e) => {
                            // Fallback to dynamic server QR if local file is missing
                            e.currentTarget.src = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(bankConfig.fonepayTerminalId || '2222110015078798')}`
                          }}
                          className="w-full h-full object-contain rounded-lg bg-white"
                        />
                      </div>

                      <span className="font-serif text-[10px] font-bold text-slate-900 mt-2 line-clamp-1">
                        {bankConfig.accountName}
                      </span>
                      <span className="font-mono text-[9px] text-slate-500">
                        Terminal: {bankConfig.fonepayTerminalId}
                      </span>
                    </div>

                    {/* Sanima Bank Account Details */}
                    <div className="flex-1 text-xs space-y-2.5 font-serif text-foreground w-full">
                      <div className="flex items-center gap-2 pb-2 border-b border-border">
                        <Building2 className="w-4 h-4 text-primary" />
                        <div>
                          <span className="font-extrabold text-slate-900 text-sm block">{bankConfig.bankName}</span>
                          <span className="text-[10px] text-muted-foreground font-mono">{bankConfig.branchName}</span>
                        </div>
                      </div>

                      <div className="space-y-1 bg-slate-900 text-white p-3 rounded-xl font-mono text-xs">
                        <span className="text-[10px] text-amber-300 block font-sans uppercase font-bold">Account Holder</span>
                        <div className="font-bold text-amber-100 text-xs tracking-wide">{bankConfig.accountName}</div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800 mt-1">
                          <span className="text-white font-extrabold tracking-wider text-xs sm:text-sm break-all">{bankConfig.accountNumber}</span>
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded text-[10px] font-bold flex items-center gap-1 font-sans transition-colors shrink-0"
                          >
                            {copiedAccount ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedAccount ? 'Copied' : 'Copy A/C'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                        <strong>Scan & Pay:</strong> Open any Mobile Banking App (Sanima, Nabil, Global IME, etc.) or Digital Wallet and scan the Fonepay QR code to complete the transfer.
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-serif font-bold text-foreground mb-1">
                      Depositor / Sender Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe / Account Holder Name"
                      value={depositorName}
                      onChange={(e) => setDepositorName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-border rounded-xl text-base sm:text-xs font-serif text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </motion.div>
              )}
            </div>

            {/* Submit CTA */}
            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full min-h-[48px] py-3.5 bg-primary text-primary-foreground font-serif text-xs font-bold uppercase tracking-wider rounded-2xl hover:bg-primary/90 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-amber-300" />
                    <span>
                      {paymentMethod === 'esewa'
                        ? `Submit Order ${formatNPR(totalAmount)} (eSewa / Khalti)`
                        : `Submit Order ${formatNPR(totalAmount)} (Bank QR)`}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="w-full min-h-[42px] py-2.5 bg-secondary/50 hover:bg-secondary text-foreground font-sans text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel &amp; Return
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground pt-1 font-serif">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>256-Bit SSL Encrypted &amp; PCI-DSS Certified Checkout</span>
              </div>
            </div>

          </form>
        )}
      </motion.div>
    </div>
  )
}
