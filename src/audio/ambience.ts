/** Procedural Web Audio: a wind bed, a market murmur and tiny dialogue blips. No audio files, no dependencies. */

type Engine = {
  ctx: AudioContext
  master: GainNode
  murmurGain: GainNode
  murmurFilter: BiquadFilterNode
}

let engine: Engine | null = null
let muted = false

function noiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buf.getChannelData(0)
  // brown-ish noise: soft and low, like wind
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 3.5
  }
  return buf
}

function loopNoise(ctx: AudioContext, seconds: number): AudioBufferSourceNode {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx, seconds)
  src.loop = true
  return src
}

/** Start audio. Must be called from a user gesture (browsers block autoplay). Safe to call repeatedly. */
export function startAmbience(): void {
  if (engine) {
    if (engine.ctx.state === 'suspended') void engine.ctx.resume()
    return
  }
  const Ctor = window.AudioContext
  if (!Ctor) return
  const ctx = new Ctor()
  const master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.8
  master.connect(ctx.destination)

  // wind: low-passed noise with a slow swell
  const wind = loopNoise(ctx, 6)
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'lowpass'
  windFilter.frequency.value = 420
  const windGain = ctx.createGain()
  windGain.gain.value = 0.22
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.07
  const lfoDepth = ctx.createGain()
  lfoDepth.gain.value = 0.1
  lfo.connect(lfoDepth).connect(windGain.gain)
  wind.connect(windFilter).connect(windGain).connect(master)

  // murmur: band-passed noise standing in for a distant crowd
  const murmur = loopNoise(ctx, 5)
  const murmurFilter = ctx.createBiquadFilter()
  murmurFilter.type = 'bandpass'
  murmurFilter.frequency.value = 500
  murmurFilter.Q.value = 0.9
  const murmurGain = ctx.createGain()
  murmurGain.gain.value = 0.05
  murmur.connect(murmurFilter).connect(murmurGain).connect(master)

  wind.start()
  murmur.start()
  lfo.start()
  engine = { ctx, master, murmurGain, murmurFilter }
}

export function setMuted(m: boolean): void {
  muted = m
  if (engine) engine.master.gain.setTargetAtTime(m ? 0 : 0.8, engine.ctx.currentTime, 0.05)
}

/** Called each frame: the crowd gets brighter and louder toward the east (Tokyo) and when walking in the market lanes. */
export function updateAmbience(playerX: number, crowd: number): void {
  if (!engine) return
  const t = engine.ctx.currentTime
  const east = Math.max(-1, Math.min(1, playerX / 30))
  engine.murmurFilter.frequency.setTargetAtTime(520 + east * 160, t, 0.3)
  engine.murmurGain.gain.setTargetAtTime(0.03 + 0.06 * crowd, t, 0.4)
}

/** A short soft blip for each dialogue letter. `pitch` is in Hz. */
export function blip(pitch: number): void {
  if (!engine || muted) return
  const { ctx, master } = engine
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'triangle'
  osc.frequency.value = pitch * (0.97 + Math.random() * 0.06)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.05, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + 0.06)
}

/** Stable pitch (about 220-380 Hz) from a speaker's name, so each villager has their own voice. */
export function voicePitch(name: string): number {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return 220 + (h % 160)
}
