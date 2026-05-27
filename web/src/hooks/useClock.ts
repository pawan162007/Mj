import { useEffect, useMemo, useState } from 'react'

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

export function useClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 250)
    return () => clearInterval(t)
  }, [])

  return useMemo(() => {
    const hh = pad2(now.getHours())
    const mm = pad2(now.getMinutes())
    const ss = pad2(now.getSeconds())
    const hhmmss = `${hh}:${mm}:${ss}`
    const dateLong = now.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    return { now, hhmmss, dateLong }
  }, [now])
}

