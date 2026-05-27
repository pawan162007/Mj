import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section
      className="glass neon-border rounded-2xl p-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs uppercase tracking-[0.26em] text-white/60">{title}</div>
        <div className="h-px flex-1 bg-gradient-to-r from-white/0 via-white/10 to-white/0" />
      </div>
      {children}
    </motion.section>
  )
}

