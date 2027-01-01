import { useEffect, useRef } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GLOW, GLOW_SMALL, LIGHT } from './vendor/liquid-glass/engine';
import { GlassDateReel } from './vendor/liquid-glass/glass-date-reel';
import { GlassLayer } from './vendor/liquid-glass/glass-layer';
import { GlassLens } from './vendor/liquid-glass/glass-lens';
import { GlassSelect } from './vendor/liquid-glass/glass-select';
import { GlassSlideToConfirm } from './vendor/liquid-glass/glass-slide-to-confirm';
import { pullPage, sweepFrom, sweepPage } from './vendor/liquid-glass/glass-sweep';

type Change = () => void;
type TimeProps = { title: string; value: string; cancel: Change; commit: (time: string) => void };

function WorkTime({ title, value, cancel, commit }: TimeProps) {
  const readTime = useRef<() => string | null>(null);
  const save = () => {
    const time = readTime.current?.();
    if (time) commit(time);
  };
  return <div className="work-time" onKeyDown={e => {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); save(); }
  }}>
    <h3>{title}</h3>
    <div className="reel-frame">
      <GlassDateReel mode="time" aria-label={title} locale="zh-CN" hourCycle={24} minuteStep={1}
        className="time-reel" defaultValue={value} readTime={readTime}
        intro={!matchMedia('(prefers-reduced-motion: reduce)').matches}/>
    </div>
    <div className="pick-actions">
      <button type="button" data-glass-host="" onClick={cancel}>取消<GlassLayer /></button>
      <button type="button" data-glass-host="" className="solid" onClick={save}>确定<GlassLayer material="tinted" /></button>
    </div>
  </div>;
}

function renderTime(dialog: HTMLDialogElement, props: TimeProps) {
  const root = createRoot(dialog);
  // The native modal needs its focus targets in place before showModal().
  flushSync(() => root.render(<WorkTime {...props}/>));
  return () => root.unmount();
}

// A shared reflection for repeated controls and cards, without a canvas per row.
function trackReflection(main: HTMLElement) {
  const motion = matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
  let frame = 0;
  let lit: HTMLElement | null = null;
  function clear() {
    cancelAnimationFrame(frame);
    lit?.style.removeProperty('--glint-at');
    lit = null;
  }
  main.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const surface = (event.target as Element).closest<HTMLElement>(
        '.region, .cats label, .choices label, .pick label, .comparisons article, .year-grid article, .stats .s, .side-card, .hero-main'
      );
      if (lit !== surface) clear();
      if (!surface) return;
      lit = surface;
      const rect = surface.getBoundingClientRect();
      surface.style.setProperty('--glint-at', (event.clientX - rect.left) + 'px ' + (event.clientY - rect.top) + 'px');
    });
  }, {passive: true});
  main.addEventListener('pointerleave', clear);
  motion.addEventListener('change', clear);
}

function Explore({ enter }: { enter: Change }) {
  const track = useRef<HTMLDivElement>(null);
  // 4.x marks the slide's root with `data-glass-value` and keeps the thumb input inside it.
  const slider = () => track.current!.querySelector<HTMLElement>('[data-glass-value], [role=slider]')!;
  useEffect(() => pullPage(slider(), 'center'), []);

  const confirm = () => new Promise<void>(resolve => {
    // Hold the pending disc until the sweep actually reveals the calendar.
    const change = () => { enter(); resolve(); };
    if (!sweepPage({ ...sweepFrom(slider(), 'center'), work: Promise.resolve(), change,
      tune: { gather: 680, snap: 320 } })) change();
  });
  return <div ref={track}>
    <GlassSlideToConfirm size="xl" fill={false} mirror onConfirm={confirm}
      pendingLabel="正在打开" successLabel="已打开" errorLabel="滑动重试">
      滑动查看黄历
    </GlassSlideToConfirm>
  </div>;
}

// Keep the native field for form validation, saved filters and the non-JS fallback.
function Choice({ field }: { field: HTMLSelectElement }) {
  const label = field.labels?.[0];
  useEffect(() => {
    field.hidden = true;
    const focus = () => field.parentElement?.querySelector<HTMLButtonElement>('[role=combobox]')?.focus();
    label?.addEventListener('click', focus);
    return () => {
      field.hidden = false;
      label?.removeEventListener('click', focus);
    };
  }, [field, label]);
  return <GlassSelect className="wiki-select" tempo="quick" label={label?.textContent ?? field.getAttribute('aria-label')}
    value={field.value} disabled={field.disabled}
    options={Array.from(field.options, o => ({value: o.value, label: o.text, disabled: o.disabled}))}
    onValueChange={value => {
      if (value === null || field.value === value) return;
      field.value = value;
      field.dispatchEvent(new Event('input', {bubbles: true}));
      field.dispatchEvent(new Event('change', {bubbles: true}));
    }}/>;
}

