import { motion } from 'framer-motion'
import { useMemo } from 'react'

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v))
}

function hash01(i: number) {
  // Deterministic pseudo-random 0..1 (pure, stable across renders)
  const x = Math.sin(i * 999.123) * 43758.5453
  return x - Math.floor(x)
}

export function ListeningVisualizer({ level }: { level: number }) {
  const bars = useMemo(() => {
    const l = clamp01(level)
    return new Array(28).fill(0).map((_, i) => {
      const phase = i / 28
      const base = 0.18 + 0.22 * Math.sin(phase * Math.PI * 2)
      const jitter = 0.22 + 0.78 * hash01(i + Math.round(l * 1000))
      return clamp01(base + l * jitter)
    })
  }, [level])

  const ring = 0.28 + clamp01(level) * 0.72

  return (
    <div className="glass neon-border rounded-2xl px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-neon-blue shadow-glowBlue" />
          <div className="text-xs uppercase tracking-[0.22em] text-white/55">Audio</div>
        </div>
        <div className="text-xs font-mono text-white/55">{Math.round(clamp01(level) * 100)}%</div>
      </div>

      <div className="mt-3 flex items-end gap-1.5">
        {bars.map((v, i) => (
          <motion.div
            key={i}
            className="w-[10px] flex-1 rounded-full bg-gradient-to-t from-neon-violet/40 via-neon-blue/55 to-white/70"
            initial={false}
            animate={{ height: `${8 + v * 34}px`, opacity: 0.55 + v * 0.45 }}
            transition={{ type: 'spring', damping: 18, stiffness: 260, mass: 0.55 }}
          />
        ))}
      </div>

      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full bg-gradient-to-r from-neon-blue/60 via-neon-violet/60 to-neon-magenta/40"
          initial={false}
          animate={{ width: `${ring * 100}%` }}
          transition={{ type: 'spring', damping: 18, stiffness: 220 }}
        />
      </div>
    </div>
  )
}

