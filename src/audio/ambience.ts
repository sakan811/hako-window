/** Procedural Web Audio: wind, market murmur, area soundscapes, a music box that plays carols and busker motifs, and tiny speech blips. No audio files, no dependencies. */
import { AULD_LANG_SYNE, BLUE_DANUBE, CAROLS, midiHz, type Carol } from './carols'

export type InteriorAudioKind = 'hearth' | 'tavern' | 'shop' | 'hall'
export type BuskerAudioKind = 'carol' | 'organ' | 'busker'
export type OutdoorAreaMix = {
  rink: number
  pond: number
  shrine: number
  sizzle: number
}

type Engine = {
  ctx: AudioContext
  master: GainNode
  ambienceGain: GainNode
  musicGain: GainNode
  musicDuckGain: GainNode
  murmurGain: GainNode
  murmurFilter: BiquadFilterNode
  hearthGain: GainNode
  tavernGain: GainNode
  hallGain: GainNode
  hallFilter: BiquadFilterNode
  rinkGain: GainNode
  pondGain: GainNode
  sizzleGain: GainNode
  crackleBuffer: AudioBuffer
  whiteBuffer: AudioBuffer
}

let engine: Engine | null = null
let muted = false
/** Master volume 0..1 (curved), set from the settings panel. */
let volume = 0.8
/** Ambience sub-bus gain 0..1 (curved). */
let ambienceVolume = 1
/** Music sub-bus gain 0..1 (curved). */
let musicVolume = 1
let musicDucked = false
let windFilterRef: BiquadFilterNode | null = null
let windGainRef: GainNode | null = null
/** The slow swell on top of the wind's gain, and how deep it is outdoors. */
let windSwellRef: GainNode | null = null
const WIND_SWELL = 0.1
let stepSide = 1
let interiorKind: InteriorAudioKind | null = null
let interiorWeight = 0
let lastAppliedKind: InteriorAudioKind | null = null
let lastAppliedWeight = -1

const areaMix: OutdoorAreaMix = { rink: 0, pond: 0, shrine: 0, sizzle: 0 }
let lastAppliedRink = -1
let lastAppliedPond = -1
let lastAppliedSizzle = -1
let lastAppliedOutdoorMuffle = -1

let buskerKind: BuskerAudioKind | null = null
let buskerWeight = 0

// C major pentatonic over two octaves: any random walk through it sounds consonant
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0]

// Short cozy motifs (indices into SCALE) woven into the music box near live street performances
const BUSKER_MOTIFS: Record<BuskerAudioKind, readonly (readonly number[])[]> = {
  carol: [
    [5, 7, 8, 7, 5],
    [7, 6, 5, 3, 5],
    [5, 6, 7, 8, 7],
  ],
  organ: [
    [2, 5, 7, 8, 7, 5],
    [3, 5, 6, 7, 5, 3],
    [5, 8, 7, 6, 5, 3],
  ],
  busker: [
    [0, 2, 3, 5, 7],
    [7, 5, 4, 3, 2],
    [3, 4, 5, 7, 5],
  ],
}

