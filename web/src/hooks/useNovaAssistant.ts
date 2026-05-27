import { useCallback, useMemo, useRef, useState } from 'react'
import { createAmbientHum } from '../lib/ambientHum'
import { parseCommand, type ParsedCommand } from '../lib/commandParser'
import { getSpeechRecognitionCtor, pickSweetFemaleVoice, requestMicPermission } from '../lib/webSpeech'

type CmdEvent =
  | { kind: 'open_url'; url: string; label: string }
  | { kind: 'system_sim'; label: string; payload?: Record<string, unknown> }

type HistoryItem = {
  id: string
  time: string
  kind: string
  text: string
}

type AssistantState = {
  phase: 'idle' | 'listening' | 'processing' | 'speaking'
  armed: boolean
  listening: boolean
  speaking: boolean
  aiOnline: boolean
  micPermission: 'granted' | 'denied' | 'prompt' | 'unsupported' | null
  micError: string | null
  recognitionError: string | null
  voiceName: string | null
  partial: string
  lastUserText: string
  lastAssistantText: string
  activeCommand: string
  voiceActivity: number
}

function nowStamp() {
  const d = new Date()
  return d.toLocaleTimeString(undefined, { hour12: false })
}

function uid() {
  return Math.random().toString(16).slice(2) + '-' + Date.now().toString(16)
}

async function callAi(prompt: string): Promise<{ text: string; online: boolean }> {
  try {
    const r = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt }),
    })

    const j = (await r.json().catch(() => ({}))) as { text?: string; error?: string }

    if (!r.ok) {
      const msg = j.error || `AI backend error (HTTP ${r.status})`
      return { text: `AI unavailable: ${msg}`, online: false }
    }

    if (!j.text) return { text: 'AI unavailable: empty response', online: false }
    return { text: j.text, online: true }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Network error'
    return {
      text:
        `AI unavailable: backend not reachable. Start the Node server on port 3001. ` +
        `(${msg})`,
      online: false,
    }
  }
}

function cleanWake(text: string, wakeWord: string) {
  const t = text.trim()
  const w = wakeWord.toLowerCase()
  const low = t.toLowerCase()
  if (low.startsWith(w)) return t.slice(w.length).trim()
  // also handle "hey nova," etc
  const withPunct = w.replace(/\s+/g, '\\s+')
  const re = new RegExp(`^${withPunct}[,\\s:;-]*`, 'i')
  return t.replace(re, '').trim()
}

function computeRms(analyser: AnalyserNode, data: Uint8Array<ArrayBuffer>) {
  analyser.getByteTimeDomainData(data)
  let sum = 0
  for (let i = 0; i < data.length; i++) {
    const v = (data[i] - 128) / 128
    sum += v * v
  }
  const rms = Math.sqrt(sum / data.length)
  return Math.max(0, Math.min(1, rms * 3.2))
}

