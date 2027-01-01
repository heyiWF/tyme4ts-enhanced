// Keep the native input as the single value for typing, validation and calendar updates.
// Only the three visible rows of the drum are drawn, even for the 1000–9998 range.
export function mountYearReel(input) {
  const host = document.createElement('span');
  host.className = 'year-reel';
  input.before(host);
  const drum = document.createElement('span');
  drum.className = 'year-drum';
  drum.setAttribute('aria-hidden', 'true');
  const rows = Array.from({length: 3}, () => document.createElement('span'));
  drum.append(...rows);
  host.append(input, drum);
  input.inputMode = 'numeric';
  input.title = '上下拖动或滚动切换年份，点击输入，回车确认';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(+input.min, Math.min(+input.max, value));
  let saved, position, drag, frame;
  function year() {
    if (input.value && input.validity.valid) return input.valueAsNumber;
    return saved ?? clamp(input.valueAsNumber || new Date().getFullYear());
  }
  const editable = () => !input.disabled && !input.readOnly;

  function draw(value) {
    position = value;
    const middle = Math.round(value);
    host.classList.add('rolling');
    rows.forEach((row, index) => {
      const n = middle + index - 1;
      const offset = n - value;
      const text = n === clamp(n) ? String(n) : '';
      if (row.textContent !== text) row.textContent = text;
      row.style.transform = `translateY(${offset * 100}%) rotateX(${-offset * 55}deg)`;
    });
  }

  function stop() {
    cancelAnimationFrame(frame);
    position = undefined;
    host.classList.remove('rolling');
  }

  function settle(value) {
    const target = clamp(Math.round(value));
    const from = position ?? year();
    stop();
    if (target !== input.valueAsNumber) {
      saved = target;
      input.value = target;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      input.dispatchEvent(new Event('change', {bubbles: true}));
    }
    if (reduced.matches || from === target) return;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 210));
      if (t === 1 || input.valueAsNumber !== target || !input.isConnected) return stop();
      draw(target + (from - target) * (1 - t) ** 3);
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }

  input.addEventListener('focus', () => {
    saved = year();
    input.select();
  });
  input.addEventListener('input', stop);
  input.addEventListener('change', () => {
    // Restore an incomplete edit before the page's own change handler reads it.
    if (input.value && input.validity.valid) saved = input.valueAsNumber;
    else if (saved != null) {
      input.value = saved;
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }
  }, true);
  input.addEventListener('keydown', event => {
    if (!editable() || event.isComposing) return;
    if (event.key === 'Escape' && input.valueAsNumber !== saved) {
      event.preventDefault();
      settle(saved);
      input.select();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (input.reportValidity()) input.blur();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      settle(year() + (event.key === 'ArrowUp' ? 1 : -1));
    }
  });

  // A wheel notch changes one year. Accumulate the small deltas of a trackpad.
  let delta = 0, lastWheel = 0;
  input.addEventListener('wheel', event => {
    if (!editable() || drag || event.ctrlKey || event.shiftKey || !event.deltaY) return;
    event.preventDefault();
    if (event.timeStamp - lastWheel > 160 || delta * event.deltaY < 0) delta = 0;
    lastWheel = event.timeStamp;
    delta += event.deltaMode ? Math.sign(event.deltaY) * 48 : event.deltaY;
    if (Math.abs(delta) < 48) return;
    settle(year() + Math.sign(delta));
    delta = 0;
  }, {passive: false});

  input.addEventListener('pointerdown', event => {
    if (!editable() || !event.isPrimary || event.button !== 0) return;
    stop();
    const focus = document.activeElement !== input;
    if (focus) event.preventDefault();
    drag = {id: event.pointerId, y: event.clientY, start: year(), focus};
    input.setPointerCapture(event.pointerId);
  });
  input.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const distance = drag.y - event.clientY;
    if (position == null && Math.abs(distance) < 5) return;
    const value = clamp(drag.start + distance / 36);
    draw(reduced.matches ? Math.round(value) : value);
  });
  input.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    if (position != null) settle(position);
    else if (drag.focus) input.focus({preventScroll: true});
    drag = null;
  });
  input.addEventListener('lostpointercapture', event => {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    stop();
  });
}
