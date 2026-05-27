type HumHandle = {
  start: () => void
  stop: () => void
}

export function createAmbientHum(): HumHandle {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let osc1: OscillatorNode | null = null
  let osc2: OscillatorNode | null = null
  let lfo: OscillatorNode | null = null
  let lfoGain: GainNode | null = null

  function ensure() {
    if (ctx) return
    ctx = new (window.AudioContext || window.webkitAudioContext!)()
    master = ctx.createGain()
    master.gain.value = 0.0
    master.connect(ctx.destination)

    osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.value = 48

    osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.value = 96

    const filt = ctx.createBiquadFilter()
    filt.type = 'lowpass'
    filt.frequency.value = 420
    filt.Q.value = 0.8

    lfo = ctx.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = 0.12
    lfoGain = ctx.createGain()
    lfoGain.gain.value = 0.07

    lfo.connect(lfoGain)
    lfoGain.connect(master!.gain)

    osc1.connect(filt)
    osc2.connect(filt)
    filt.connect(master!)

    osc1.start()
    osc2.start()
    lfo.start()
  }

  return {
    start() {
      ensure()
      if (!ctx || !master) return
      ctx.resume().catch(() => {})
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.035, ctx.currentTime, 0.6)
    },
    stop() {
      if (!ctx || !master) return
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.0, ctx.currentTime, 0.25)
    },
  }
}

