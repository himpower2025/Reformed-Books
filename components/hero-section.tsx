'use client'

import { BookCarouselLight } from '@/components/book-carousel-light'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Sparkles, ArrowRight } from 'lucide-react'
import { useSiteContent } from '@/hooks/use-site-content'
import { MONTHLY_THEMES } from '@/lib/site-content'

export function HeroSection() {
  const { content } = useSiteContent()
  const { homeSections, featuredThisMonth } = content

  return (
    <>
      {/* Light Carousel Book Showcase */}
      <BookCarouselLight />

      {/* High-Energy Publisher Stats Ribbon */}
      <section className="bg-gradient-to-r from-primary/5 via-accent/10 to-primary/5 py-6 sm:py-10 border-y border-border/60 relative overflow-hidden">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 md:px-12 lg:px-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 text-center">
            {homeSections.stats.map((stat, idx) => (
              <div key={idx} className="p-3 sm:p-4 rounded-xl bg-white/75 backdrop-blur-sm border border-border/40 shadow-sm flex flex-col justify-center">
                <span
                  className={`text-xl sm:text-2xl md:text-3xl font-extrabold font-serif block mb-1 break-words leading-tight ${
                    idx === 1 ? 'text-accent' : idx === 3 ? 'text-emerald-600' : 'text-primary'
                  }`}
                >
                  {stat.value}
                </span>
                <span className="text-[10px] sm:text-xs uppercase tracking-wider font-bold text-muted-foreground leading-snug">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured This Month Section */}
      <section className="py-14 sm:py-20 md:py-28 bg-background relative overflow-hidden">
        {/* Soft floating background decorative circles */}
        <div className="absolute top-1/4 right-0 w-80 h-80 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 md:px-12 lg:px-16 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 sm:mb-16 gap-5 sm:gap-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] sm:text-xs uppercase tracking-widest font-extrabold text-accent bg-accent/10 px-3 py-1 rounded-full flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-accent animate-spin" />
                  {homeSections.monthlyEyebrow}
                </span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight">
                {homeSections.monthlyHeading}
              </h2>
              <p className="text-muted-foreground max-w-2xl text-sm sm:text-base leading-relaxed mt-2 font-serif">
                {homeSections.monthlyDescription}
              </p>
            </div>

            <Link
              href="/books/all"
              className="inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-primary hover:text-accent bg-white border border-border px-5 py-3 rounded-full shadow-sm hover:shadow-md transition-all self-start md:self-auto w-full sm:w-auto"
            >
              <span>Explore All Publications</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-10">
            {featuredThisMonth.map((book) => {
              const theme = MONTHLY_THEMES[book.themeId] || MONTHLY_THEMES.sapphire
              const targetHref = book.linkedBookId ? `/books/${book.linkedBookId}` : '/books/all'
              return (
                <Link key={book.id} href={targetHref} className="block group">
                  <motion.div
                    whileHover={{ y: -10, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 15 }}
                    className="bg-card rounded-2xl p-4 sm:p-5 border border-border/50 hover:border-accent/40 shadow-md hover:shadow-2xl transition-all duration-300 h-full flex flex-col justify-between"
                  >
                    <div className="aspect-[4/4.2] sm:aspect-[3/4] rounded-xl mb-4 sm:mb-5 overflow-hidden relative shadow-lg group-hover:shadow-2xl transition-all duration-500 border border-border/20">
                      {/* Beautiful Book Cover */}
                      <div className={`w-full h-full bg-gradient-to-b ${theme.color} p-5 sm:p-8 flex flex-col justify-between items-center text-center relative transition-transform duration-500 ease-out`}>
                        {/* Spine crease shadow simulating a real book */}
                        <div className="absolute top-0 bottom-0 left-3 w-1.5 bg-black/15 shadow-inner pointer-events-none" />
                        <div className="absolute top-0 bottom-0 left-4 w-px bg-white/5 pointer-events-none" />

                        {/* Top border decor */}
                        <div className="border border-white/10 w-full h-full absolute inset-3 rounded-[2px] pointer-events-none" />
                        <div className="border-2 border-white/5 w-full h-full absolute inset-4 rounded-[1px] pointer-events-none" />

                        {/* Book Metadata header */}
                        <span className="text-[10px] uppercase tracking-[0.22em] text-white/80 z-10 font-sans mt-2 sm:mt-3 font-bold">
                          {book.genre}
                        </span>

                        {/* Title & Emblem */}
                        <div className="my-auto z-10">
                          <motion.span
                            className="text-3xl sm:text-4xl mb-3 sm:mb-4 block filter drop-shadow-md select-none"
                            whileHover={{ rotate: [0, -10, 10, 0] }}
                            transition={{ duration: 0.5 }}
                          >
                            {book.emblem}
                          </motion.span>
                          <h3 className={`font-serif text-xl sm:text-2xl lg:text-3xl font-black tracking-tight px-2 leading-tight ${theme.textColor}`}>
                            {book.title}
                          </h3>
                          <div className="w-12 h-px bg-white/40 mx-auto mt-3 sm:mt-4" />
                        </div>

                        {/* Author footer inside cover */}
                        <p className={`text-[11px] sm:text-xs uppercase tracking-[0.15em] font-sans font-bold mb-2 sm:mb-3 ${theme.textColor}/90 z-10`}>
                          by {book.author}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">
                          {book.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{book.author}</p>
                      </div>
                      <span className="text-xs font-bold text-accent uppercase tracking-wider group-hover:translate-x-1 transition-transform shrink-0">
                        View →
                      </span>
                    </div>
                  </motion.div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Publisher Philosophy Quote Banner */}
      <section className="py-12 sm:py-16 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-amber-100 relative overflow-hidden border-y border-amber-500/20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 text-center relative z-10">
          <span className="text-[10px] uppercase tracking-[0.25em] sm:tracking-[0.3em] font-extrabold text-amber-300 bg-amber-400/10 border border-amber-400/20 px-3.5 sm:px-4 py-1 rounded-full inline-block mb-4">
            {homeSections.manifestoLabel}
          </span>
          <blockquote className="font-serif text-xl sm:text-3xl md:text-4xl font-bold leading-relaxed max-w-4xl mx-auto italic text-white">
            {homeSections.manifestoQuote}
          </blockquote>
          <p className="text-[11px] sm:text-xs uppercase tracking-widest text-amber-200/80 mt-4 font-sans font-bold">
            {homeSections.manifestoAuthor}
          </p>
        </div>
      </section>
    </>
  )
}