function scheduleBoxNote(
  ctx: AudioContext,
  dest: AudioNode,
  at: number,
  freq: number,
  vol: number,
  len: number,
  shimmer = 0.008,
): void {
  for (const [mult, v, dur] of [[1, vol, len], [2, shimmer, len * 0.55]] as const) {
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = freq * mult
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(v, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    osc.connect(g).connect(dest)
    osc.start(at)
    osc.stop(at + dur + 0.05)
  }
}

/**
 * A sparse generative music box under the ambience (no audio files, so no licence to track).
 * A look-ahead timer schedules a random walk through the scale, and gently weaves in short
 * pentatonic/waltz motifs when the camera is near a barrel organ or busker. Every so often (and one after another near
 * carol singers) it plays a whole traditional carol (carols.ts), one note at a time so a tune can be cut short.
 */
/** Notes of the random walk between two carols. */
const CAROL_GAP = [5, 10] as const
let requestedCarol: { name: string; at: number } | null = null
/** A request nobody could hear (no key or click yet, a hidden tab) is dropped after this long (ms). */
const CAROL_REQUEST_MS = 30_000
/** Play this carol next, whatever the music box is doing (the bells at midnight ask for Silent Night, or Auld Lang Syne at New Year). */
export function requestCarol(name: string): void {
  requestedCarol = { name, at: performance.now() }
}

function startMusic(ctx: AudioContext, musicDuckGain: GainNode): void {
  let at = ctx.currentTime + 2
  let idx = 4
  let tune: Carol | null = null
  let note = 0
  let next = Math.floor(Math.random() * CAROLS.length)
  // a few loose notes first, then the first carol: a short visit should hear one
  let untilCarol = 3
  const gap = () => CAROL_GAP[0] + Math.floor(Math.random() * (CAROL_GAP[1] - CAROL_GAP[0] + 1))
  const tick = () => {
    if (ctx.state !== 'running') {
      at = Math.max(at, ctx.currentTime + 0.5)
      return
    }
    // after a long stall (throttled timer), resume from now instead of firing the backlog at once
    at = Math.max(at, ctx.currentTime)
    while (at < ctx.currentTime + 1.5) {
      if (requestedCarol) {
        const { name, at: asked } = requestedCarol
        requestedCarol = null
        const carol = performance.now() - asked < CAROL_REQUEST_MS ? [...CAROLS, AULD_LANG_SYNE, BLUE_DANUBE].find((c) => c.name === name) : undefined
        // one that is playing already goes on
        if (carol && carol !== tune) {
          tune = carol
          note = 0
        }
      }
      const singing = buskerKind === 'carol' && buskerWeight >= 0.08
      if (!tune && (singing || (!buskerKind && untilCarol <= 0))) {
        tune = CAROLS[next % CAROLS.length] ?? null
        next++
        note = 0
      }
      const n = tune?.notes[note]
      if (tune && n) {
        const secs = n[1] * tune.beat
        const vol = singing ? 0.03 + 0.012 * buskerWeight : 0.03
        scheduleBoxNote(ctx, musicDuckGain, at, midiHz(n[0]), vol, Math.max(1.3, secs * 1.5), 0.008)
        // a quiet octave below the long notes, like the second comb of a music box
        if (n[1] >= 2) scheduleBoxNote(ctx, musicDuckGain, at, midiHz(n[0] - 12), vol * 0.4, secs * 1.4, 0.002)
        at += secs
        note++
        if (note >= tune.notes.length) {
          tune = null
          untilCarol = gap()
          at += 2.5
        }
        continue
      }
      untilCarol--
      if (buskerKind && buskerWeight >= 0.08 && Math.random() < 0.3 + 0.55 * buskerWeight) {
        const list = BUSKER_MOTIFS[buskerKind]
        const motif = list[Math.floor(Math.random() * list.length)] ?? list[0]!
        const step = buskerKind === 'organ' ? 0.31 : buskerKind === 'carol' ? 0.42 : 0.36
        const baseVol = 0.02 + 0.014 * buskerWeight
        const shimmer = (buskerKind === 'organ' ? 0.01 : 0.007) * (0.6 + 0.6 * buskerWeight)
        const noteLen = buskerKind === 'carol' ? 2.1 : buskerKind === 'organ' ? 1.25 : 1.7
        for (let i = 0; i < motif.length; i++) {
          const noteIdx = motif[i] ?? 5
          const f = SCALE[noteIdx] ?? SCALE[5]!
          const t = at + i * step
          scheduleBoxNote(ctx, musicDuckGain, t, f, baseVol, noteLen, shimmer)
          // warm lower fifth/octave accompaniment on downbeats for carol & organ waltz
          if ((buskerKind === 'carol' && i === 0) || (buskerKind === 'organ' && i % 3 === 0)) {
            const bass = SCALE[Math.max(0, noteIdx - 3)] ?? SCALE[0]!
            scheduleBoxNote(ctx, musicDuckGain, t, bass * 0.5, baseVol * 0.45, noteLen * 0.9, 0.002)
          }
          idx = noteIdx
        }
        at += motif.length * step + 1.1 + Math.random() * 1.6
      } else {
        idx = Math.max(0, Math.min(SCALE.length - 1, idx + Math.round((Math.random() - 0.5) * 4)))
        const f = SCALE[idx] as number
        scheduleBoxNote(ctx, musicDuckGain, at, f, 0.028, 2.6, 0.008)
        at += Math.random() < 0.25 ? 0.45 : 1.6 + Math.random() * 3.2
      }
    }
  }
  window.setInterval(() => {
    if (!document.hidden) tick()
  }, 500)
}

/** Duck the music while someone is talking (and bring it back after). */
export function duckMusic(duck: boolean): void {
  musicDucked = duck
  if (engine) engine.musicDuckGain.gain.setTargetAtTime(duck ? 0.25 : 1, engine.ctx.currentTime, 0.4)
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

/** Short white-ish noise buffer reused for fireplace and griddle crackle pops. */
function crackleNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * 0.08)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return buf
}

