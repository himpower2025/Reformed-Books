'use client'

import { motion } from 'framer-motion'
import { Star, Sparkles, Quote } from 'lucide-react'
import { useSiteContent } from '@/hooks/use-site-content'

export function ReaderSpotlight() {
  const { content } = useSiteContent()
  const testimonials = content.testimonials

  return (
    <section className="py-14 sm:py-20 md:py-24 bg-gradient-to-b from-background via-secondary/30 to-background relative overflow-hidden border-t border-border/40">
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 md:px-12 lg:px-16 relative z-10">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <span className="text-[11px] sm:text-xs uppercase tracking-widest font-extrabold text-accent bg-accent/10 px-4 py-1.5 rounded-full inline-flex items-center gap-2 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Voices from Our Community
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight">
            Loved by Scholars & Readers Worldwide
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base mt-3 font-serif">
            Read what our fellowship of readers, pastors, and scholars have to say about our publications.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.id || i}
              whileHover={{ y: -8, scale: 1.01 }}
              transition={{ type: "spring", stiffness: 400, damping: 15 }}
              className="bg-white rounded-2xl p-5 sm:p-8 border border-border/60 shadow-lg hover:shadow-2xl transition-all relative flex flex-col justify-between"
            >
              <Quote className="absolute top-5 right-5 sm:top-6 sm:right-6 w-8 h-8 sm:w-10 sm:h-10 text-primary/10" />
              
              <div>
                <div className="flex items-center gap-1 text-amber-400 mb-4">
                  {[...Array(t.rating)].map((_, r) => (
                    <Star key={r} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <p className="font-serif text-foreground/90 leading-relaxed text-sm mb-6 italic">
                  "{t.quote}"
                </p>
              </div>

              <div className="pt-4 border-t border-border/40 flex items-center gap-3">
                <span className="text-2xl sm:text-3xl p-2 bg-secondary rounded-full shrink-0">{t.avatar}</span>
                <div className="min-w-0">
                  <h4 className="font-serif font-bold text-sm text-foreground truncate">{t.name}</h4>
                  <p className="text-[11px] text-muted-foreground font-sans truncate">{t.role}</p>
                  <span className="text-[10px] font-bold text-accent uppercase tracking-wider block mt-0.5 truncate">
                    📖 Reviewing: {t.book}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  )
}

