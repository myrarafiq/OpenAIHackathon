import { ExportReport } from './ExportReport';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { PlatformClient } from '../contracts';
import { DEFAULT_PET_PREFERENCES, type PetPreferences } from '../platform/pet-preferences';
import { Pet } from './Pet';
import { useRuntime } from './useRuntime';
import { ObservationControl } from './RuntimeControls';
import { EnergyView } from './EnergyView';
import { MethodView, SettingsView } from './SupportViews';
import energyStyles from './energy.css?inline';
import styles from './companion.css?inline';

const coats: { value: PetPreferences['coat']; label: string }[] = [
  { value: 'honey', label: 'Original mint' }, { value: 'berry', label: 'Berry milk' },
  { value: 'lilac', label: 'Lilac cloud' }, { value: 'moss', label: 'Forest sprout' },
];
const presentationBuild=import.meta.env.MODE==='chrome-demo';

function displayWh(value: number | null): string {
  return value === null ? '—' : new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);
}

type Position = PetPreferences['position'];
function clampPosition(position: Position): Position {
  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(window.innerHeight, 1);
  const xPad = Math.min(.49, 60 / width);
  const yPad = Math.min(.49, 60 / height);
  return {
    x: Math.min(1 - xPad, Math.max(xPad, position.x)),
    y: Math.min(1 - yPad, Math.max(yPad, position.y)),
  };
}

type CompanionProps = { client: PlatformClient; initialOpen?:boolean; closeOnOutside?:boolean; sessionActions?:ReactNode };

