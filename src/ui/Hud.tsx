import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { findNpc } from '../world/characters/npcData'
import { camInput } from '../world/core/camInput'
import { interiorDef } from '../world/core/interiors'
import { stepOut, useRabbit } from '../world/core/rabbit'
import { sectionDef } from '../world/core/sections'
import { useSettings } from '../world/core/settings'
import { holdSights } from '../world/core/sights'
import { useWorld } from '../world/core/store'
import { endTour, tourMinutes, startTour, stepAway, useTour } from '../world/core/tour'
import { PamphletDrawer } from './Guide'
import { Countdown } from './Countdown'
import { HubLabels } from './HubLabels'
import { PhaseEmblem, ControlLegend, TourPanelCard, TouchControls, PostcardTray, PostcardPanel, WhisperToast } from './HudPanels'
import { Overheard } from './Overheard'
import { SettingsPanel } from './SettingsPanel'
import { CoachMark, DockButton, Sheet, ViewControls } from './TouchHud'
import { TourAway, TourCard, TourPanel, WelcomeCard } from './TourUi'
import { COMPACT_QUERY, TITLE_IDLE_MS, COMPACT_TITLE_IDLE_MS, WELCOME_STORAGE_KEY, COACH_STORAGE_KEY, syncPaletteCssVars, readDismissed, writeDismissed, blurOnPointer, useTitleCollapsed, useRegion, usePhase, useIsTouch, useMediaQuery, VIEW_PAD_BUTTONS } from './hudHooks'
import { BackIcon, DoorIcon, PamphletIcon, PhotoIcon, PostcardIcon, ResetIcon, SettingsIcon, SoundIcon, TourIcon } from './icons'
import { useIdleTour } from './useIdleTour'
import { usePeek } from './usePeek'
import { useSystemBack } from './useSystemBack'
import { useTourInput } from './useTourInput'
import './Hud.css'

// The DOM overlay: puts the title card, toolbar, panels and captions together. The parts live beside it.

type Panel = 'tour' | 'pamphlet' | 'postcards' | 'settings' | 'help'

