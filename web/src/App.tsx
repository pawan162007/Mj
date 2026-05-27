import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { HoloFace } from './components/HoloFace'
import { ListeningVisualizer } from './components/ListeningVisualizer'
import { Panel } from './components/Panel'
import { useClock } from './hooks/useClock'
import { useNovaAssistant } from './hooks/useNovaAssistant'
import { WeatherWidget } from './components/WeatherWidget'
import { FaceLoginSim } from './components/FaceLoginSim'

export default function App() {
  const clock = useClock()
  const [ambientOn, setAmbientOn] = useState(false)
  const [draft, setDraft] = useState('')

  const assistant = useNovaAssistant({
    wakeWord: 'hey nova',
    voicePreference: { genderHint: 'female' },
    onCommand: (cmd) => {
      // minimal “system-like” commands (web simulation)
      if (cmd.kind === 'open_url') window.open(cmd.url, '_blank', 'noopener,noreferrer')
    },
  })

  const greeting = useMemo(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning.'
    if (h < 18) return 'Good afternoon.'
    return 'Good evening.'
  }, [])

  useEffect(() => {
    if (!ambientOn) {
      assistant.ambient.stop()
      return
    }
    assistant.ambient.start()
    return () => assistant.ambient.stop()
  }, [ambientOn, assistant.ambient])

  return (
    <div className="relative h-full w-full">
      {/* Subtle grid / cinematic overlays */}
      <div className="pointer-events-none absolute inset-0 grid-scan" />
      <div className="pointer-events-none absolute inset-0 holo-noise" />

      {/* Top chrome */}
      <div className="absolute left-0 right-0 top-0 z-10 px-5 pt-5">
        <div className="glass neon-border mx-auto flex max-w-[1600px] items-center justify-between rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-neon-blue shadow-glowBlue" />
            <div className="text-xs uppercase tracking-[0.22em] text-white/70">
              NOVA INTERFACE • CINEMATIC BUILD
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              className="glass rounded-xl px-3 py-2 text-xs text-white/75 transition hover:text-white hover:shadow-glowViolet"
              onClick={() => setAmbientOn((v) => !v)}
            >
              Ambient: {ambientOn ? 'ON' : 'OFF'}
            </button>
            <button
              className="glass rounded-xl px-3 py-2 text-xs text-white/75 transition hover:text-white hover:shadow-glowBlue"
              onClick={() => assistant.toggleManualListening()}
            >
              {assistant.state.phase === 'listening' ? 'Stop' : 'Talk'}
            </button>
          </div>
        </div>
      </div>

      {/* Main layout */}
      <div className="mx-auto grid h-full max-w-[1600px] grid-cols-12 gap-5 px-5 pt-24 pb-5">
        {/* Left panel */}
        <div className="col-span-12 lg:col-span-3">
          <Panel title="SYSTEM">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.22em] text-white/50">Local time</div>
                <div className="mt-1 font-mono text-3xl tracking-tight text-white">{clock.hhmmss}</div>
                <div className="mt-1 text-xs text-white/55">{clock.dateLong}</div>
              </div>
              <div className="text-right">
                <div className="text-xs uppercase tracking-[0.22em] text-white/50">Status</div>
                <div className="mt-1 text-sm text-white/85">
                  {assistant.state.phase === 'speaking'
                    ? 'Speaking'
                    : assistant.state.phase === 'processing'
                      ? 'Processing'
                      : assistant.state.phase === 'listening'
                        ? 'Listening'
                        : assistant.state.armed
                          ? 'Standby (Wake word)'
                          : 'Idle'}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Mic</div>
                <div className="mt-1 text-sm text-white/85">
                  {assistant.state.micPermission ?? 'unknown'}
                </div>
                {assistant.state.micError && (
                  <div className="mt-1 text-xs text-white/55">{assistant.state.micError}</div>
                )}
                {(assistant.state.micPermission === null ||
                  assistant.state.micPermission === 'denied' ||
                  assistant.state.micPermission === 'prompt') && (
                  <button
                    className="mt-2 w-full glass rounded-lg px-3 py-2 text-xs text-white/75 transition hover:text-white hover:shadow-glowBlue"
                    onClick={() => assistant.requestMicAccess()}
                  >
                    Request microphone access
                  </button>
                )}
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Wake word</div>
                <div className="mt-1 font-mono text-sm text-white/85">“Hey Nova”</div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">AI</div>
                <div className="mt-1 text-sm text-white/85">
                  {assistant.state.aiOnline ? 'Online' : 'Local (demo)'}
                </div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Voice</div>
                <div className="mt-1 text-sm text-white/85">
                  {assistant.state.voiceName || 'Auto'}
                </div>
              </div>
            </div>
            {assistant.state.recognitionError && (
              <div className="mt-3 glass rounded-xl p-3 text-sm text-white/70">
                {assistant.state.recognitionError}
              </div>
            )}
          </Panel>

          <div className="mt-5">
            <WeatherWidget />
          </div>

          <div className="mt-5">
            <FaceLoginSim />
          </div>
        </div>

        {/* Center stage */}
        <div className="col-span-12 lg:col-span-6">
          <div className="glass neon-border relative h-[72vh] min-h-[520px] overflow-hidden rounded-[28px]">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-neon-violet/15 blur-3xl" />
              <div className="absolute -right-52 top-14 h-[520px] w-[520px] rounded-full bg-neon-blue/14 blur-3xl" />
              <div className="absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
              <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
            </div>

            <div className="absolute inset-0">
              <HoloFace
                listening={assistant.state.listening}
                speaking={assistant.state.speaking}
                intensity={assistant.state.voiceActivity}
              />
            </div>

            <AnimatePresence>
              {(assistant.state.listening || assistant.state.speaking) && (
                <motion.div
                  className="absolute bottom-6 left-1/2 w-[min(640px,92%)] -translate-x-1/2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                >
                  <ListeningVisualizer level={assistant.state.voiceActivity} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute left-6 top-6 max-w-[70%]">
              <div className="text-xs uppercase tracking-[0.22em] text-white/55">
                {assistant.state.armed ? 'Wake-word armed' : 'Wake-word off'}
              </div>
              <div className="mt-1 text-lg font-medium text-white/90">{greeting}</div>
              <div className="mt-1 text-sm text-white/65">
                Say <span className="font-mono text-white/85">“Hey Nova”</span> to begin.
              </div>
            </div>

            <div className="absolute right-6 top-6 text-right">
              <div className="text-xs uppercase tracking-[0.22em] text-white/55">Active command</div>
              <div className="mt-1 font-mono text-sm text-white/85">
                {assistant.state.activeCommand || '—'}
              </div>
            </div>

            <div className="absolute bottom-6 left-6 right-6">
              <div className="glass rounded-2xl px-4 py-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Transcript</div>
                <div className="mt-1 min-h-[24px] text-sm text-white/80">
                  {assistant.state.partial || assistant.state.lastUserText || '…'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right panel */}
        <div className="col-span-12 lg:col-span-3">
          <Panel title="DIALOG">
            <div className="space-y-3">
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Nova</div>
                <div className="mt-1 text-sm text-white/85">
                  {assistant.state.lastAssistantText || 'Ask me to open YouTube, search Google, or chat.'}
                </div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Hints</div>
                <div className="mt-1 text-sm text-white/75">
                  Try: “Hey Nova open YouTube”, “What’s the weather?”, “Plan my day”.
                </div>
              </div>
              <div className="glass rounded-xl p-3">
                <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Manual input</div>
                <div className="mt-2 flex gap-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const t = draft.trim()
                        if (!t) return
                        assistant.sendText(t)
                        setDraft('')
                      }
                    }}
                    placeholder="Type a command if voice fails…"
                    className="glass w-full rounded-xl px-3 py-2 text-sm text-white/85 placeholder:text-white/35 outline-none focus:shadow-glowBlue"
                  />
                  <button
                    className="glass shrink-0 rounded-xl px-3 py-2 text-sm text-white/75 transition hover:text-white hover:shadow-glowBlue"
                    onClick={() => {
                      const t = draft.trim()
                      if (!t) return
                      assistant.sendText(t)
                      setDraft('')
                    }}
                  >
                    Send
                  </button>
                </div>
              </div>
            </div>
          </Panel>

          <div className="mt-5">
            <Panel title="COMMAND HISTORY">
              <div className="max-h-[38vh] space-y-2 overflow-auto pr-1">
                {assistant.history.length === 0 ? (
                  <div className="text-sm text-white/55">No commands yet.</div>
                ) : (
                  assistant.history.slice().reverse().map((h) => (
                    <div key={h.id} className="glass rounded-xl p-3">
                      <div className="flex items-center justify-between">
                        <div className="font-mono text-xs text-white/70">{h.time}</div>
                        <div className="text-xs text-white/50">{h.kind}</div>
                      </div>
                      <div className="mt-1 text-sm text-white/85">{h.text}</div>
                    </div>
                  ))
                )}
              </div>
            </Panel>
          </div>
        </div>
      </div>
    </div>
  )
}