export function useNovaAssistant({
  wakeWord,
  voicePreference,
  onCommand,
}: {
  wakeWord: string
  voicePreference?: { genderHint?: 'female' | 'male' }
  onCommand?: (cmd: CmdEvent) => void
}) {
  const ambient = useMemo(() => createAmbientHum(), [])

  const [state, setState] = useState<AssistantState>({
    phase: 'idle',
    armed: false,
    listening: false,
    speaking: false,
    aiOnline: true,
    micPermission: null,
    micError: null,
    recognitionError: null,
    voiceName: null,
    partial: '',
    lastUserText: '',
    lastAssistantText: '',
    activeCommand: '',
    voiceActivity: 0,
  })

  const [history, setHistory] = useState<HistoryItem[]>([])

  const recRef = useRef<SpeechRecognition | null>(null)
  const speakingRef = useRef(false)
  const recognitionStartingRef = useRef(false)

  const audioRef = useRef<{
    ctx: AudioContext
    analyser: AnalyserNode
    data: Uint8Array
    src: MediaStreamAudioSourceNode
    stream: MediaStream
    raf: number
  } | null>(null)

  const pushHistory = useCallback((kind: string, text: string) => {
    setHistory((prev) => [
      ...prev,
      {
        id: uid(),
        time: nowStamp(),
        kind,
        text,
      },
    ])
  }, [])

  const stopAudioMeter = useCallback(() => {
    const a = audioRef.current
    if (!a) return
    cancelAnimationFrame(a.raf)
    a.stream.getTracks().forEach((t) => t.stop())
    a.ctx.close().catch(() => {})
    audioRef.current = null
    setState((s) => ({ ...s, voiceActivity: 0 }))
  }, [])

  const startAudioMeter = useCallback(async () => {
    if (audioRef.current) return
    if (!navigator.mediaDevices?.getUserMedia) return

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const ctx = new (window.AudioContext || window.webkitAudioContext!)()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.8
    const src = ctx.createMediaStreamSource(stream)
    src.connect(analyser)
    const data = new Uint8Array(analyser.fftSize) as Uint8Array<ArrayBuffer>

    const loop = () => {
      const lvl = computeRms(analyser, data)
      setState((s) => ({ ...s, voiceActivity: lvl }))
      audioRef.current!.raf = requestAnimationFrame(loop)
    }

    audioRef.current = { ctx, analyser, data, src, stream, raf: requestAnimationFrame(loop) }
  }, [])

  const stopRecognition = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    try {
      rec.onresult = null
      rec.onerror = null
      rec.onend = null
      rec.stop()
    } catch {
      // ignore
    }
    recRef.current = null
    recognitionStartingRef.current = false
    stopAudioMeter()
    setState((s) => ({ ...s, listening: false, partial: '', phase: s.speaking ? 'speaking' : 'idle' }))
  }, [stopAudioMeter])

  const requestMicAccess = useCallback(async () => {
    const perm = await requestMicPermission()
    setState((s) => ({
      ...s,
      micPermission: perm,
      micError:
        perm === 'denied'
          ? 'Microphone access denied. Please allow microphone permission in your browser site settings.'
          : perm === 'unsupported'
            ? 'Microphone is not supported in this browser.'
            : perm === 'prompt'
              ? 'Microphone access required.'
              : null,
      recognitionError: null,
    }))
    return perm
  }, [])

  const speak = useCallback(async (text: string) => {
    // Always show text even if voice is blocked/unavailable
    setState((s) => ({ ...s, lastAssistantText: text }))

    if (!('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
    } catch {
      // ignore
    }
    setState((s) => ({ ...s, speaking: true, phase: 'speaking' }))
    speakingRef.current = true

    // Voice selection is async-ish in some browsers: populate voices once.
    await new Promise<void>((resolve) => {
      const done = () => resolve()
      const synth = window.speechSynthesis
      if (synth.getVoices().length > 0) return done()
      synth.onvoiceschanged = () => done()
      window.setTimeout(done, 250)
    })

    const utter = new SpeechSynthesisUtterance(text)
    const voice = voicePreference?.genderHint === 'female' ? pickSweetFemaleVoice() : null
    if (voice) {
      utter.voice = voice
      setState((s) => ({ ...s, voiceName: voice.name }))
    }
    utter.rate = 1.02
    utter.pitch = 1.08
    utter.volume = 1.0

    utter.onend = () => {
      speakingRef.current = false
      setState((s) => ({ ...s, speaking: false, phase: 'idle' }))
    }
    utter.onerror = () => {
      speakingRef.current = false
      setState((s) => ({ ...s, speaking: false, phase: 'idle' }))
    }

    // prevent self-hearing while speaking
    stopRecognition()
    try {
      window.speechSynthesis.speak(utter)
    } catch {
      // Some browsers block speech until user gesture; fall back to text-only.
      speakingRef.current = false
      setState((s) => ({ ...s, speaking: false, phase: 'idle' }))
    }
  }, [stopRecognition, voicePreference?.genderHint])

  const handleParsed = useCallback(
    async (cmd: ParsedCommand, rawText: string) => {
      if (cmd.kind === 'open_url') {
        setState((s) => ({ ...s, activeCommand: cmd.label }))
        pushHistory('open', rawText)
        onCommand?.({ kind: 'open_url', url: cmd.url, label: cmd.label })
        await speak(`Of course. Opening ${cmd.label.replace(/^Open\s+/i, '')}.`)
        setState((s) => ({ ...s, lastAssistantText: `Opening: ${cmd.url}` }))
        return
      }

      if (cmd.kind === 'system_sim') {
        setState((s) => ({ ...s, activeCommand: cmd.label }))
        pushHistory('system', rawText)
        await speak(
          "Done. I’ve simulated the operation in the interface. If you want real system commands, we can connect a desktop agent later."
        )
        setState((s) => ({ ...s, lastAssistantText: cmd.label }))
        return
      }

      // chat
      setState((s) => ({ ...s, activeCommand: 'Thinking' }))
      pushHistory('chat', rawText)
      const ai = await callAi(cmd.prompt)
      setState((s) => ({ ...s, aiOnline: ai.online, lastAssistantText: ai.text }))
      await speak(ai.text)
    },
    [onCommand, pushHistory, speak]
  )

  const handleFinalText = useCallback(
    async (finalText: string) => {
      const cleaned = cleanWake(finalText, wakeWord)
      const prompt = cleaned || finalText

      console.log('[nova] final:', prompt)
      setState((s) => ({
        ...s,
        partial: '',
        lastUserText: prompt,
        phase: 'processing',
        activeCommand: 'Processing',
      }))

      const parsed = parseCommand(prompt)
      await handleParsed(parsed, prompt)
      setState((s) => ({ ...s, activeCommand: '' }))
    },
    [handleParsed, wakeWord]
  )

  const startListening = useCallback(async () => {
    if (speakingRef.current) return
    if (recognitionStartingRef.current) return

    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setState((s) => ({
        ...s,
        recognitionError: 'SpeechRecognition not supported in this browser (try Chrome/Edge).',
      }))
      return
    }

    // Request mic only when user clicks.
    const perm = state.micPermission === 'granted' ? 'granted' : await requestMicAccess()
    if (perm !== 'granted') return

    recognitionStartingRef.current = true
    setState((s) => ({
      ...s,
      listening: true,
      phase: 'listening',
      micError: null,
      recognitionError: null,
      partial: '',
      activeCommand: 'Listening',
    }))

    startAudioMeter().catch(() => {})

    const rec = new Ctor()
    recRef.current = rec
    rec.continuous = false
    rec.interimResults = false
    rec.lang = 'en-US'

    rec.onresult = (ev: SpeechRecognitionEvent) => {
      const result = ev.results[0]
      const transcript = result?.[0]?.transcript?.trim() || ''
      console.log('[nova] transcript:', transcript)

      if (!transcript) {
        stopRecognition()
        setState((s) => ({ ...s, recognitionError: 'No speech detected.', phase: 'idle', activeCommand: '' }))
        return
      }

      setState((s) => ({ ...s, partial: transcript }))
      stopRecognition()
      handleFinalText(transcript).catch(() => {})
    }

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      const code = e?.error || 'unknown'
      console.warn('[nova] recognition error:', code)
      stopRecognition()
      const msg =
        code === 'not-allowed' || code === 'service-not-allowed'
          ? 'Mic access denied'
          : code === 'no-speech'
            ? 'No speech detected'
            : code === 'audio-capture'
              ? 'No microphone found'
              : code === 'network'
                ? 'Speech service network error'
                : `Speech recognition error: ${code}`
      setState((s) => ({ ...s, recognitionError: msg, activeCommand: '', phase: 'idle' }))
    }

    rec.onend = () => {
      recognitionStartingRef.current = false
      setState((s) => ({ ...s, listening: false, activeCommand: '', phase: s.speaking ? 'speaking' : 'idle' }))
      stopAudioMeter()
    }

    try {
      rec.start()
    } catch (e) {
      recognitionStartingRef.current = false
      stopAudioMeter()
      setState((s) => ({
        ...s,
        listening: false,
        phase: 'idle',
        recognitionError: e instanceof Error ? e.message : 'Failed to start recognition',
      }))
    }
  }, [handleFinalText, requestMicAccess, startAudioMeter, state.micPermission, stopAudioMeter, stopRecognition])

  const stopListening = useCallback(() => {
    stopRecognition()
    setState((s) => ({ ...s, activeCommand: '' }))
  }, [stopRecognition])

  const toggleManualListening = useCallback(() => {
    if (state.phase === 'listening') stopListening()
    else startListening().catch(() => {})
  }, [startListening, state.phase, stopListening])

  return {
    state,
    history,
    toggleManualListening,
    ambient,
    sendText: (text: string) => {
      stopListening()
      handleFinalText(text).catch(() => {})
    },
    requestMicAccess,
    startListening,
    stopListening,
    setArmed: (armed: boolean) => setState((s) => ({ ...s, armed })),
  }
}