function renderMonthChoice(field: HTMLSelectElement) {
  const host = field.parentElement!.appendChild(document.createElement('div'));
  const root = createRoot(host);
  const update = () => root.render(<Choice field={field}/>);
  update();
  return { update, dispose() { root.unmount(); host.remove(); } };
}

// Every action button gets a layer of its own: persistent ones and the ones the page
// rebuilds (the picker dialog, browse results, the 太岁 rows, the date/time field
// buttons, the field reference's copy buttons). Calendar cells, month-grid buttons and
// the search-filtered region/festival cards keep the lightweight CSS material.
const ACTIONS = [
  '#theme',
  'main :is(.bar,.tool-row,.searchbar,.ics-pager) > button:not(.text-link,.open-picker)',
  '#browse-detail > button.solid',
  '.year-reel',
  '.picker .pick-head > button',
  '.picker .pick-actions > button',
  '.open-picker',
  '.api-copy',
].join(', ');

export function mountGlass(enter: Change) {
  // The demo's full press flash can turn a blue action cyan behind white text.
  // Keep the spring motion, but cap the light even on repeated presses.
  GLOW.amount = GLOW_SMALL.amount = .18;
  GLOW.stack = GLOW_SMALL.stack = 1;
  LIGHT.strength = LIGHT.strengthDark = .07;
  trackReflection(document.querySelector('main')!);
  const nav = document.querySelector<HTMLElement>('nav.tabs')!;
  const themeButton = document.getElementById('theme')!;
  const root = createRoot(document.getElementById('explore')!);
  const choices = [...document.querySelectorAll<HTMLSelectElement>('main .glass-choice select')];
  // Only the three summary cards need a refracting surface. Repeated rows use CSS frost.
  const summaries = [...document.querySelectorAll<HTMLElement>('.hero-main, .hero-side .side-card')];
  const layerHost = document.body.appendChild(document.createElement('div'));
  layerHost.hidden = true;
  const layerRoot = createRoot(layerHost);
  const layers = new Map<HTMLElement, string>();
  let serial = 0;
  function drawLayers() {
    layerRoot.render(<>
      {[...layers].map(([host, key]) => createPortal(
        host.matches('.year-reel')
          ? <GlassLayer surface="frosted" swell={false} />
          : <GlassLayer material={host.matches('.solid, .shortcuts button:first-child') ? 'tinted' : 'clear'} />,
        host, key
      ))}
    </>);
  }
  function scan() {
    const found = new Set(document.querySelectorAll<HTMLElement>(ACTIONS));
    let changed = false;
    for (const button of layers.keys()) {
      if (!found.has(button) || !button.isConnected) { layers.delete(button); changed = true; }
    }
    for (const button of found) {
      if (layers.has(button) || button.hasAttribute('data-glass-host')) continue;
      button.dataset.glassHost = '';
      layers.set(button, 'action-' + (++serial));
      changed = true;
    }
    if (changed) drawLayers();
  }
  let pending = 0;
  function watch(records: MutationRecord[]) {
    if (pending) return;
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (target?.closest('.year-drum')) continue;
      if (target?.closest('main, .picker')) { pending = requestAnimationFrame(() => { pending = 0; scan(); }); return; }
    }
  }
  let previousChoices: string[];
  function update() {
    previousChoices = choices.map(field => field.value);
    const page = nav.querySelector<HTMLElement>('[aria-selected=true]')!.dataset.page!;
    root.render(<>
      {document.documentElement.classList.contains('home') && <Explore enter={enter}/>}
      {createPortal(<GlassLens value={page}/>, nav, 'tabs')}
      {summaries.map((card, index) => createPortal(
        <span className="card-pane" data-glass-host="" aria-hidden="true">
          <GlassLayer surface="frosted" look={{amount: .45}} swell={false} except=".hero-main, .side-card"/>
        </span>, card, 'summary-' + index
      ))}
      {choices.map(field => createPortal(<Choice field={field}/>, field.parentElement!, field.id))}
    </>);
  }
  // A single action may change several values (e.g. linked editions, a month
  // jump or a saved filter). Lunar month/day lists can change at the same value.
  function syncChoices() {
    if (choices.some((field, i) => field.value !== previousChoices[i])) update();
  }
  update();
  scan();
  new MutationObserver(watch).observe(document.body, {childList: true, subtree: true});
  const options = new MutationObserver(update);
  for (const field of choices) {
    options.observe(field, {childList: true, subtree: true, attributeFilter: ['disabled', 'selected']});
  }
  document.addEventListener('change', syncChoices);
  document.addEventListener('click', syncChoices);
  return {
    update, syncChoices, renderTime, renderMonthChoice,
    theme(change: Change) {
      const start = sweepFrom(themeButton, 'center');
      if (!sweepPage({...start, work: Promise.resolve(), change, under: null,
        tune: {gather: 160, snap: 160, hold: 0.3, strike: 0.6, beat: 0}})) change();
    },
  };
}