/** Looping soft white noise buffer for high-frequency outdoor beds (ice scrapes, water trickle, griddle sizzle). */
function whiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.35
  return buf
}

function loopBuffer(ctx: AudioContext, buf: AudioBuffer): AudioBufferSourceNode {
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.loop = true
  return src
}

/**
 * Periodic subtle indoor foley: soft fireplace crackle pops in hearth rooms and occasional
 * distant glass/ceramic clinks in taverns. Scales with `interiorWeight` and connects to `ambienceGain`.
 */
function startInteriorFoley(ctx: AudioContext, dest: GainNode, crackleBuf: AudioBuffer): void {
  window.setInterval(() => {
    if (document.hidden || ctx.state !== 'running' || muted || interiorWeight < 0.05 || !interiorKind) return
    const now = ctx.currentTime
    const w = interiorWeight
    if (interiorKind === 'hearth') {
      if (Math.random() < 0.6) {
        const count = Math.random() < 0.35 ? 2 : 1
        for (let i = 0; i < count; i++) {
          const t = now + Math.random() * 0.32
          const src = ctx.createBufferSource()
          src.buffer = crackleBuf
          const bp = ctx.createBiquadFilter()
          bp.type = 'bandpass'
          bp.frequency.value = 1700 + Math.random() * 2600
          bp.Q.value = 2.4
          const g = ctx.createGain()
          const peak = (0.016 + Math.random() * 0.022) * w
          const dur = 0.018 + Math.random() * 0.024
          g.gain.setValueAtTime(0.0001, t)
          g.gain.exponentialRampToValueAtTime(peak, t + 0.002)
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
          src.connect(bp).connect(g).connect(dest)
          src.start(t)
          src.stop(t + dur + 0.01)
        }
      }
    } else if (interiorKind === 'tavern') {
      if (Math.random() < 0.2) {
        const t = now + Math.random() * 0.3
        const base = 1850 + Math.random() * 1450
        for (const [mult, amp, dur] of [[1, 0.011, 0.13], [2.38, 0.0045, 0.08]] as const) {
          const osc = ctx.createOscillator()
          osc.type = 'sine'
          osc.frequency.value = base * mult
          const g = ctx.createGain()
          g.gain.setValueAtTime(0.0001, t)
          g.gain.exponentialRampToValueAtTime(amp * w, t + 0.003)
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
          osc.connect(g).connect(dest)
          osc.start(t)
          osc.stop(t + dur + 0.02)
        }
      }
    }
  }, 360)
}

/**
 * Periodic outdoor area foley: ice-rink skate swooshes, koi-pond water droplets, rare soft shrine suzu bells,
 * and Nakamise griddle crackle pops. All routed through `ambienceGain` and muffled when indoors.
 */