/** DOM overlay: title card, adaptive controls legend, postcards, whispers, pamphlet, settings and overheard caption. */
export function Hud() {
  const inside = usePeek()
  useEffect(() => {
    syncPaletteCssVars()
  }, [])

  const compact = useMediaQuery(COMPACT_QUERY)
  const titleCollapsed = useTitleCollapsed(compact ? COMPACT_TITLE_IDLE_MS : TITLE_IDLE_MS)
  const photo = useWorld((s) => s.photo)
  const muted = useWorld((s) => s.muted)
  const setMuted = useWorld((s) => s.setMuted)
  const watching = useWorld((s) => s.watching)
  const hovered = useWorld((s) => s.hovered)
  const eventWhisper = useWorld((s) => s.eventWhisper)

  // one panel at a time: cards under the toolbar on a desktop, sheets on compact screens
  const [panel, setPanel] = useState<Panel | null>(null)
  const closePanel = useCallback(() => setPanel(null), [])
  // the controls panel has no compact version: a window made narrow while it is open must not leave it open unseen
  if (compact && panel === 'help') setPanel(null)
  const togglePanel = (next: Panel) => (e: ReactMouseEvent<HTMLElement>) => {
    blurOnPointer(e)
    setPanel((p) => (p === next ? null : next))
  }
  const [coachOpen, setCoachOpen] = useState(() => !readDismissed(COACH_STORAGE_KEY))
  /** Asked for from the settings: stays until it is closed, indoors too. */
  const [coachAsked, setCoachAsked] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useState(() => !readDismissed(WELCOME_STORAGE_KEY))
  const tourPanelRef = useRef<HTMLDivElement>(null)
  const isTouch = useIsTouch()

  // not while something is being read or framed
  const tourMode = useTour((s) => s.mode)
  // whoever left the tour halfway carries on from there
  const tourIndex = useTour((s) => s.index)
  // on the guided tour the card at the bottom says it all: everything else that names the place or competes with it steps back
  const onTour = tourMode === 'playing' || tourMode === 'paused'
  useTourInput(panel !== null, closePanel)
  const touring = useIdleTour(useSettings((s) => s.idleTour) && !photo && !panel && !(compact && coachOpen) && tourMode === 'off')

  const region = useRegion()
  // inside a building the title names the room you are in, not the street outside
  const activeSection = useRabbit((st) => st.section)
  const insideRoom = useRabbit((st) => st.inside)
  const roomName = insideRoom ? interiorDef(insideRoom)?.name.replace(/^the /, 'The ').replace(/^an /, 'An ') : undefined
  const activeSectionName = activeSection ? sectionDef(activeSection)?.name : undefined
  const phase = usePhase()
  const watched = watching ? findNpc(watching) : undefined
  const hoveredNpc = hovered && hovered !== watching ? findNpc(hovered) : undefined
  const hasBottomCard = Boolean(watched || hoveredNpc)

  // the always-mounted screen-reader status; written directly, so a new line does not re-render the HUD
  const liveRef = useRef<HTMLParagraphElement>(null)
  const announce = useCallback((line: string) => {
    const el = liveRef.current
    if (el && el.textContent !== line) el.textContent = line
  }, [])
  useEffect(() => {
    if (!watching && liveRef.current) liveRef.current.textContent = ''
  }, [watching])
  // on a phone the first-visit coach sheet covers much of the model: it folds away on its own after 20 s (the gestures take a moment to read)
  const coachShown = compact && coachOpen && !photo && !watched && !panel && !onTour && (coachAsked || !insideRoom)
  // on a small screen the countdown's own greeting says it
  const greeting = useWorld((s) => s.countdown === 0)
  const whisperShown = !(compact && greeting && eventWhisper?.id === 'new-year') && !photo && !onTour && !panel && !coachShown && !(!compact && welcomeOpen && !activeSection) ? eventWhisper : null
  const liveRegion = (
    <>
      <p ref={liveRef} className="hud-sr" role="status" />
      <p className="hud-sr" role="status">
        {whisperShown?.text}
      </p>
    </>
  )

  useEffect(() => {
    holdSights(panel !== null)
    return () => holdSights(false)
  }, [panel])

  // photo mode hides the HUD, so its panels must not stay open behind it (and swallow Escape)
  useEffect(
    () =>
      useWorld.subscribe((s, prev) => {
        if (s.photo && !prev.photo) setPanel(null)
      }),
    [],
  )

  useEffect(() => {
    if (!coachShown || coachAsked) return
    const t = window.setTimeout(() => {
      setCoachOpen(false)
      writeDismissed(COACH_STORAGE_KEY, true)
    }, 20000)
    return () => window.clearTimeout(t)
  }, [coachShown, coachAsked])

  const dismissWelcome = useCallback(() => {
    setWelcomeOpen(false)
    writeDismissed(WELCOME_STORAGE_KEY, true)
  }, [])
  // an event picked from the guide plays on the overview too: the first-visit cards must not cover it, nor hold back its whisper
  const playPicked = () => {
    closePanel()
    dismissWelcome()
    dismissCoach()
  }
  const dismissCoach = () => {
    setCoachOpen(false)
    setCoachAsked(false)
    writeDismissed(COACH_STORAGE_KEY, true)
  }
  // whoever has started the tour or gone indoors is past the first-visit card: it must not come back afterwards
  const pastCoach = compact && (onTour || (insideRoom && !coachAsked))
  if (pastCoach && coachOpen) {
    setCoachOpen(false)
    setCoachAsked(false)
  }
  useEffect(() => {
    if (pastCoach) writeDismissed(COACH_STORAGE_KEY, true)
  }, [pastCoach])
  // whoever has found their way into a district needs no welcome any more
  if (activeSection && welcomeOpen) setWelcomeOpen(false)
  useEffect(() => {
    if (activeSection) writeDismissed(WELCOME_STORAGE_KEY, true)
  }, [activeSection])

  const place = roomName ?? (activeSection ? region.name : 'Choose a District')
  const placeKey = roomName ?? (activeSection ? region.id : 'overview')
  // one step back out, named after where it leads
  const back = activeSection && (
    <button
      type="button"
      className="hud-card hud-action hud-back"
      onClick={(e) => {
        blurOnPointer(e)
        useWorld.getState().setWatching(null)
        stepOut()
      }}
    >
      <BackIcon />
      {insideRoom ? `Back to ${activeSectionName}` : 'Back to map'}
      {/* while following, Esc lets go of the person first (the caption says so) */}
      {!compact && !watched && <kbd>Esc</kbd>}
    </button>
  )
  const goInside = inside.near && activeSection && (
    <button
      type="button"
      className="hud-card hud-action hud-inside"
      onClick={(e) => {
        blurOnPointer(e)
        inside.toggle()
      }}
    >
      <DoorIcon />
      <span>Go inside {inside.name}</span>
      {!compact && <kbd>I</kbd>}
    </button>
  )

  // phones: what the system's Back closes, from the top down. The tour goes in and out of places by itself, so it is one layer
  const layers = [photo, panel !== null, onTour, !onTour && Boolean(watched), !onTour && Boolean(insideRoom), !onTour && Boolean(activeSection)]
  useSystemBack(compact ? layers.filter(Boolean).length : 0, () => {
    if (photo) useWorld.getState().setPhoto(false)
    else if (panel) closePanel()
    else if (onTour) endTour()
    else if (watched) useWorld.getState().setWatching(null)
    else stepOut()
  })

  const overlays = !photo && (
    <>
      {!activeSection && <HubLabels />}
      {!compact && <Countdown />}
      {onTour && <TourCard onStops={() => setPanel('tour')} />}
    </>
  )

  if (compact) {
    return (
      <div className={`hud is-compact${photo ? ' is-photo' : ''}${watched ? ' is-following' : ''}${onTour ? ' is-touring' : ''}`}>
        {liveRegion}
        <div className="hud-topcol">
          <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
            <span className="hud-region-sub">
              {activeSectionName ? `Fuyu Market · ${activeSectionName}` : 'Fuyu Market · Overview'}
            </span>
            <div className="hud-title-row">
              <h1 key={placeKey}>{place}</h1>
              <PhaseEmblem />
            </div>
          </div>
          {/* the gesture card takes the place at the bottom */}
          {coachShown && back}
          {tourMode === 'away' && !photo && <TourAway />}
          {whisperShown && <WhisperToast whisper={whisperShown} raised={false} compact />}
          {!photo && <Countdown />}
        </div>

        <button
          type="button"
          className="hud-card hud-sound"
          aria-label="Mute sound"
          aria-pressed={muted}
          onClick={() => setMuted(!muted)}
        >
          <SoundIcon muted={muted} size={20} />
        </button>

        <div className="hud-bottom">
          {!photo && !coachShown && !onTour && (
            <div className="hud-bottom-row">
              {/* in reach of the thumb; Back is the lower one, so it stays put when a building comes near */}
              <div className="hud-ways">
                {/* whoever is followed takes the camera inside with them */}
                {!watched && goInside}
                {back}
              </div>
              <ViewControls>
                <TouchControls buttons={VIEW_PAD_BUTTONS} className="hud-viewpad" />
              </ViewControls>
            </div>
          )}
          {watched && (
            <div className="hud-follow">
              <div className="hud-follow-bar">
                <button
                  type="button"
                  className="hud-card hud-fab"
                  aria-label="Previous person"
                  onClick={() => {
                    camInput.cycle = -1
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="hud-card hud-fab"
                  aria-label="Next person"
                  onClick={() => {
                    camInput.cycle = 1
                  }}
                >
                  ›
                </button>
                <button
                  type="button"
                  className="hud-card hud-fab hud-stop"
                  aria-label="Stop following"
                  onClick={() => useWorld.getState().setWatching(null)}
                >
                  ×
                </button>
              </div>
              {!photo && <Overheard key={watched.id} npc={watched} phase={phase} onSpeak={announce} touring={touring} compact />}
            </div>
          )}
        </div>

        {overlays}

        <nav className="hud-card hud-dock" aria-label="Menu">
          <DockButton label="Tour" className="hud-tour-toggle" onClick={() => setPanel('tour')}>
            <TourIcon size={22} />
          </DockButton>
          <DockButton label="Places" className="hud-pamphlet-toggle" onClick={() => setPanel('pamphlet')}>
            <PamphletIcon size={22} />
          </DockButton>
          <DockButton label="Postcards" className="hud-postcard-toggle" onClick={() => setPanel('postcards')}>
            <PostcardIcon size={22} />
          </DockButton>
          <DockButton
            label="Photo"
            className="hud-photo-toggle"
            onClick={() => {
              closePanel()
              useWorld.getState().setPhoto(true)
            }}
          >
            <PhotoIcon size={22} />
          </DockButton>
          <DockButton label="Settings" className="hud-settings-toggle" onClick={() => setPanel('settings')}>
            <SettingsIcon size={22} />
          </DockButton>
        </nav>

        {coachShown && (
          <CoachMark
            minutes={tourMinutes(tourIndex)}
            resume={tourIndex > 0}
            all={coachAsked}
            onTour={() => {
              dismissCoach()
              startTour(tourIndex)
            }}
            onDismiss={dismissCoach}
          />
        )}

        {!photo && panel === 'tour' && (
          <Sheet title="Guided tour" onClose={closePanel}>
            <TourPanel panelRef={tourPanelRef} dialog={false} onClose={closePanel} />
          </Sheet>
        )}
        {!photo && panel === 'pamphlet' && (
          <Sheet label="Museum pamphlet" onClose={closePanel}>
            <PamphletDrawer onClose={closePanel} onPlay={playPicked} compact />
          </Sheet>
        )}
        {!photo && panel === 'postcards' && (
          <Sheet title="Postcards" onClose={closePanel}>
            <PostcardTray onPick={closePanel} />
          </Sheet>
        )}
        {!photo && panel === 'settings' && (
          <Sheet title="Settings" onClose={closePanel}>
            <SettingsPanel
              onClose={closePanel}
              onHelp={() => {
                closePanel()
                useWorld.getState().setWatching(null)
                setCoachOpen(true)
                setCoachAsked(true)
              }}
            />
          </Sheet>
        )}
      </div>
    )
  }

  return (
    <div className={`hud${photo ? ' is-photo' : ''}${watched ? ' is-following' : ''}${onTour ? ' is-touring' : ''}`}>
      {liveRegion}
      {overlays}
      <div className="hud-actions" role="toolbar" aria-label="Menu">
        <button
          type="button"
          className="hud-card hud-action hud-action-main hud-tour-toggle"
          onClick={togglePanel('tour')}
          aria-pressed={panel === 'tour'}
          aria-expanded={panel === 'tour'}
          title="Guided tour (T)"
        >
          <TourIcon />
          <span>Tour</span>
        </button>
        <button
          type="button"
          className="hud-card hud-action hud-pamphlet-toggle"
          onClick={togglePanel('pamphlet')}
          aria-pressed={panel === 'pamphlet'}
          aria-expanded={panel === 'pamphlet'}
          title="Districts, rooms, people and events"
        >
          <PamphletIcon />
          <span>Places</span>
        </button>
        <button
          type="button"
          className="hud-card hud-action hud-postcard-toggle"
          onClick={togglePanel('postcards')}
          aria-pressed={panel === 'postcards'}
          aria-expanded={panel === 'postcards'}
          title="Postcard views (1–6)"
        >
          <PostcardIcon />
          <span>Postcards</span>
        </button>
        <button
          type="button"
          className="hud-card hud-action"
          onClick={(e) => {
            // the toolbar is about to hide: drop focus even for the keyboard, so Space / Enter reach photo mode
            e.currentTarget.blur()
            useWorld.getState().setPhoto(true)
          }}
          title="Photo mode (P)"
        >
          <PhotoIcon />
          <span>Photo</span>
        </button>

        <button
          type="button"
          className="hud-card hud-action hud-action-icon"
          onClick={(e) => {
            blurOnPointer(e)
            stepAway()
            camInput.reset = true
          }}
          aria-label="Reset view"
          title="Reset view (Home)"
        >
          <ResetIcon />
        </button>
        <button
          type="button"
          className="hud-card hud-action hud-action-icon"
          onClick={(e) => {
            blurOnPointer(e)
            setMuted(!muted)
          }}
          aria-pressed={muted}
          aria-label="Mute sound"
          title={muted ? 'Sound off (M)' : 'Sound on (M)'}
        >
          <SoundIcon muted={muted} />
        </button>
        <button
          type="button"
          className="hud-card hud-action hud-action-icon hud-settings-toggle"
          onClick={togglePanel('settings')}
          aria-pressed={panel === 'settings'}
          aria-expanded={panel === 'settings'}
          aria-label="Settings"
          title="Settings"
        >
          <SettingsIcon />
        </button>
        <button
          type="button"
          className="hud-card hud-action hud-action-icon hud-legend-toggle"
          onClick={togglePanel('help')}
          aria-pressed={panel === 'help'}
          aria-expanded={panel === 'help'}
          aria-label="Controls guide"
          title="Controls guide"
        >
          ?
        </button>
      </div>

      {panel === 'tour' && <TourPanelCard onClose={closePanel} />}
      {panel === 'pamphlet' && <PamphletDrawer onClose={closePanel} onPlay={playPicked} compact={false} />}
      {panel === 'postcards' && <PostcardPanel onClose={closePanel} />}
      {panel === 'settings' && <SettingsPanel onClose={closePanel} />}
      {panel === 'help' && <ControlLegend isTouch={isTouch} onHub={!activeSection} onClose={closePanel} />}

      {!onTour && (
        <div className="hud-top-left">
          <div className={titleCollapsed ? 'hud-card hud-title is-collapsed' : 'hud-card hud-title'}>
            <div className="hud-title-head">
              <img className="hud-logo" src={`${import.meta.env.BASE_URL}logo.png`} alt="" aria-hidden="true" />
              <div className="hud-title-copy">
                <div className="hud-title-meta">
                  <span className="hud-region-sub">
                    {activeSectionName ? `Fuyu Market · ${activeSectionName}` : 'Fuyu Market · Overview'}
                  </span>
                  <PhaseEmblem />
                </div>
                <h1 key={placeKey}>{place}</h1>
              </div>
            </div>
            <p className="hud-title-note">Miniature museum diorama under glass · H compacts</p>
          </div>
          <div className="hud-wayfind">
            {back}
            {goInside}
          </div>
          {tourMode === 'away' && <TourAway />}
        </div>
      )}

      {!activeSection && welcomeOpen && !onTour && !panel && (
        <WelcomeCard
          minutes={tourMinutes(tourIndex)}
          resume={tourIndex > 0}
          onTour={() => {
            dismissWelcome()
            startTour(tourIndex)
          }}
          onExplore={dismissWelcome}
        />
      )}

      {isTouch && !photo && <TouchControls />}

      {whisperShown && <WhisperToast whisper={whisperShown} raised={hasBottomCard} />}

      {hoveredNpc && !watched && (
        <div className="hud-card hud-prompt">
          {hoveredNpc.name} <small>· click to follow</small>
        </div>
      )}

      {watched && !photo && <Overheard key={watched.id} npc={watched} phase={phase} onSpeak={announce} touring={touring} />}
    </div>
  )
}
