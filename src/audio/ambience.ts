/** Procedural Web Audio: a wind bed, a market murmur and tiny speech blips. No audio files, no dependencies. */

type Engine = {
  ctx: AudioContext
  master: GainNode
  murmurGain: GainNode
  murmurFilter: BiquadFilterNode
}

let engine: Engine | null = null
let muted = false
/** Master volume 0..1, set from the settings panel. */
let volume = 0.8
let windFilterRef: BiquadFilterNode | null = null
let windGainRef: GainNode | null = null
let stepSide = 1
let musicGain: GainNode | null = null

// C major pentatonic over two octaves: any random walk through it sounds consonant
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0]

/**
 * A sparse generative music box under the ambience (no audio files, so no licence to track).
 * A look-ahead timer schedules a random walk through the scale: a note or two every few seconds.
 */
function startMusic(ctx: AudioContext, master: GainNode): void {
  musicGain = ctx.createGain()
  musicGain.gain.value = 1
  const hall = ctx.createBiquadFilter()
  hall.type = 'lowpass'
  hall.frequency.value = 2600
  musicGain.connect(hall).connect(master)
  let at = ctx.currentTime + 2
  let idx = 4
  const tick = () => {
    if (ctx.state !== 'running') {
      at = Math.max(at, ctx.currentTime + 0.5)
      return
    }
    // after a long stall (throttled timer), resume from now instead of firing the backlog at once
    at = Math.max(at, ctx.currentTime)
    while (at < ctx.currentTime + 1.5) {
      idx = Math.max(0, Math.min(SCALE.length - 1, idx + Math.round((Math.random() - 0.5) * 4)))
      const f = SCALE[idx] as number
      for (const [mult, vol, len] of [[1, 0.028, 2.6], [2, 0.008, 1.4]] as const) {
        const osc = ctx.createOscillator()
        osc.type = 'triangle'
        osc.frequency.value = f * mult
        const g = ctx.createGain()
        g.gain.setValueAtTime(0.0001, at)
        g.gain.exponentialRampToValueAtTime(vol, at + 0.012)
        g.gain.exponentialRampToValueAtTime(0.0001, at + len)
        osc.connect(g).connect(musicGain as GainNode)
        osc.start(at)
        osc.stop(at + len + 0.05)
      }
      at += Math.random() < 0.25 ? 0.45 : 1.6 + Math.random() * 3.2
    }
  }
  window.setInterval(tick, 500)
}

/** Duck the music while someone is talking (and bring it back after). */
export function duckMusic(duck: boolean): void {
  if (engine && musicGain) musicGain.gain.setTargetAtTime(duck ? 0.25 : 1, engine.ctx.currentTime, 0.4)
}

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
  master.gain.value = muted ? 0 : volume
  master.connect(ctx.destination)

  // wind: low-passed noise with a slow swell
  const wind = loopNoise(ctx, 6)
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'lowpass'
  windFilter.frequency.value = 420
  windFilterRef = windFilter
  const windGain = ctx.createGain()
  windGain.gain.value = 0.22
  windGainRef = windGain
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
  startMusic(ctx, master)
}

export function setMuted(m: boolean): void {
  muted = m
  if (engine) engine.master.gain.setTargetAtTime(m ? 0 : volume, engine.ctx.currentTime, 0.05)
}

/** Master volume 0..1 (squared so the slider feels even to the ear). */
export function setVolume(v: number): void {
  volume = 1.25 * v * v // 0.8 on the slider = the original 0.8 gain
  if (engine && !muted) engine.master.gain.setTargetAtTime(volume, engine.ctx.currentTime, 0.05)
}