function startOutdoorFoley(ctx: AudioContext, dest: GainNode, crackleBuf: AudioBuffer, whiteBuf: AudioBuffer): void {
  let nextBellAt = ctx.currentTime + 4 + Math.random() * 6
  window.setInterval(() => {
    if (document.hidden || ctx.state !== 'running' || muted) return
    const now = ctx.currentTime
    const muffle = 1 - interiorWeight * 0.72
    if (muffle < 0.05) return

    // 1. Ice rink: soft rhythmic high-passed skate scrapes (occasional left-right stride pair)
    if (areaMix.rink > 0.06 && Math.random() < 0.38 * areaMix.rink) {
      const strides = Math.random() < 0.45 ? 2 : 1
      for (let i = 0; i < strides; i++) {
        const t = now + i * (0.34 + Math.random() * 0.16) + Math.random() * 0.12
        const dur = 0.2 + Math.random() * 0.16
        const src = ctx.createBufferSource()
        src.buffer = whiteBuf
        const hp = ctx.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.value = 2300
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        const f0 = 2600 + Math.random() * 900
        bp.frequency.setValueAtTime(f0, t)
        bp.frequency.exponentialRampToValueAtTime(f0 * 1.45, t + dur * 0.75)
        bp.Q.value = 2.1
        const g = ctx.createGain()
        const peak = (0.024 + Math.random() * 0.016) * areaMix.rink * muffle
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.28)
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
        src.connect(hp).connect(bp).connect(g).connect(dest)
        src.start(t, Math.random() * 1.5, dur + 0.04)
      }
    }

    // 2. Koi pond: occasional gentle water-trickle droplet chirps
    if (areaMix.pond > 0.08 && Math.random() < 0.42 * areaMix.pond) {
      const t = now + Math.random() * 0.3
      const dur = 0.045 + Math.random() * 0.035
      const f0 = 780 + Math.random() * 580
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f0, t)
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.38, t + dur)
      const g = ctx.createGain()
      const peak = (0.006 + Math.random() * 0.005) * areaMix.pond * muffle
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak, t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(g).connect(dest)
      osc.start(t)
      osc.stop(t + dur + 0.02)
    }

    // 3. Shrine: rare warm metallic suzu bell shimmer
    const bellWeight = Math.max(areaMix.shrine, areaMix.pond * 0.28)
    if (bellWeight > 0.08 && now >= nextBellAt) {
      nextBellAt = now + 8 + Math.random() * 9
      const t0 = now + 0.05
      const base = Math.random() < 0.5 ? 880 : 1046.5
      // 3 lightly staggered jingles, each with warm metallic partials
      for (let j = 0; j < 3; j++) {
        const tj = t0 + j * (0.055 + Math.random() * 0.03)
        const jScale = j === 0 ? 1 : j === 1 ? 0.72 : 0.48
        for (const [mult, amp, dur] of [[1, 0.011, 2.0], [2.03, 0.005, 1.3], [2.76, 0.003, 0.85]] as const) {
          const osc = ctx.createOscillator()
          osc.type = 'sine'
          osc.frequency.value = base * mult * (0.992 + Math.random() * 0.016)
          const g = ctx.createGain()
          const peak = amp * jScale * bellWeight * muffle
          g.gain.setValueAtTime(0.0001, tj)
          g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), tj + 0.012)
          g.gain.exponentialRampToValueAtTime(0.0001, tj + dur)
          osc.connect(g).connect(dest)
          osc.start(tj)
          osc.stop(tj + dur + 0.04)
        }
      }
    }

    // 4. Nakamise yatai: warm high-frequency griddle sizzle pops
    if (areaMix.sizzle > 0.06 && Math.random() < 0.65 * areaMix.sizzle) {
      const count = Math.random() < 0.45 ? 2 : 1
      for (let i = 0; i < count; i++) {
        const t = now + Math.random() * 0.34
        const dur = 0.016 + Math.random() * 0.022
        const src = ctx.createBufferSource()
        src.buffer = crackleBuf
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.value = 3400 + Math.random() * 2800
        bp.Q.value = 2.0
        const g = ctx.createGain()
        const peak = (0.01 + Math.random() * 0.012) * areaMix.sizzle * muffle
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak, t + 0.003)
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
        src.connect(bp).connect(g).connect(dest)
        src.start(t)
        src.stop(t + dur + 0.01)
      }
    }
  }, 420)
}

