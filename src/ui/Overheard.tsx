import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { blip, voicePitch } from '../audio/ambience'
import { linesForPhase, type NpcDef } from '../world/characters/npcData'
import { useSettings } from '../world/core/settings'
import { moodOf, sim } from '../world/sim/core'
import { type EveningPhase, blurOnPointer } from './hudHooks'

// The caption of the person being followed.

const TYPE_MS = 24

/** An overheard line stays up this long after it has finished typing (plus a little per letter). */
const HOLD_MS = 2200

const HOLD_PER_CHAR_MS = 35

const SIM_POLL_MS = 150

/** What the followed person is up to, and either the conversation they are in or their own phase-aware small talk. */
export function Overheard({
  npc,
  phase,
  onSpeak,
  touring,
  compact = false,
}: {
  npc: NpcDef
  phase: EveningPhase
  onSpeak: (line: string) => void
  /** the idle tour chose this person */
  touring: boolean
  compact?: boolean
}) {
  const [now, setNow] = useState<{
    status: string
    mood: string
    line: { speaker: string; text: string; seq: number } | null
  }>({ status: '', mood: 'calm', line: null })

  useEffect(() => {
    const timer = window.setInterval(() => {
      const a = sim.agents.get(npc.id)
      if (!a) return
      const mood = moodOf(a)
      setNow((p) =>
        p.status === a.status && p.mood === mood && p.line?.seq === a.convo?.seq
          ? p
          : { status: a.status, mood, line: a.convo },
      )
    }, SIM_POLL_MS)
    return () => window.clearInterval(timer)
  }, [npc.id])

  // where their own small talk has got to, kept while a live conversation takes the caption over
  const [ownAt, setOwnAt] = useState(0)
  const ownLines = useMemo(() => captionLines(npc, phase), [npc, phase])
  // the name tag shows whoever is speaking, so say whose status this is when that is someone else
  const whose = now.line && now.line.speaker !== npc.name ? `${npc.name} · ` : ''
  const note = `${touring ? 'following along · ' : ''}${whose}${MOOD_WORD[now.mood] ?? ''}${now.status}`

  return now.line ? (
    <Caption key={now.line.seq} speaker={now.line.speaker} lines={[now.line.text]} note={note} onSpeak={onSpeak} compact={compact} once />
  ) : (
    <Caption key="own" speaker={npc.name} lines={ownLines} note={note} onSpeak={onSpeak} compact={compact} start={ownAt} onIndex={setOwnAt} />
  )
}

const MOOD_WORD: Record<string, string> = {
  happy: 'cheerful, ',
  laugh: 'laughing, ',
  sad: 'a bit lonely, ',
  surprised: 'wide-eyed, ',
  sleepy: 'sleepy, ',
}

/** Phase-aware overheard lines for an NPC, followed by any repeat conversations. */
function captionLines(npc: NpcDef, phase: EveningPhase): readonly string[] {
  const phased = linesForPhase(npc, phase)
  return npc.repeat ? [...phased, ...npc.repeat.flat()] : phased
}

/** Overheard speech of the followed person: types out each line, holds it, then moves on (looping). Click skips ahead. */
export function Caption({
  speaker,
  lines,
  note,
  once = false,
  compact = false,
  start = 0,
  onIndex,
  onSpeak,
}: {
  speaker: string
  lines: readonly string[]
  note?: string
  once?: boolean
  /** compact layout: no keyboard hint (there is a stop button beside the caption) */
  compact?: boolean
  start?: number
  onIndex?: (i: number) => void
  /** receives each full line once, for screen readers */
  onSpeak: (line: string) => void
}) {
  const captionSize = useSettings((s) => s.captionSize)
  const highContrastCaptions = useSettings((s) => s.highContrastCaptions)

  const [index, setIndex] = useState(start)
  useEffect(() => {
    onIndex?.(index)
  }, [onIndex, index])

  const text = lines[index % lines.length] ?? ''
  const [shownState, setShownState] = useState(() => ({ text, count: 0 }))
  const shown = shownState.text === text ? shownState.count : 0
  const done = shown >= text.length

  useEffect(() => {
    onSpeak(`${speaker}: ${text}`)
  }, [onSpeak, speaker, text])

  useEffect(() => {
    if (done) {
      // a line of a live conversation stays up until the next one
      if (once) return
      const id = window.setTimeout(() => {
        setIndex((i) => i + 1)
        setShownState({ text, count: 0 })
      }, HOLD_MS + text.length * HOLD_PER_CHAR_MS)
      return () => window.clearTimeout(id)
    }
    // a soft blip per letter (not for spaces), pitched per speaker
    if (shown > 0 && text[shown - 1] !== ' ') blip(voicePitch(speaker))
    const id = window.setTimeout(() => setShownState({ text, count: shown + 1 }), TYPE_MS)
    return () => window.clearTimeout(id)
  }, [shown, done, once, speaker, text])

  const onClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    blurOnPointer(e)
    if (done) {
      if (once) return
      setIndex((i) => i + 1)
      setShownState({ text, count: 0 })
    } else setShownState({ text, count: text.length })
  }

  const classes = [
    'hud-card',
    'hud-caption',
    captionSize === 'large' ? 'is-large' : '',
    highContrastCaptions ? 'is-high-contrast' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type="button" className={classes} onClick={onClick}>
      <span className="hud-name">{speaker}</span>
      <span className="hud-text" aria-hidden="true">
        {text.slice(0, shown)}
        {/* invisible remainder keeps the box size steady while typing */}
        <span className="hud-ghost">{text.slice(shown)}</span>
      </span>
      <span className="hud-next">
        {note && <span className="hud-note">{note}</span>}
        {!compact && (
          <>
            <kbd>Esc</kbd> or click the ground to stop following
          </>
        )}
      </span>
    </button>
  )
}