export function Companion({ client,initialOpen=false,closeOnOutside=true,sessionActions }: CompanionProps) {
  const {summary,settings,preferences,setPreferences,attempts,error,loading,refresh} = useRuntime(client);
  const [petError,setPetError] = useState('');
  const [nameDraft,setNameDraft] = useState(preferences.name);
  useEffect(()=>setNameDraft(preferences.name),[preferences.name]);
  const [position, setPosition] = useState<Position>(() => clampPosition(DEFAULT_PET_PREFERENCES.position));
  const positionRef = useRef(position);
  const [open, setOpen] = useState(initialOpen);
  const [view, setView] = useState('session');
  const widgetRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; moved: boolean } | null>(null);
  const draggedClickRef = useRef(false);

  useEffect(() => {
    const next = clampPosition(preferences.position);
    setPosition(next); positionRef.current = next;
  }, [preferences.position.x, preferences.position.y]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); widgetRef.current?.focus(); }
    };
    const outside = (event: PointerEvent) => {
      if(!closeOnOutside) return;
      if (rootRef.current && !event.composedPath().includes(rootRef.current)) {
        setOpen(false); widgetRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', handleKey); document.removeEventListener('pointerdown', outside); };
  }, [open,closeOnOutside]);

  useLayoutEffect(() => {
    if (!open) return;
    const placePanel = () => {
      const panel = panelRef.current;
      const widget = widgetRef.current;
      if (!panel || !widget) return;
      const bounds = widget.getBoundingClientRect();
      const panelBounds = panel.getBoundingClientRect();
      let left = Math.max(10, Math.min(window.innerWidth - panelBounds.width - 10,
        bounds.left + bounds.width / 2 - panelBounds.width / 2));
      let top = bounds.top - panelBounds.height - 12;
      if (top < 10) top = bounds.bottom + 12;
      if(bounds.top-panelBounds.height-12<10 && bounds.bottom+panelBounds.height+12>window.innerHeight-10) {
        // A tall panel cannot fit above or below the pet. Place it alongside
        // rather than allowing the mascot to overlap the energy card.
        if(bounds.left-panelBounds.width-12>=10) left=bounds.left-panelBounds.width-12;
        else if(bounds.right+panelBounds.width+12<=window.innerWidth-10) left=bounds.right+12;
        top=bounds.top-panelBounds.height/2;
      }
      top = Math.max(10, Math.min(window.innerHeight - panelBounds.height - 10, top));
      panel.style.left = `${left}px`;
      panel.style.top = `${top}px`;
    };
    placePanel();
    window.addEventListener('resize', placePanel);
    return () => window.removeEventListener('resize', placePanel);
  }, [open, position, summary, settings, view]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const visibility = () => root.dataset.hidden = String(document.hidden);
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);

  useEffect(() => {
    const resize = () => {
      const nextPosition = clampPosition(positionRef.current);
      positionRef.current = nextPosition;
      setPosition(nextPosition);
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const status = summary?.observationStatus ?? 'paused';
  const value = summary?.session.estimatedWh ?? null;
  const approximateMinutes = value === null ? null : value / 10 * 60;
  const statusLabel = status === 'active'
    ? summary?.generationStatus === 'generating' ? 'Thinking along…' : 'Session estimate'
    : status === 'paused' ? 'Ready when you are' : status === 'unsupported' ? 'Can’t observe this chat' : 'Connection unavailable';
  const activity = summary?.session.eligibleCompletedAttempts ?? 0;
  const isDark = settings?.theme === 'dark' || (settings?.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const hasCoverageGap = !!summary && (summary.session.coverage !== 'complete'
    || summary.session.interruptedAttempts > 0 || summary.session.unsupportedAttempts > 0 || summary.session.unknownAttempts > 0);
  const coverage = summary?.session.unsupportedAttempts
    ? 'This session includes activity Posie can’t estimate yet.'
    : summary?.session.interruptedAttempts
      ? `${summary.session.interruptedAttempts} interrupted response${summary.session.interruptedAttempts === 1 ? '' : 's'} aren’t included in this total.`
      : summary?.session.unknownAttempts ? 'Some activity could not be classified and is not included.' : '';

  async function updatePet(change: Partial<PetPreferences>) {
    if (!client.updatePetPreferences) { setPetError('Pet settings are read only in this preview.'); return; }
    const patch = { ...change, ...(change.position ? {position:clampPosition(change.position)} : {}) };
    setPetError('');
    try { const stored = await client.updatePetPreferences(patch); setPreferences(stored); }
    catch { setPetError('Could not save your pet preferences. Try again.'); }
  }

  function moveTo(nextPosition: Position, persist = false) {
    const next = clampPosition(nextPosition);
    setPosition(next);
    positionRef.current = next;
    if (persist) void updatePet({ position: next });
  }

  function onPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isTrusted || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, moved: false };
    draggedClickRef.current = false;
  }

  function onPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId || event.buttons === 0) return;
    dragRef.current.moved = true;
    draggedClickRef.current = true;
    moveTo({ x: event.clientX / Math.max(window.innerWidth, 1), y: event.clientY / Math.max(window.innerHeight, 1) });
  }

  function onPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId) return;
    const moved = dragRef.current.moved;
    dragRef.current = null;
    if (moved) void updatePet({ position: positionRef.current });
  }

  function onWidgetKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!event.isTrusted) return;
    const delta = 18;
    const steps: Record<string, Position> = {
      ArrowLeft: { x: position.x - delta / window.innerWidth, y: position.y },
      ArrowRight: { x: position.x + delta / window.innerWidth, y: position.y },
      ArrowUp: { x: position.x, y: position.y - delta / window.innerHeight },
      ArrowDown: { x: position.x, y: position.y + delta / window.innerHeight },
    };
    if (event.key in steps) { event.preventDefault(); moveTo(steps[event.key], true); }
  }

  const todayWh = summary?.today.estimatedWh;
  return <div className="companion-root" data-theme={isDark ? 'dark' : 'light'} ref={rootRef}
    style={{ left: `${position.x * window.innerWidth - 56}px`, top: `${position.y * window.innerHeight - 56}px` }}>
    <section id="companion-panel" ref={panelRef} className="companion-panel" aria-labelledby="companion-title" hidden={!open}>
      <header className="companion-head">
        <div className="companion-identity"><Pet preferences={preferences} status={summary?.generationStatus === 'generating' ? 'thinking' : status === 'paused' ? 'paused' : 'idle'} />
          <div><h2 id="companion-title">{preferences.name} says hi!</h2><p><span className="companion-dot" aria-hidden="true" />{statusLabel}</p></div>
        </div>
        <button className="companion-close" type="button" aria-label="Close companion panel" onClick={() => { setOpen(false); widgetRef.current?.focus(); }}>×</button>
      </header>
      <nav className="surface-nav" aria-label="Companion views">{['session', 'settings', 'method'].map(item => <button key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
      {summary?.demo && !presentationBuild && <p className="companion-note"><strong>Demo — simulated activity</strong></p>}
      {view === 'session' && summary && <EnergyView sendPreview={presentationBuild} label={summary.demo && !presentationBuild ? 'Demo · This session' : 'This session'} energy={summary.session} attempts={attempts} trail/>}
      {view === 'settings' && <SettingsView settings={settings} client={client} preferences={preferences}/>}
      {view === 'method' && <MethodView summary={summary}/>}
      <div className="surface-nav"><ObservationControl client={client} settings={settings} demo={summary?.demo && !presentationBuild} onSetup={()=>setView('settings')}/></div>
      <p id="companion-pause-note" className="companion-note">{presentationBuild ? 'Illustrative estimate · Send actions × 0.3 Wh. Completion is not verified. Build 3.' : summary?.demo ? 'Simulated figures. Your real chats are not counted.' : 'Observation preferences sync across tabs. Live accounting is unavailable.'}</p>
      {view==='session' && sessionActions && <details className="companion-details"><summary>Session controls</summary>{sessionActions}</details>}
      {error && <p role="alert">Connection unavailable. Previous totals are retained. <button onClick={refresh}>Try again</button></p>}
      {petError && <p role="alert">{petError}</p>}
      <details className="companion-details">
        <summary>Make your pet yours ♡</summary>
        <div className="companion-form">
          <label htmlFor="sprout-pet-name">Pet name</label>
          <input id="sprout-pet-name" maxLength={16} value={nameDraft} onChange={event => setNameDraft(event.target.value)} onBlur={event => {if(event.isTrusted)void updatePet({name:nameDraft});}} />
          <label htmlFor="sprout-pet-coat">Coat color</label>
          <select id="sprout-pet-coat" value={preferences.coat} onChange={event => {if(event.isTrusted)void updatePet({ coat: event.target.value as PetPreferences['coat'] });}}>{coats.map(coat => <option key={coat.value} value={coat.value}>{coat.label}</option>)}</select>
          <p className="companion-note">{presentationBuild ? 'Pet name saves when you leave the field. Appearance choices stay in memory for this presentation.' : 'Pet name saves when you leave the field. In the extension, your pet’s look is saved on this device and shared across ChatGPT tabs.'}</p>
        </div>
      </details>
      <ExportReport summary={summary} attempts={attempts} presentation={presentationBuild} disabled={loading || !!error}/>
      <footer className="companion-foot"><span>Today <strong>{todayWh === null || todayWh === undefined ? '—' : `${displayWh(todayWh)} Wh`}</strong></span><span>Energy figures are estimates</span></footer>
    </section>
    <button ref={widgetRef} className="companion-widget" type="button"
      aria-label={`${preferences.name} companion. Click to open its panel, drag to move. Use arrow keys to move when focused.`}
      aria-controls="companion-panel" aria-expanded={open} title="Click for Posie; drag to move"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp} onKeyDown={onWidgetKeyDown}
      onClick={() => { if (draggedClickRef.current) { draggedClickRef.current = false; return; } setOpen(value => !value); }}>
      <Pet preferences={preferences} className="widget-pet" status={summary?.generationStatus === 'generating' ? 'thinking' : status === 'paused' ? 'paused' : 'idle'} />
      {!preferences.quietMode && <span className="companion-reading"><strong>{summary?.demo && !presentationBuild ? 'Demo · ' : ''}{displayWh(value)} Wh</strong></span>}
    </button>
  </div>;
}

export function companionStyles(): string { return styles + energyStyles; }
