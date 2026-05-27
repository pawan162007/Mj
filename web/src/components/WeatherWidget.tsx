import { useEffect, useMemo, useState } from 'react'
import { Panel } from './Panel'

type WeatherState = {
  tempC: number
  windKph: number
  code: number
  city: string
}

function codeToLabel(code: number) {
  // Open-Meteo weather codes (high-level)
  if ([0].includes(code)) return 'Clear'
  if ([1, 2, 3].includes(code)) return 'Clouds'
  if ([45, 48].includes(code)) return 'Fog'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67].includes(code)) return 'Rain'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
  if ([80, 81, 82].includes(code)) return 'Showers'
  if ([95, 96, 99].includes(code)) return 'Storm'
  return 'Unknown'
}

export function WeatherWidget() {
  const [state, setState] = useState<WeatherState | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function run() {
      setErr(null)
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          if (!navigator.geolocation) reject(new Error('Geolocation not available'))
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            maximumAge: 10 * 60_000,
            timeout: 8_000,
          })
        })

        const { latitude, longitude } = pos.coords

        const w = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m`
        ).then((r) => r.json())

        if (cancelled) return

        setState({
          tempC: w.current.temperature_2m,
          windKph: w.current.wind_speed_10m,
          code: w.current.weather_code,
          city: 'Local',
        })
      } catch (e: unknown) {
        if (cancelled) return
        setErr(e instanceof Error ? e.message : 'Failed to load weather')
      }
    }

    run()
    const t = setInterval(run, 10 * 60_000)
    return () => {
      cancelled = true
      clearInterval(t)
    }
  }, [])

  const label = useMemo(() => (state ? codeToLabel(state.code) : null), [state])

  return (
    <Panel title="WEATHER">
      {err ? (
        <div className="text-sm text-white/60">{err}</div>
      ) : !state ? (
        <div className="text-sm text-white/60">Calibrating…</div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-white/50">{state.city}</div>
            <div className="mt-1 text-2xl font-mono text-white">
              {Math.round(state.tempC)}°C
            </div>
            <div className="mt-1 text-sm text-white/70">{label}</div>
          </div>
          <div className="glass rounded-xl p-3 text-right">
            <div className="text-[11px] uppercase tracking-[0.22em] text-white/50">Wind</div>
            <div className="mt-1 font-mono text-sm text-white/85">
              {Math.round(state.windKph)} km/h
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

