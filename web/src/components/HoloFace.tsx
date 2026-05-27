import { motion } from 'framer-motion'
import { useMemo } from 'react'

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v))
}

export function HoloFace({
  listening,
  speaking,
  intensity,
}: {
  listening: boolean
  speaking: boolean
  intensity: number
}) {
  const glow = useMemo(() => {
    const base = speaking ? 0.65 : listening ? 0.5 : 0.32
    return base + clamp01(intensity) * 0.55
  }, [intensity, listening, speaking])

  const mouth = useMemo(() => {
    const t = clamp01(intensity)
    return speaking ? 0.2 + t * 0.9 : listening ? 0.18 + t * 0.35 : 0.16
  }, [intensity, listening, speaking])

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Outer glow rings */}
      <motion.div
        className="absolute h-[520px] w-[520px] rounded-full"
        animate={{
          boxShadow: [
            '0 0 0 rgba(92,225,255,0)',
            `0 0 28px rgba(92,225,255,${glow * 0.45}), 0 0 84px rgba(176,124,255,${glow * 0.22})`,
            '0 0 0 rgba(92,225,255,0)',
          ],
        }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Holographic face “plate” */}
      <motion.div
        className="relative h-[420px] w-[320px] rounded-[42px] border border-white/12 bg-gradient-to-b from-white/10 to-white/5 shadow-glowBlue"
        style={{
          transformStyle: 'preserve-3d',
        }}
        animate={{
          rotateX: listening ? 6 : 4,
          rotateY: speaking ? -6 : -4,
        }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        {/* Scanline */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[42px]">
          <div className="absolute inset-0 opacity-70">
            <div className="absolute inset-0 bg-gradient-to-b from-white/0 via-white/10 to-white/0 opacity-40" />
            <div className="absolute inset-0 animate-scan bg-gradient-to-b from-transparent via-neon-blue/20 to-transparent" />
          </div>
        </div>

        {/* Face drawing */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 320 420"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="a" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(160 130) rotate(90) scale(250 200)">
              <stop stopColor="rgba(176,124,255,0.35)" />
              <stop offset="1" stopColor="rgba(92,225,255,0.00)" />
            </radialGradient>
            <linearGradient id="b" x1="20" y1="20" x2="300" y2="390" gradientUnits="userSpaceOnUse">
              <stop stopColor="rgba(92,225,255,0.55)" />
              <stop offset="0.5" stopColor="rgba(176,124,255,0.40)" />
              <stop offset="1" stopColor="rgba(255,79,216,0.25)" />
            </linearGradient>
            <filter id="softGlow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.9 0"
              />
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="10" y="10" width="300" height="400" rx="38" fill="url(#a)" />
          <rect x="10" y="10" width="300" height="400" rx="38" stroke="rgba(255,255,255,0.18)" />

          {/* Eyes */}
          <g filter="url(#softGlow)" opacity={0.95}>
            <path
              d="M78 165c30-22 54-22 82 0"
              stroke="url(#b)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M160 165c30-22 54-22 82 0"
              stroke="url(#b)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="118" cy="170" r="3.2" fill="rgba(92,225,255,0.9)" />
            <circle cx="200" cy="170" r="3.2" fill="rgba(176,124,255,0.9)" />
          </g>

          {/* Nose */}
          <path
            d="M160 190c-10 22-10 40 0 56"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Mouth reacts while speaking */}
          <g filter="url(#softGlow)">
            <path
              d={`M122 275c18 ${18 * mouth} 58 ${18 * mouth} 76 0`}
              stroke="rgba(92,225,255,0.85)"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d={`M124 279c18 ${12 * mouth} 54 ${12 * mouth} 72 0`}
              stroke="rgba(176,124,255,0.55)"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity={0.8}
            />
          </g>

          {/* Subtle cheek marks */}
          <path
            d="M74 230c18 8 30 8 48 0"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M198 230c18 8 30 8 48 0"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Holo shimmer */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-[42px]"
          style={{
            background:
              'radial-gradient(80% 60% at 50% 30%, rgba(92,225,255,0.14), transparent 60%), radial-gradient(90% 65% at 55% 55%, rgba(176,124,255,0.12), transparent 62%)',
            opacity: 0.9,
          }}
          animate={{ opacity: [0.62, 0.95, 0.62] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>

      {/* Name plate */}
      <div className="absolute bottom-10 left-1/2 w-[min(520px,90%)] -translate-x-1/2">
        <div className="glass rounded-2xl px-4 py-3 text-center">
          <div className="text-[11px] uppercase tracking-[0.34em] text-white/55">
            NOVA • PERSONAL ASSISTANT
          </div>
          <div className="mt-1 text-sm text-white/75">
            {speaking ? 'Speaking…' : listening ? 'Listening…' : 'Standing by.'}
          </div>
        </div>
      </div>
    </div>
  )
}