/** Start audio. Must be called from a user gesture (browsers block autoplay). Safe to call repeatedly. */
export function startAmbience(): void {
  if (engine) {
    // iOS also reports 'interrupted' (after a call), which needs the same nudge
    if (engine.ctx.state !== 'running' && engine.ctx.state !== 'closed') void engine.ctx.resume().catch(() => {})
    return
  }
  const Ctor = window.AudioContext
  if (!Ctor) return
  const ctx = new Ctor()
  const master = ctx.createGain()
  master.gain.value = muted ? 0 : volume
  master.connect(ctx.destination)

  // Sub-buses: ambience (wind, murmur, outdoor area beds, indoor beds) and music (music box + busker motifs)
  const ambienceGain = ctx.createGain()
  ambienceGain.gain.value = ambienceVolume
  ambienceGain.connect(master)

  const musicGain = ctx.createGain()
  musicGain.gain.value = musicVolume
  musicGain.connect(master)

  const musicDuckGain = ctx.createGain()
  musicDuckGain.gain.value = musicDucked ? 0.25 : 1
  const musicHall = ctx.createBiquadFilter()
  musicHall.type = 'lowpass'
  musicHall.frequency.value = 2600
  musicDuckGain.connect(musicHall).connect(musicGain)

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
  lfoDepth.gain.value = WIND_SWELL
  windSwellRef = lfoDepth
  lfo.connect(lfoDepth).connect(windGain.gain)
  wind.connect(windFilter).connect(windGain).connect(ambienceGain)

  // murmur: band-passed noise standing in for a distant crowd
  const murmur = loopNoise(ctx, 5)
  const murmurFilter = ctx.createBiquadFilter()
  murmurFilter.type = 'bandpass'
  murmurFilter.frequency.value = 500
  murmurFilter.Q.value = 0.9
  const murmurGain = ctx.createGain()
  murmurGain.gain.value = 0.05
  murmur.connect(murmurFilter).connect(murmurGain).connect(ambienceGain)

  // indoor beds (start silent; ramped in by setInteriorMix when zoomed into a cut-away)
  // 1. Hearth: gentle warm low-passed fireplace rumble
  const hearth = loopNoise(ctx, 4)
  const hearthFilter = ctx.createBiquadFilter()
  hearthFilter.type = 'lowpass'
  hearthFilter.frequency.value = 260
  hearthFilter.Q.value = 0.8
  const hearthGain = ctx.createGain()
  hearthGain.gain.value = 0
  hearth.connect(hearthFilter).connect(hearthGain).connect(ambienceGain)

  // 2. Tavern: warm resonant indoor murmur (low body + soft vocal-band hum)
  const tavern = loopNoise(ctx, 5)
  const tavernLow = ctx.createBiquadFilter()
  tavernLow.type = 'lowpass'
  tavernLow.frequency.value = 200
  const tavernMid = ctx.createBiquadFilter()
  tavernMid.type = 'bandpass'
  tavernMid.frequency.value = 370
  tavernMid.Q.value = 0.85
  const tavernGain = ctx.createGain()
  tavernGain.gain.value = 0
  tavern.connect(tavernLow).connect(tavernGain)
  tavern.connect(tavernMid).connect(tavernGain)
  tavernGain.connect(ambienceGain)

  // 3. Hall / Shop: muffled warm indoor crowd hum
  const hall = loopNoise(ctx, 5)
  const hallFilter = ctx.createBiquadFilter()
  hallFilter.type = 'bandpass'
  hallFilter.frequency.value = 380
  hallFilter.Q.value = 0.65
  const hallGain = ctx.createGain()
  hallGain.gain.value = 0
  hall.connect(hallFilter).connect(hallGain).connect(ambienceGain)

  // outdoor area beds (start silent; ramped in by setAreaMix based on camera focus)
  const whiteBuffer = whiteNoiseBuffer(ctx, 3)

  // 1. Ice rink: faint crisp ice-air sheen (blade scrapes layered by startOutdoorFoley)
  const rink = loopBuffer(ctx, whiteBuffer)
  const rinkFilter = ctx.createBiquadFilter()
  rinkFilter.type = 'highpass'
  rinkFilter.frequency.value = 2800
  const rinkGain = ctx.createGain()
  rinkGain.gain.value = 0
  rink.connect(rinkFilter).connect(rinkGain).connect(ambienceGain)

  // 2. Koi pond: gentle babbling water trickle (two softly LFO-modulated bandpass streams)
  const pond = loopBuffer(ctx, whiteBuffer)
  const pondBp1 = ctx.createBiquadFilter()
  pondBp1.type = 'bandpass'
  pondBp1.frequency.value = 1150
  pondBp1.Q.value = 1.6
  const pondBp2 = ctx.createBiquadFilter()
  pondBp2.type = 'bandpass'
  pondBp2.frequency.value = 2150
  pondBp2.Q.value = 2.0
  const pondLfo1 = ctx.createOscillator()
  pondLfo1.frequency.value = 0.23
  const pondLfo1Depth = ctx.createGain()
  pondLfo1Depth.gain.value = 240
  pondLfo1.connect(pondLfo1Depth).connect(pondBp1.frequency)
  const pondLfo2 = ctx.createOscillator()
  pondLfo2.frequency.value = 0.37
  const pondLfo2Depth = ctx.createGain()
  pondLfo2Depth.gain.value = 320
  pondLfo2.connect(pondLfo2Depth).connect(pondBp2.frequency)
  const pondGain = ctx.createGain()
  pondGain.gain.value = 0
  pond.connect(pondBp1).connect(pondGain)
  pond.connect(pondBp2).connect(pondGain)
  pondGain.connect(ambienceGain)

  // 3. Nakamise yatai: cozy warm high-frequency griddle sizzle bed
  const sizzle = loopBuffer(ctx, whiteBuffer)
  const sizzleHp = ctx.createBiquadFilter()
  sizzleHp.type = 'highpass'
  sizzleHp.frequency.value = 3200
  const sizzleLp = ctx.createBiquadFilter()
  sizzleLp.type = 'lowpass'
  sizzleLp.frequency.value = 7400
  const sizzleGain = ctx.createGain()
  sizzleGain.gain.value = 0
  sizzle.connect(sizzleHp).connect(sizzleLp).connect(sizzleGain).connect(ambienceGain)

  const crackleBuffer = crackleNoiseBuffer(ctx)

  wind.start()
  murmur.start()
  hearth.start()
  tavern.start()
  hall.start()
  rink.start()
  pond.start()
  sizzle.start()
  lfo.start()
  pondLfo1.start()
  pondLfo2.start()
  engine = {
    ctx,
    master,
    ambienceGain,
    musicGain,
    musicDuckGain,
    murmurGain,
    murmurFilter,
    hearthGain,
    tavernGain,
    hallGain,
    hallFilter,
    rinkGain,
    pondGain,
    sizzleGain,
    crackleBuffer,
    whiteBuffer,
  }
  lastAppliedWeight = -1
  lastAppliedRink = -1
  lastAppliedPond = -1
  lastAppliedSizzle = -1
  lastAppliedOutdoorMuffle = -1
  applyInteriorMix()
  applyAreaMix()
  startMusic(ctx, musicDuckGain)
  startInteriorFoley(ctx, ambienceGain, crackleBuffer)
  startOutdoorFoley(ctx, ambienceGain, crackleBuffer, whiteBuffer)
  // a hidden tab goes quiet (the wind and crowd beds loop on their own); pick it up again on return
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) void ctx.suspend().catch(() => {})
    // even while still 'running': a suspend asked for a moment ago may not have settled yet
    else if (ctx.state !== 'closed') void ctx.resume().catch(() => {})
  })
}

