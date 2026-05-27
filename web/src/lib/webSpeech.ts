export function getSpeechRecognitionCtor(): (new () => SpeechRecognition) | null {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function isWebSpeechSupported() {
  return {
    recognition: !!getSpeechRecognitionCtor(),
    synthesis: typeof window !== 'undefined' && 'speechSynthesis' in window,
  }
}

export async function requestMicPermission(): Promise<'granted' | 'denied' | 'prompt' | 'unsupported'> {
  if (!navigator.mediaDevices?.getUserMedia) return 'unsupported'

  try {
    await navigator.mediaDevices.getUserMedia({ audio: true })
    return 'granted'
  } catch {
    return 'denied'
  }
}

export function pickSweetFemaleVoice(): SpeechSynthesisVoice | null {
  const synth = window.speechSynthesis
  const voices = synth.getVoices()
  if (!voices || voices.length === 0) return null

  const byScore = (v: SpeechSynthesisVoice) => {
    const n = (v.name + ' ' + v.lang).toLowerCase()
    let s = 0
    if (n.includes('zira')) s += 6 // Windows
    if (n.includes('samantha')) s += 4 // macOS
    if (n.includes('female')) s += 3
    if (n.includes('en-us') || n.includes('en_us') || v.lang.toLowerCase().startsWith('en')) s += 2
    if (n.includes('neural') || n.includes('premium')) s += 2
    return s
  }

  return voices
    .slice()
    .sort((a, b) => byScore(b) - byScore(a))[0]
}

