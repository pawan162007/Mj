export type ParsedCommand =
  | { kind: 'open_url'; url: string; label: string }
  | { kind: 'system_sim'; label: string; payload?: Record<string, unknown> }
  | { kind: 'chat'; prompt: string }

function q(s: string) {
  return encodeURIComponent(s)
}

export function parseCommand(textRaw: string): ParsedCommand {
  const text = textRaw.trim()
  const t = text.toLowerCase()

  const openTargets: Array<[string, string]> = [
    ['youtube', 'https://www.youtube.com'],
    ['google', 'https://www.google.com'],
    ['gmail', 'https://mail.google.com'],
    ['github', 'https://github.com'],
    ['reddit', 'https://www.reddit.com'],
    ['twitter', 'https://x.com'],
  ]

  // "open youtube", "go to google"
  if (t.startsWith('open ') || t.startsWith('go to ') || t.startsWith('launch ')) {
    for (const [k, url] of openTargets) {
      if (t.includes(k)) {
        return { kind: 'open_url', url, label: `Open ${k}` }
      }
    }

    const m = text.match(/(open|go to|launch)\s+(https?:\/\/\S+)/i)
    if (m?.[2]) return { kind: 'open_url', url: m[2], label: `Open ${m[2]}` }
  }

  // "search google for X"
  const sg = text.match(/search\s+google\s+for\s+(.+)/i)
  if (sg?.[1]) {
    const query = sg[1].trim()
    return {
      kind: 'open_url',
      url: `https://www.google.com/search?q=${q(query)}`,
      label: `Search Google: ${query}`,
    }
  }

  // "play X on youtube"
  const py = text.match(/play\s+(.+)\s+on\s+youtube/i)
  if (py?.[1]) {
    const query = py[1].trim()
    return {
      kind: 'open_url',
      url: `https://www.youtube.com/results?search_query=${q(query)}`,
      label: `YouTube: ${query}`,
    }
  }

  // Simple system-like simulations
  if (t.includes('system status') || t.includes('diagnostic') || t.includes('health check')) {
    return { kind: 'system_sim', label: 'Run system diagnostic (simulated)' }
  }
  if (t.includes('clear history')) {
    return { kind: 'system_sim', label: 'Clear command history (simulated)' }
  }

  return { kind: 'chat', prompt: text }
}

