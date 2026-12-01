'use client'

import React, { useState, useEffect } from 'react'
import {
  Plus,
  Edit3,
  Trash2,
  Save,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Upload,
  Eye,
  X,
  AlertTriangle,
  Download,
  RotateCcw
} from 'lucide-react'
import {
  SiteContent,
  FeaturedCarouselBook,
  MonthlySpotlightBook,
  ManagedBook,
  TestimonialItem,
  CAROUSEL_THEMES,
  MONTHLY_THEMES,
  CarouselThemeId,
  MonthlyThemeId,
  EmblemType,
  DEFAULT_SITE_CONTENT,
  compressImageFile,
  formatNPR
} from '@/lib/site-content'
import { Article, EventItem } from '@/lib/db-data'

interface EditorProps {
  content: SiteContent
  onSave: (next: SiteContent, successMsg: string) => Promise<void>
  isSaving: boolean
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 transition-colors'

const labelCls = 'block text-sm font-medium text-slate-800 mb-1.5'

function SectionWarning({
  message,
  onDismiss
}: {
  message: string
  onDismiss: () => void
}) {
  if (!message) return null
  return (
    <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-amber-700 hover:text-amber-950 p-1 rounded-md"
        aria-label="Dismiss notice"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}

// Shared helper for uploading a compressed cover image or pasting an image URL
function ImageField({
  label,
  value,
  onChange,
  helperText
}: {
  label: string
  value: string
  onChange: (url: string) => void
  helperText?: string
}) {
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadErr('')
    try {
      const dataUrl = await compressImageFile(file, 720, 0.82)
      onChange(dataUrl)
    } catch (err: any) {
      setUploadErr(err?.message || 'Could not process this image file.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-2">
      <label className={labelCls}>{label}</label>
      <div className="flex flex-col sm:flex-row gap-4 items-start">
        <div className="w-20 h-24 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
          {value ? (
            <img src={value} alt="Preview" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs text-slate-400 text-center px-2">No image</span>
          )}
        </div>
        <div className="flex-1 w-full space-y-2.5">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Paste an image link (https://...) or upload a file below"
            className={inputCls}
          />
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors">
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
            {helperText && <span className="text-xs text-slate-500">{helperText}</span>}
          </div>
          {uploadErr && <p className="text-xs text-rose-600">{uploadErr}</p>}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// 1. TOP 3D BOOKS (HOMEPAGE SHOWCASE CAROUSEL)
// ============================================================================
export function FeaturedBooksEditor({ content, onSave, isSaving }: EditorProps) {
  const [editingItem, setEditingItem] = useState<FeaturedCarouselBook | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [eyebrow, setEyebrow] = useState(content.homeSections.featuredBooksEyebrow)
  const [heading, setHeading] = useState(content.homeSections.featuredBooksHeading)
  const [warningMsg, setWarningMsg] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    setEyebrow(content.homeSections.featuredBooksEyebrow)
    setHeading(content.homeSections.featuredBooksHeading)
  }, [content.updatedAt, content.homeSections.featuredBooksEyebrow, content.homeSections.featuredBooksHeading])

  const list = content.featuredBooks

  const handleOpenNew = () => {
    setWarningMsg('')
    setIsNew(true)
    setEditingItem({
      id: `fb-${Date.now()}`,
      title: '',
      subtitle: '',
      description: '',
      author: '',
      genre: 'Reformed Theology',
      themeId: 'emerald',
      emblemType: 'shield',
      paperPageNum: 24,
      linkUrl: '/books/all'
    })
  }

  const handleSaveHeading = async (e: React.FormEvent) => {
    e.preventDefault()
    setWarningMsg('')
    await onSave(
      {
        ...content,
        homeSections: {
          ...content.homeSections,
          featuredBooksEyebrow: eyebrow,
          featuredBooksHeading: heading
        }
      },
      'Top showcase title saved.'
    )
  }

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem) return
    setWarningMsg('')
    const nextList = isNew
      ? [...list, editingItem]
      : list.map((b) => (b.id === editingItem.id ? editingItem : b))

    await onSave(
      { ...content, featuredBooks: nextList },
      isNew ? `"${editingItem.title}" added to Top 3D Books.` : `"${editingItem.title}" updated.`
    )
    setEditingItem(null)
  }

  const handleDelete = async (id: string, title: string) => {
    if (list.length <= 1) {
      setWarningMsg('Keep at least 1 book in the Top 3D Books showcase.')
      setConfirmDeleteId(null)
      return
    }
    setWarningMsg('')
    setConfirmDeleteId(null)
    const nextList = list.filter((b) => b.id !== id)
    await onSave({ ...content, featuredBooks: nextList }, `Removed "${title}" from Top 3D Books.`)
  }

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= list.length) return
    const next = [...list]
    const temp = next[idx]
    next[idx] = next[target]
    next[target] = temp
    await onSave({ ...content, featuredBooks: next }, 'Display order updated.')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Top 3D Books (Homepage Slider)</h2>
          <p className="text-sm text-slate-600 mt-1">
            Shown at the very top of your homepage. Edit the book title, sample page text, and cover color.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-sm font-medium inline-flex items-center gap-2"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>Preview</span>
          </a>
          <button
            type="button"
            onClick={handleOpenNew}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        </div>
      </div>

      {/* Section Title */}
      <form onSubmit={handleSaveHeading} className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1 w-full">
          <label className={labelCls}>Small Top Label</label>
          <input
            type="text"
            value={eyebrow}
            onChange={(e) => setEyebrow(e.target.value)}
            className={inputCls}
          />
        </div>
        <div className="flex-1 w-full">
          <label className={labelCls}>Section Title</label>
          <input
            type="text"
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            className={inputCls}
          />
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Save className="w-4 h-4" />
          <span>Save Title</span>
        </button>
      </form>

      <SectionWarning message={warningMsg} onDismiss={() => setWarningMsg('')} />

      {/* Books Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((book, idx) => {
          const theme = CAROUSEL_THEMES[book.themeId] || CAROUSEL_THEMES.emerald
          return (
            <div
              key={book.id}
              className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col min-[400px]:flex-row gap-4 justify-between items-start"
            >
              <div
                className="w-20 h-28 rounded-lg shrink-0 flex flex-col items-center justify-center p-2 text-center text-white shadow-sm"
                style={{ backgroundColor: theme.swatch }}
              >
                <span className="text-xs font-semibold leading-snug line-clamp-3">{book.title}</span>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="text-xs text-slate-500">
                  Slide {idx + 1} · {book.genre}
                </div>
                <h3 className="text-base font-semibold text-slate-900 truncate">{book.title}</h3>
                <p className="text-sm text-slate-600 truncate">by {book.author}</p>
                <p className="text-sm text-slate-500 line-clamp-2">{book.description}</p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNew(false)
                      setEditingItem({ ...book })
                    }}
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg disabled:opacity-35"
                    title="Move earlier"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === list.length - 1}
                    className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg disabled:opacity-35"
                    title="Move later"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  {confirmDeleteId === book.id ? (
                    <div className="ml-auto flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDelete(book.id, book.title)}
                        className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(book.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg ml-auto transition-colors"
                      title="Remove slide"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Edit / Create Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleSaveItem}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">
                {isNew ? 'Add Top Showcase Book' : `Edit: ${editingItem.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Book Title *</label>
                  <input
                    required
                    type="text"
                    value={editingItem.title}
                    onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                    placeholder="e.g. Reformed Theology"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Author *</label>
                  <input
                    required
                    type="text"
                    value={editingItem.author}
                    onChange={(e) => setEditingItem({ ...editingItem, author: e.target.value })}
                    placeholder="e.g. Dr. James Mitchell"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Subtitle</label>
                  <input
                    type="text"
                    value={editingItem.subtitle}
                    onChange={(e) => setEditingItem({ ...editingItem, subtitle: e.target.value })}
                    placeholder="Short subtitle"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Category Label</label>
                  <input
                    type="text"
                    value={editingItem.genre}
                    onChange={(e) => setEditingItem({ ...editingItem, genre: e.target.value })}
                    placeholder="e.g. Sovereign Grace"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Sample Page Text &amp; Description *</label>
                <textarea
                  required
                  rows={4}
                  value={editingItem.description}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Link to Book Page</label>
                  <select
                    value={editingItem.linkUrl || '/books/all'}
                    onChange={(e) => setEditingItem({ ...editingItem, linkUrl: e.target.value })}
                    className={inputCls}
                  >
                    <option value="/books/all">All Books (/books/all)</option>
                    {content.books.map((b) => (
                      <option key={b.id} value={`/books/${b.id}`}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sample Page Number</label>
                  <input
                    type="number"
                    value={editingItem.paperPageNum}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, paperPageNum: parseInt(e.target.value) || 1 })
                    }
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Cover Color</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(CAROUSEL_THEMES) as CarouselThemeId[]).map((tid) => {
                    const preset = CAROUSEL_THEMES[tid]
                    const active = editingItem.themeId === tid
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setEditingItem({ ...editingItem, themeId: tid })}
                        className={`p-2.5 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                          active
                            ? 'border-slate-900 bg-slate-100 font-semibold'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full shrink-0 border border-black/15"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        <span className="text-sm text-slate-800 truncate">{preset.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className={labelCls}>Cover Emblem Icon</label>
                <div className="flex flex-wrap gap-2">
                  {(['shield', 'leaves', 'sunburst', 'star', 'lamp'] as EmblemType[]).map((emb) => (
                    <button
                      key={emb}
                      type="button"
                      onClick={() => setEditingItem({ ...editingItem, emblemType: emb })}
                      className={`px-4 py-2 rounded-lg border text-sm capitalize transition-colors ${
                        editingItem.emblemType === emb
                          ? 'bg-slate-900 text-white border-slate-900 font-medium'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {emb}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 2. MONTHLY PICKS & HOMEPAGE HIGHLIGHTS
// ============================================================================
export function MonthlySpotlightEditor({ content, onSave, isSaving }: EditorProps) {
  const [editingCard, setEditingCard] = useState<MonthlySpotlightBook | null>(null)
  const [isNewCard, setIsNewCard] = useState(false)
  const [sections, setSections] = useState(content.homeSections)
  const [warningMsg, setWarningMsg] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    setSections(content.homeSections)
  }, [content.updatedAt, content.homeSections])

  const handleSaveSections = async (e: React.FormEvent) => {
    e.preventDefault()
    setWarningMsg('')
    await onSave(
      { ...content, homeSections: sections },
      'Homepage highlights and banners saved.'
    )
  }

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCard) return
    setWarningMsg('')
    const nextCards = isNewCard
      ? [...content.featuredThisMonth, editingCard]
      : content.featuredThisMonth.map((c) => (c.id === editingCard.id ? editingCard : c))

    await onSave(
      { ...content, featuredThisMonth: nextCards },
      `"${editingCard.title}" saved in Monthly Picks.`
    )
    setEditingCard(null)
  }

  const handleDeleteCard = async (id: string, title: string) => {
    if (content.featuredThisMonth.length <= 1) {
      setWarningMsg('Keep at least 1 card in Featured This Month.')
      setConfirmDeleteId(null)
      return
    }
    setWarningMsg('')
    setConfirmDeleteId(null)
    const nextCards = content.featuredThisMonth.filter((c) => c.id !== id)
    await onSave({ ...content, featuredThisMonth: nextCards }, `Removed "${title}".`)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Monthly Picks &amp; Homepage Banners</h2>
          <p className="text-sm text-slate-600 mt-1">
            Edit the 3 featured monthly cards, the top announcement bar, the 4 highlight boxes, and the quote banner.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNewCard(true)
            setEditingCard({
              id: `ftm-${Date.now()}`,
              linkedBookId: content.books[0]?.id || '1',
              title: '',
              author: '',
              genre: 'Featured Pick',
              themeId: 'sapphire',
              emblem: '📖'
            })
          }}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Monthly Card</span>
        </button>
      </div>

      <SectionWarning message={warningMsg} onDismiss={() => setWarningMsg('')} />

      {/* Monthly Spotlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {content.featuredThisMonth.map((card) => {
          const theme = MONTHLY_THEMES[card.themeId] || MONTHLY_THEMES.sapphire
          return (
            <div
              key={card.id}
              className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-4"
            >
              <div
                className="aspect-[4/3] rounded-lg p-5 text-white flex flex-col justify-between items-center text-center"
                style={{ backgroundColor: theme.swatch }}
              >
                <span className="text-xs uppercase tracking-wider text-white/85 font-medium">
                  {card.genre}
                </span>
                <div>
                  <div className="text-3xl mb-2">{card.emblem}</div>
                  <h3 className="text-lg font-semibold leading-snug">{card.title}</h3>
                </div>
                <span className="text-xs text-white/90">by {card.author}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNewCard(false)
                    setEditingCard({ ...card })
                  }}
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Card</span>
                </button>
                {confirmDeleteId === card.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(card.id, card.title)}
                      className="px-2.5 py-2 bg-rose-600 text-white text-xs font-medium rounded-lg"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-2 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(card.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete card"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Homepage Banners & 4 Highlight Boxes */}
      <form onSubmit={handleSaveSections} className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
        <div className="pb-4 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">Homepage Banners &amp; Highlight Boxes</h3>
          <p className="text-sm text-slate-600 mt-1">
            Edit the text ribbons shown across the top and middle of your homepage.
          </p>
        </div>

        {/* 1. Top Bar */}
        <div className="space-y-4">
          <h4 className="text-sm font-semibold text-slate-900">1. Top Website Announcement Bar</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Small Badge Label</label>
              <input
                type="text"
                value={sections.announcementBadge}
                onChange={(e) => setSections({ ...sections, announcementBadge: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Action Link Text</label>
              <input
                type="text"
                value={sections.announcementLinkText}
                onChange={(e) => setSections({ ...sections, announcementLinkText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Main Message</label>
              <input
                type="text"
                value={sections.announcementText}
                onChange={(e) => setSections({ ...sections, announcementText: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary Message</label>
              <input
                type="text"
                value={sections.announcementSubtext}
                onChange={(e) => setSections({ ...sections, announcementSubtext: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* 2. 4 Highlight Boxes */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              2. Four Highlight Boxes (Above &ldquo;Featured This Month&rdquo;)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter promotional numbers or short publisher strengths (e.g. Faithful Translations, Free Delivery).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sections.stats.map((st, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <input
                  type="text"
                  value={st.value}
                  onChange={(e) => {
                    const nextStats = sections.stats.map((item, i) =>
                      i === idx ? { ...item, value: e.target.value } : item
                    )
                    setSections({ ...sections, stats: nextStats })
                  }}
                  placeholder="Headline value"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-900"
                />
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) => {
                    const nextStats = sections.stats.map((item, i) =>
                      i === idx ? { ...item, label: e.target.value } : item
                    )
                    setSections({ ...sections, stats: nextStats })
                  }}
                  placeholder="Description label"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 3. Section Titles */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Monthly Section Title</label>
            <input
              type="text"
              value={sections.monthlyHeading}
              onChange={(e) => setSections({ ...sections, monthlyHeading: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Monthly Section Subtitle</label>
            <input
              type="text"
              value={sections.monthlyDescription}
              onChange={(e) => setSections({ ...sections, monthlyDescription: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        {/* 4. Quote Banner */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <h4 className="text-sm font-semibold text-slate-900">3. Publishing Manifesto Quote Banner</h4>
          <input
            type="text"
            value={sections.manifestoLabel}
            onChange={(e) => setSections({ ...sections, manifestoLabel: e.target.value })}
            placeholder="Small label"
            className={inputCls}
          />
          <textarea
            rows={2}
            value={sections.manifestoQuote}
            onChange={(e) => setSections({ ...sections, manifestoQuote: e.target.value })}
            className={inputCls}
          />
          <input
            type="text"
            value={sections.manifestoAuthor}
            onChange={(e) => setSections({ ...sections, manifestoAuthor: e.target.value })}
            placeholder="Author / attribution"
            className={inputCls}
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save All Banners'}</span>
          </button>
        </div>
      </form>

      {/* Edit Monthly Card Modal */}
      {editingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleSaveCard}
            className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">
                {isNewCard ? 'Add Monthly Card' : `Edit: ${editingCard.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className={labelCls}>Title *</label>
                <input
                  required
                  type="text"
                  value={editingCard.title}
                  onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Author / Series *</label>
                  <input
                    required
                    type="text"
                    value={editingCard.author}
                    onChange={(e) => setEditingCard({ ...editingCard, author: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Category Label</label>
                  <input
                    type="text"
                    value={editingCard.genre}
                    onChange={(e) => setEditingCard({ ...editingCard, genre: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Opens Book Page</label>
                  <select
                    value={editingCard.linkedBookId}
                    onChange={(e) => setEditingCard({ ...editingCard, linkedBookId: e.target.value })}
                    className={inputCls}
                  >
                    {content.books.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Card Symbol</label>
                  <input
                    type="text"
                    value={editingCard.emblem}
                    onChange={(e) => setEditingCard({ ...editingCard, emblem: e.target.value })}
                    placeholder="e.g. 🛡️"
                    className={`${inputCls} text-center`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Card Color</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(MONTHLY_THEMES) as MonthlyThemeId[]).map((tid) => {
                    const preset = MONTHLY_THEMES[tid]
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => setEditingCard({ ...editingCard, themeId: tid })}
                        className={`p-2.5 rounded-lg border flex items-center gap-2.5 ${
                          editingCard.themeId === tid
                            ? 'border-slate-900 bg-slate-100 font-semibold'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        <span className="text-sm text-slate-800">{preset.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Card</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 3. BOOK CATALOG (EXPLORE OUR LIBRARY)
// ============================================================================
export function LibraryCatalogEditor({ content, onSave, isSaving }: EditorProps) {
  const [editingBook, setEditingBook] = useState<ManagedBook | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [libHeading, setLibHeading] = useState(content.homeSections.libraryHeading)
  const [libDesc, setLibDesc] = useState(content.homeSections.libraryDescription)
  const [warningMsg, setWarningMsg] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    setLibHeading(content.homeSections.libraryHeading)
    setLibDesc(content.homeSections.libraryDescription)
  }, [content.updatedAt, content.homeSections.libraryHeading, content.homeSections.libraryDescription])

  const filtered = content.books.filter(
    (b) =>
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleOpenAdd = () => {
    setWarningMsg('')
    setIsNew(true)
    setEditingBook({
      id: `${Date.now()}`,
      title: '',
      subtitle: '',
      author: '',
      category: 'Sovereign Grace',
      price: 1200,
      image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
      description: '',
      paperPageNum: 220,
      isbn: '978-1-68359-010',
      sampleExcerpt: '"To know God in truth is to rest in His eternal decree..."',
      inStock: true
    })
  }

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBook) return
    setWarningMsg('')
    const nextBooks = isNew
      ? [...content.books, editingBook]
      : content.books.map((b) => (b.id === editingBook.id ? editingBook : b))

    await onSave(
      { ...content, books: nextBooks },
      isNew ? `"${editingBook.title}" added to catalog.` : `"${editingBook.title}" updated.`
    )
    setEditingBook(null)
  }

  const handleDeleteBook = async (id: string, title: string) => {
    if (content.books.length <= 1) {
      setWarningMsg('Keep at least 1 book in your catalog.')
      setConfirmDeleteId(null)
      return
    }
    setWarningMsg('')
    setConfirmDeleteId(null)
    const nextBooks = content.books.filter((b) => b.id !== id)
    await onSave({ ...content, books: nextBooks }, `Deleted "${title}" from catalog.`)
  }

  const handleSaveLibraryHeading = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(
      {
        ...content,
        homeSections: {
          ...content.homeSections,
          libraryHeading: libHeading,
          libraryDescription: libDesc
        }
      },
      'Library heading saved.'
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Book Catalog ({content.books.length} Books)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Add books, upload cover photos, or update NPR prices. Changes appear across your entire bookstore immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Book</span>
        </button>
      </div>

      {/* Section Title & Search */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleSaveLibraryHeading}
          className="lg:col-span-8 bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-3"
        >
          <div className="flex-1 w-full">
            <label className={labelCls}>Homepage Section Title</label>
            <input
              type="text"
              value={libHeading}
              onChange={(e) => setLibHeading(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="flex-1 w-full">
            <label className={labelCls}>Subtitle</label>
            <input
              type="text"
              value={libDesc}
              onChange={(e) => setLibDesc(e.target.value)}
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium shrink-0"
          >
            Save Title
          </button>
        </form>

        <div className="lg:col-span-4 bg-white p-4 rounded-xl border border-slate-200 flex items-end">
          <div className="w-full">
            <label className={labelCls}>Search Books</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Title, author, or category..."
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <SectionWarning message={warningMsg} onDismiss={() => setWarningMsg('')} />

      {/* Books Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((book) => (
          <div
            key={book.id}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
          >
            <div className="p-5 space-y-3">
              <div className="flex gap-4">
                <div className="w-20 h-28 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-100">
                  <img src={book.image} alt={book.title} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-medium text-slate-500 truncate">{book.category}</div>
                  <h3 className="text-base font-semibold text-slate-900 line-clamp-2 leading-snug">
                    {book.title}
                  </h3>
                  <p className="text-sm text-slate-600 truncate">by {book.author}</p>
                  <div className="text-sm font-semibold text-slate-900 pt-1">
                    {formatNPR(book.price)} · {book.paperPageNum || 240} pages
                  </div>
                </div>
              </div>
              <p className="text-sm text-slate-500 line-clamp-2">{book.description}</p>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <a
                href={`/books/${book.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 font-medium"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View</span>
              </a>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false)
                    setEditingBook({ ...book })
                  }}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg inline-flex items-center gap-1.5 text-sm"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {confirmDeleteId === book.id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDeleteBook(book.id, book.title)}
                      className="px-2.5 py-1.5 bg-rose-600 text-white text-xs font-medium rounded-lg"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(book.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete book"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Book Modal */}
      {editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleSaveBook}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">
                {isNew ? 'Add New Book' : `Edit Book: ${editingBook.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Book Title *</label>
                  <input
                    required
                    type="text"
                    value={editingBook.title}
                    onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Author *</label>
                  <input
                    required
                    type="text"
                    value={editingBook.author}
                    onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Subtitle</label>
                  <input
                    type="text"
                    value={editingBook.subtitle || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, subtitle: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Category *</label>
                  <input
                    required
                    type="text"
                    value={editingBook.category}
                    onChange={(e) => setEditingBook({ ...editingBook, category: e.target.value })}
                    placeholder="e.g. Sovereign Grace, Christian Living"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Paperback Price (NPR) *</label>
                  <input
                    required
                    type="number"
                    step="1"
                    min="0"
                    value={editingBook.price}
                    onChange={(e) =>
                      setEditingBook({ ...editingBook, price: parseFloat(e.target.value) || 0 })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Pages</label>
                  <input
                    type="number"
                    value={editingBook.paperPageNum || 200}
                    onChange={(e) =>
                      setEditingBook({ ...editingBook, paperPageNum: parseInt(e.target.value) || 0 })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>ISBN</label>
                  <input
                    type="text"
                    value={editingBook.isbn || ''}
                    onChange={(e) => setEditingBook({ ...editingBook, isbn: e.target.value })}
                    placeholder="978-1-..."
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>

              <ImageField
                label="Book Cover Image"
                value={editingBook.image}
                onChange={(url) => setEditingBook({ ...editingBook, image: url })}
                helperText="Recommended portrait ratio (2:3)"
              />

              <div>
                <label className={labelCls}>Book Description *</label>
                <textarea
                  required
                  rows={4}
                  value={editingBook.description}
                  onChange={(e) => setEditingBook({ ...editingBook, description: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Sample E-Book Excerpt</label>
                <textarea
                  rows={2}
                  value={editingBook.sampleExcerpt || ''}
                  onChange={(e) => setEditingBook({ ...editingBook, sampleExcerpt: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Book'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 4. ARTICLES & ESSAYS
// ============================================================================
export function ArticlesEditor({ content, onSave, isSaving }: EditorProps) {
  const [editingArticle, setEditingArticle] = useState<Article | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const handleOpenNew = () => {
    setIsNew(true)
    setEditingArticle({
      id: `a-${Date.now()}`,
      title: '',
      excerpt: '',
      content: '',
      author: 'Editorial Board',
      date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      readTime: '5 min read',
      category: 'Practical Faith',
      image: 'https://images.unsplash.com/photo-1491841573190-7111a62d00f4?w=600&h=400&fit=crop'
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingArticle) return
    const next = isNew
      ? [editingArticle, ...content.articles]
      : content.articles.map((a) => (a.id === editingArticle.id ? editingArticle : a))
    await onSave(
      { ...content, articles: next },
      isNew ? `"${editingArticle.title}" published.` : `"${editingArticle.title}" updated.`
    )
    setEditingArticle(null)
  }

  const handleDelete = async (id: string, title: string) => {
    setConfirmDeleteId(null)
    const next = content.articles.filter((a) => a.id !== id)
    await onSave({ ...content, articles: next }, `Removed "${title}".`)
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Articles &amp; Essays ({content.articles.length})
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Write and publish essays or book excerpts shown on the Articles page.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="/articles"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-lg text-sm font-medium inline-flex items-center gap-2"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>Preview</span>
          </a>
          <button
            type="button"
            onClick={handleOpenNew}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Write Article</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {content.articles.map((art) => (
          <div
            key={art.id}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="aspect-video bg-slate-100 overflow-hidden">
                <img src={art.image} alt={art.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-5 space-y-2">
                <div className="text-xs text-slate-500">
                  {art.category} · {art.date} · {art.readTime}
                </div>
                <h3 className="text-base font-semibold text-slate-900 line-clamp-2 leading-snug">
                  {art.title}
                </h3>
                <p className="text-sm text-slate-600">by {art.author}</p>
                <p className="text-sm text-slate-500 line-clamp-2">{art.excerpt}</p>
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsNew(false)
                  setEditingArticle({ ...art })
                }}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              {confirmDeleteId === art.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDelete(art.id, art.title)}
                    className="px-2.5 py-1.5 bg-rose-600 text-white text-xs font-medium rounded-lg"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2.5 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(art.id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete article"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Article Editor Modal */}
      {editingArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">
                {isNew ? 'Write New Article' : `Edit Article: ${editingArticle.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className={labelCls}>Headline *</label>
                <input
                  required
                  type="text"
                  value={editingArticle.title}
                  onChange={(e) => setEditingArticle({ ...editingArticle, title: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className={labelCls}>Author *</label>
                  <input
                    required
                    type="text"
                    value={editingArticle.author}
                    onChange={(e) => setEditingArticle({ ...editingArticle, author: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Category *</label>
                  <input
                    required
                    type="text"
                    value={editingArticle.category}
                    onChange={(e) => setEditingArticle({ ...editingArticle, category: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Date</label>
                  <input
                    type="text"
                    value={editingArticle.date}
                    onChange={(e) => setEditingArticle({ ...editingArticle, date: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Read Time</label>
                  <input
                    type="text"
                    value={editingArticle.readTime}
                    onChange={(e) => setEditingArticle({ ...editingArticle, readTime: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <ImageField
                label="Header Image"
                value={editingArticle.image}
                onChange={(url) => setEditingArticle({ ...editingArticle, image: url })}
                helperText="Recommended landscape image (16:9)"
              />

              <div>
                <label className={labelCls}>Short Summary *</label>
                <textarea
                  required
                  rows={2}
                  value={editingArticle.excerpt}
                  onChange={(e) => setEditingArticle({ ...editingArticle, excerpt: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Full Article Text *</label>
                <textarea
                  required
                  rows={7}
                  value={editingArticle.content}
                  onChange={(e) => setEditingArticle({ ...editingArticle, content: e.target.value })}
                  placeholder="Write your essay here..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Publishing...' : 'Save Article'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 5. EVENTS & HOMEPAGE NOTICE POPUP
// ============================================================================
export function EventsAndPopupEditor({
  content,
  onSave,
  isSaving,
  popupActive,
  setPopupActive,
  popupTitle,
  setPopupTitle,
  popupSubtitle,
  setPopupSubtitle,
  popupDate,
  setPopupDate,
  popupVenue,
  setPopupVenue,
  onSavePopup
}: EditorProps & {
  popupActive: boolean
  setPopupActive: (v: boolean) => void
  popupTitle: string
  setPopupTitle: (v: string) => void
  popupSubtitle: string
  setPopupSubtitle: (v: string) => void
  popupDate: string
  setPopupDate: (v: string) => void
  popupVenue: string
  setPopupVenue: (v: string) => void
  onSavePopup: (e: React.FormEvent) => void
}) {
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const handleOpenNew = () => {
    setIsNew(true)
    setEditingEvent({
      id: `e-${Date.now()}`,
      title: '',
      subtitle: '',
      category: 'book-release',
      categoryLabel: 'Book Release',
      status: 'UPCOMING',
      date: '',
      time: '14:00 - 17:00',
      location: 'Reformed Books House Hall',
      badge: 'Special Event',
      discountRate: '',
      description: '',
      highlights: ['Free study guide for attendees', 'Live Q&A with author'],
      image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&h=500&fit=crop',
      registrationUrl: '/books/all'
    })
  }

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingEvent) return
    const next = isNew
      ? [editingEvent, ...content.events]
      : content.events.map((ev) => (ev.id === editingEvent.id ? editingEvent : ev))
    await onSave(
      { ...content, events: next },
      isNew ? `Event "${editingEvent.title}" added.` : `Event "${editingEvent.title}" updated.`
    )
    setEditingEvent(null)
  }

  const handleDeleteEvent = async (id: string, title: string) => {
    setConfirmDeleteId(null)
    const next = content.events.filter((ev) => ev.id !== id)
    await onSave({ ...content, events: next }, `Removed event "${title}".`)
  }

  return (
    <div className="space-y-6">
      {/* Events List */}
      <div className="space-y-4">
        <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Events &amp; Special Sales ({content.events.length})
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Manage book launches, seminars, and special discounts shown on the Events page.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenNew}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {content.events.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col min-[400px]:flex-row gap-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0 bg-slate-100 border border-slate-200">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    {ev.status}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 line-clamp-2">{ev.title}</h3>
                  <p className="text-sm text-slate-600">
                    {ev.date} · {ev.location}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsNew(false)
                    setEditingEvent({ ...ev })
                  }}
                  className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                {confirmDeleteId === ev.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(ev.id, ev.title)}
                      className="px-2.5 py-1.5 bg-rose-600 text-white text-xs font-medium rounded-lg"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(ev.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Homepage Visitor Popup */}
      <div className="bg-white p-6 rounded-xl border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Homepage Visitor Notice Popup</h3>
            <p className="text-sm text-slate-600 mt-1">
              Turn this ON only when you want a pop-up announcement to greet visitors on the homepage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPopupActive(!popupActive)}
            className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 shrink-0 ${
              popupActive
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 border border-slate-300'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${popupActive ? 'bg-white' : 'bg-slate-400'}`} />
            <span>{popupActive ? 'Popup is ON' : 'Popup is OFF'}</span>
          </button>
        </div>

        <form onSubmit={onSavePopup} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
          <div>
            <label className={labelCls}>Popup Title</label>
            <input
              type="text"
              value={popupTitle}
              onChange={(e) => setPopupTitle(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Subtitle</label>
            <input
              type="text"
              value={popupSubtitle}
              onChange={(e) => setPopupSubtitle(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Date</label>
            <input
              type="text"
              value={popupDate}
              onChange={(e) => setPopupDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Location / Venue</label>
            <input
              type="text"
              value={popupVenue}
              onChange={(e) => setPopupVenue(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Popup Settings</span>
            </button>
          </div>
        </form>
      </div>

      {/* Event Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEvent}
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate pr-2">
                {isNew ? 'Add New Event' : `Edit Event: ${editingEvent.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className={labelCls}>Event Title *</label>
                <input
                  required
                  type="text"
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Subtitle</label>
                <input
                  type="text"
                  value={editingEvent.subtitle}
                  onChange={(e) => setEditingEvent({ ...editingEvent, subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Category</label>
                  <select
                    value={editingEvent.category}
                    onChange={(e) => setEditingEvent({ ...editingEvent, category: e.target.value as any })}
                    className={inputCls}
                  >
                    <option value="special-sale">Special Sale</option>
                    <option value="book-release">Book Release</option>
                    <option value="symposium">Symposium / Fair</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status</label>
                  <select
                    value={editingEvent.status}
                    onChange={(e) => setEditingEvent({ ...editingEvent, status: e.target.value as any })}
                    className={inputCls}
                  >
                    <option value="ONGOING">ONGOING</option>
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="ENDED">ENDED</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Discount Label</label>
                  <input
                    type="text"
                    value={editingEvent.discountRate || ''}
                    onChange={(e) => setEditingEvent({ ...editingEvent, discountRate: e.target.value })}
                    placeholder="e.g. 25% OFF"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Date *</label>
                  <input
                    required
                    type="text"
                    value={editingEvent.date}
                    onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Time</label>
                  <input
                    type="text"
                    value={editingEvent.time}
                    onChange={(e) => setEditingEvent({ ...editingEvent, time: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Location *</label>
                  <input
                    required
                    type="text"
                    value={editingEvent.location}
                    onChange={(e) => setEditingEvent({ ...editingEvent, location: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>

              <ImageField
                label="Event Banner Image"
                value={editingEvent.image}
                onChange={(url) => setEditingEvent({ ...editingEvent, image: url })}
              />

              <div>
                <label className={labelCls}>Description *</label>
                <textarea
                  required
                  rows={3}
                  value={editingEvent.description}
                  onChange={(e) => setEditingEvent({ ...editingEvent, description: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className={labelCls}>Highlights (One per line)</label>
                <textarea
                  rows={3}
                  value={editingEvent.highlights.join('\n')}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      highlights: e.target.value.split('\n').filter(Boolean)
                    })
                  }
                  className={inputCls}
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Event</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// 6. READER TESTIMONIALS & ABOUT US PAGE
// ============================================================================
export function CommunityAboutEditor({ content, onSave, isSaving }: EditorProps) {
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(content.testimonials)
  const [about, setAbout] = useState(content.about)

  useEffect(() => {
    setTestimonials(content.testimonials)
    setAbout(content.about)
  }, [content.updatedAt, content.testimonials, content.about])

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(
      { ...content, testimonials, about },
      'Reader Reviews and About page updated.'
    )
  }

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Reader Reviews &amp; About Us Page</h2>
          <p className="text-sm text-slate-600 mt-1">
            Update the 3 reader reviews shown on your homepage and edit your Vision, Mission, and Story on the About page.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving...' : 'Save All Changes'}</span>
        </button>
      </div>

      {/* Testimonials */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
          Homepage Reader Reviews
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {testimonials.map((t, idx) => (
            <div key={t.id || idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="text-sm font-semibold text-slate-800">Review {idx + 1}</div>
              <div>
                <label className={labelCls}>Reviewer Name</label>
                <input
                  type="text"
                  value={t.name}
                  onChange={(e) =>
                    setTestimonials(
                      testimonials.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Role / Title</label>
                <input
                  type="text"
                  value={t.role}
                  onChange={(e) =>
                    setTestimonials(
                      testimonials.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Book Title</label>
                <input
                  type="text"
                  value={t.book}
                  onChange={(e) =>
                    setTestimonials(
                      testimonials.map((item, i) => (i === idx ? { ...item, book: e.target.value } : item))
                    )
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Quote</label>
                <textarea
                  rows={3}
                  value={t.quote}
                  onChange={(e) =>
                    setTestimonials(
                      testimonials.map((item, i) => (i === idx ? { ...item, quote: e.target.value } : item))
                    )
                  }
                  className={inputCls}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* About Page */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
          About Us Page (/about)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Main Headline</label>
            <input
              type="text"
              value={about.heroTitle}
              onChange={(e) => setAbout({ ...about, heroTitle: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Featured Quote</label>
            <input
              type="text"
              value={about.heroQuote}
              onChange={(e) => setAbout({ ...about, heroQuote: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Our Vision</label>
            <textarea
              rows={3}
              value={about.vision}
              onChange={(e) => setAbout({ ...about, vision: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Our Mission</label>
            <textarea
              rows={3}
              value={about.mission}
              onChange={(e) => setAbout({ ...about, mission: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Publisher Story</label>
            <textarea
              rows={3}
              value={about.story}
              onChange={(e) => setAbout({ ...about, story: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </div>
    </form>
  )
}

// ============================================================================
// 7. BACKUP & RESTORE
// ============================================================================
export function BackupRestorePanel({ content, onSave, isSaving }: EditorProps) {
  const [importError, setImportError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `reformed-books-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError('')
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(reader.result as string)
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.books)) {
          setImportError('Invalid backup file. Please choose a valid Reformed Books House JSON file.')
          return
        }
        await onSave(parsed as SiteContent, 'Website content restored from backup.')
      } catch {
        setImportError('Could not read this file. Please make sure it is a valid JSON backup.')
      }
    }
    reader.readAsText(file)
  }

  const handleResetDefaults = async () => {
    setConfirmReset(false)
    await onSave(DEFAULT_SITE_CONTENT, 'Website content restored to default catalog.')
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-xl font-semibold text-slate-900">Backup &amp; Reset</h2>
        <p className="text-sm text-slate-600 mt-1">
          Save a copy of all your books, articles, events, and uploaded images before moving servers or making major changes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">1. Download Backup</h3>
            <p className="text-sm text-slate-600">
              Save all current website data to your computer as a single file.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download File (.json)</span>
          </button>
        </div>

        <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900">2. Restore Backup</h3>
            <p className="text-sm text-slate-600">
              Upload a saved backup file to bring back your books and articles.
            </p>
            {importError && <p className="text-xs text-rose-600">{importError}</p>}
          </div>
          <label className="cursor-pointer w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2">
            <Upload className="w-4 h-4" />
            <span>Choose Backup File</span>
            <input type="file" accept=".json,application/json" onChange={handleUploadBackup} className="hidden" />
          </label>
        </div>

        <div className="p-5 rounded-xl bg-rose-50/50 border border-rose-200 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-rose-950">3. Reset to Defaults</h3>
            <p className="text-sm text-rose-900/80">
              Restore the original starter catalog and articles.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleResetDefaults}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-medium"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Defaults</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
