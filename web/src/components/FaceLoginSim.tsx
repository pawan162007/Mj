import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Panel } from './Panel'

type Stage = 'locked' | 'scanning' | 'granted'

export function FaceLoginSim() {
  const [stage, setStage] = useState<Stage>('locked')
  const [camErr, setCamErr] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      // stop camera if we ever started it
    }
  }, [])

  async function start() {
    setCamErr(null)
    try {
      await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      setStage('scanning')
      window.setTimeout(() => setStage('granted'), 2400)
    } catch (e: unknown) {
      setCamErr(e instanceof Error ? e.message : 'Camera permission denied')
    }
  }

  return (
    <Panel title="IDENTITY">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-white/50">Face login</div>
          <div className="mt-1 text-sm text-white/85">
            {stage === 'locked'
              ? 'Locked'
              : stage === 'scanning'
                ? 'Scanning…'
                : 'Access granted'}
          </div>
          {camErr && <div className="mt-1 text-xs text-white/55">{camErr}</div>}
        </div>
        <button
          onClick={start}
          className="glass rounded-xl px-3 py-2 text-xs text-white/75 transition hover:text-white hover:shadow-glowBlue"
        >
          {stage === 'granted' ? 'Re-scan' : 'Scan'}
        </button>
      </div>

      <div className="mt-4">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full bg-gradient-to-r from-neon-violet/55 via-neon-blue/65 to-neon-magenta/40"
            initial={false}
            animate={{
              width: stage === 'locked' ? '12%' : stage === 'scanning' ? '76%' : '100%',
              opacity: stage === 'locked' ? 0.35 : 0.9,
            }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          />
        </div>
      </div>
    </Panel>
  )
}