function applyInteriorMix(): void {
  if (!engine) return
  if (interiorKind === lastAppliedKind && Math.abs(interiorWeight - lastAppliedWeight) < 0.005) return
  lastAppliedKind = interiorKind
  lastAppliedWeight = interiorWeight
  const t = engine.ctx.currentTime
  const w = interiorWeight
  engine.hearthGain.gain.setTargetAtTime(interiorKind === 'hearth' ? 0.16 * w : 0, t, 0.35)
  engine.tavernGain.gain.setTargetAtTime(interiorKind === 'tavern' ? 0.13 * w : 0, t, 0.35)
  const hallTarget = interiorKind === 'hall' ? 0.095 * w : interiorKind === 'shop' ? 0.07 * w : 0
  engine.hallGain.gain.setTargetAtTime(hallTarget, t, 0.35)
  engine.hallFilter.frequency.setTargetAtTime(interiorKind === 'shop' ? 500 : 360, t, 0.35)
  applyAreaMix()
}

function applyAreaMix(): void {
  if (!engine) return
  const muffle = 1 - interiorWeight * 0.72
  if (
    Math.abs(areaMix.rink - lastAppliedRink) < 0.005 &&
    Math.abs(areaMix.pond - lastAppliedPond) < 0.005 &&
    Math.abs(areaMix.sizzle - lastAppliedSizzle) < 0.005 &&
    Math.abs(muffle - lastAppliedOutdoorMuffle) < 0.005
  ) {
    return
  }
  lastAppliedRink = areaMix.rink
  lastAppliedPond = areaMix.pond
  lastAppliedSizzle = areaMix.sizzle
  lastAppliedOutdoorMuffle = muffle
  const t = engine.ctx.currentTime
  engine.rinkGain.gain.setTargetAtTime(0.011 * areaMix.rink * muffle, t, 0.35)
  engine.pondGain.gain.setTargetAtTime(0.036 * areaMix.pond * muffle, t, 0.35)
  engine.sizzleGain.gain.setTargetAtTime(0.024 * areaMix.sizzle * muffle, t, 0.35)
}