/** Called each frame: the crowd gets brighter and louder toward the east (Tokyo) and when the camera looks at the market lanes. */
export function updateAmbience(focusX: number, crowd: number, gust = 0): void {
  if (!engine) return
  const t = engine.ctx.currentTime
  // gusts brighten and strengthen the wind bed (the slow LFO still rides on top)
  windFilterRef?.frequency.setTargetAtTime(420 + 480 * gust, t, 0.4)
  windGainRef?.gain.setTargetAtTime(0.22 + 0.16 * gust, t, 0.4)
  const east = Math.max(-1, Math.min(1, focusX / 30))
  engine.murmurFilter.frequency.setTargetAtTime(520 + east * 160, t, 0.3)
  engine.murmurGain.gain.setTargetAtTime(0.03 + 0.06 * crowd, t, 0.4)
}

const stepBuffers: { thump: AudioBuffer[]; crunch: AudioBuffer[] } = { thump: [], crunch: [] }

/** Footstep noise is generated once (3 variants each) and reused with varying pitch, not rebuilt per step. */
function stepBuffer(ctx: AudioContext, kind: 'thump' | 'crunch'): AudioBuffer {
  const list = stepBuffers[kind]
  if (list.length === 0 || list[0]?.sampleRate !== ctx.sampleRate) {
    list.length = 0
    for (let i = 0; i < 3; i++) list.push(noiseBuffer(ctx, kind === 'thump' ? 0.3 : 0.2))
  }
  return list[Math.floor(Math.random() * list.length)] ?? list[0]!
}

/** A soft snow footstep: a low thump plus a few brief high crunch bursts. Alternates pitch left/right. */
export function footstep(): void {
  if (!engine || muted) return
  const { ctx, master } = engine
  const t = ctx.currentTime
  stepSide = -stepSide
  const pitch = 1 + 0.06 * stepSide
  const src = ctx.createBufferSource()
  src.buffer = stepBuffer(ctx, 'thump')
  src.playbackRate.value = pitch
  // thump
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 180 * pitch
  const lowGain = ctx.createGain()
  lowGain.gain.setValueAtTime(0.0001, t)
  lowGain.gain.exponentialRampToValueAtTime(0.25, t + 0.008)
  lowGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
  src.connect(low).connect(lowGain).connect(master)
  // crunch: two or three short bandpassed bursts
  const crunch = ctx.createBufferSource()
  crunch.buffer = stepBuffer(ctx, 'crunch')
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = (2500 + Math.random() * 2500) * pitch
  band.Q.value = 1.5
  const crunchGain = ctx.createGain()
  crunchGain.gain.setValueAtTime(0.0001, t)
  const bursts = 2 + Math.floor(Math.random() * 2)
  for (let i = 0; i < bursts; i++) {
    const s = t + 0.01 + i * (0.02 + Math.random() * 0.02)
    crunchGain.gain.setValueAtTime(0.0001, s)
    crunchGain.gain.exponentialRampToValueAtTime(0.08, s + 0.004)
    crunchGain.gain.exponentialRampToValueAtTime(0.0001, s + 0.02 + Math.random() * 0.02)
  }
  crunch.connect(band).connect(crunchGain).connect(master)
  src.start(t)
  src.stop(t + 0.12)
  crunch.start(t)
  crunch.stop(t + 0.2)
}

/** A short soft blip for each caption letter. `pitch` is in Hz. */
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

/** A decaying bell chord: one sine plus a quiet octave partial per frequency (Hz), lightly staggered. No-op if audio is off. */
export function chime(freqs: number[]): void {
  if (!engine || muted) return
  const { ctx, master } = engine
  const t0 = ctx.currentTime
  freqs.forEach((f, i) => {
    const t = t0 + i * 0.06
    for (const [mult, vol, len] of [[1, 0.07, 2.4], [2.76, 0.02, 1.2]] as const) {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f * mult
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      osc.connect(g).connect(master)
      osc.start(t)
      osc.stop(t + len + 0.05)
    }
  })
}

/** A soft rounded tone that swells and fades, for petting and sipping. `pitch` in Hz. No-op if audio is off. */
export function softTone(pitch: number, seconds = 0.5): void {
  if (!engine || muted) return
  const { ctx, master } = engine
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(pitch, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, t + seconds * 0.6)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.06, t + seconds * 0.3)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + seconds + 0.05)
}