/** Smoothly crossfade indoor ambience layers and outdoor wind muffling (called per frame). */
export function setInteriorMix(kind: InteriorAudioKind | null, weight: number): void {
  const w = Math.max(0, Math.min(1, weight))
  interiorWeight = w
  interiorKind = w > 0.001 ? kind : null
  applyInteriorMix()
}

/** Smoothly mix outdoor area-specific beds (ice rink, koi pond, shrine bell, Nakamise griddle). */
export function setAreaMix(mix: OutdoorAreaMix): void {
  areaMix.rink = Math.max(0, Math.min(1, mix.rink))
  areaMix.pond = Math.max(0, Math.min(1, mix.pond))
  areaMix.shrine = Math.max(0, Math.min(1, mix.shrine))
  areaMix.sizzle = Math.max(0, Math.min(1, mix.sizzle))
  applyAreaMix()
}

/** Mix live street performance motifs (carol, barrel organ, busker) into the music box. */
export function setBuskerMix(kind: BuskerAudioKind | null, weight: number): void {
  const w = Math.max(0, Math.min(1, weight))
  buskerWeight = w
  buskerKind = w > 0.001 ? kind : null
}

export function setMuted(m: boolean): void {
  muted = m
  if (engine) engine.master.gain.setTargetAtTime(m ? 0 : volume, engine.ctx.currentTime, 0.05)
}

/** Master volume 0..1 (squared so the slider feels even to the ear). */
export function setVolume(v: number): void {
  const c = Math.max(0, Math.min(1, v))
  volume = 1.25 * c * c // 0.8 on the slider = the original 0.8 gain
  if (engine && !muted) engine.master.gain.setTargetAtTime(volume, engine.ctx.currentTime, 0.05)
}

/** Ambience sub-bus volume 0..1 (wind, murmur, outdoor area beds, indoor beds). */
export function setAmbienceVolume(v: number): void {
  const c = Math.max(0, Math.min(1, v))
  ambienceVolume = c * c
  if (engine) engine.ambienceGain.gain.setTargetAtTime(ambienceVolume, engine.ctx.currentTime, 0.05)
}

/** Music box sub-bus volume 0..1 (music box and busker motifs). */
export function setMusicVolume(v: number): void {
  const c = Math.max(0, Math.min(1, v))
  musicVolume = c * c
  if (engine) engine.musicGain.gain.setTargetAtTime(musicVolume, engine.ctx.currentTime, 0.05)
}

/** Called each frame: the crowd gets brighter and louder toward the east (Tokyo) and when the camera looks at the market lanes. */
export function updateAmbience(focusX: number, crowd: number, gust = 0): void {
  if (!engine) return
  const t = engine.ctx.currentTime
  const windMuffle = 1 - interiorWeight * 0.72
  const filterMuffle = 1 - interiorWeight * 0.58
  // gusts brighten and strengthen the wind bed (the slow LFO still rides on top), muffled while indoors
  windFilterRef?.frequency.setTargetAtTime((420 + 480 * gust) * filterMuffle, t, 0.4)
  windSwellRef?.gain.setTargetAtTime(WIND_SWELL * windMuffle, t, 0.4)
  windGainRef?.gain.setTargetAtTime((0.22 + 0.16 * gust) * windMuffle, t, 0.4)
  const east = Math.max(-1, Math.min(1, focusX / 30))
  engine.murmurFilter.frequency.setTargetAtTime(520 + east * 160, t, 0.3)
  engine.murmurGain.gain.setTargetAtTime((0.03 + 0.06 * crowd) * (1 - interiorWeight * 0.65), t, 0.4)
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
  const { ctx, ambienceGain } = engine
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
      osc.connect(g).connect(ambienceGain)
      osc.start(t)
      osc.stop(t + len + 0.05)
    }
  })
}

/** A soft rounded tone that swells and fades, for petting and sipping. `pitch` in Hz. No-op if audio is off. */
export function softTone(pitch: number, seconds = 0.5): void {
  if (!engine || muted) return
  const { ctx, ambienceGain } = engine
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(pitch, t)
  osc.frequency.exponentialRampToValueAtTime(pitch * 1.25, t + seconds * 0.6)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.06, t + seconds * 0.3)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  osc.connect(g).connect(ambienceGain)
  osc.start(t)
  osc.stop(t + seconds + 0.05)
}
