import {iso, pad, solar, lunarLabel} from './almanac-tools.mjs?v=quick-glass-2';
import {mountYearReel} from './year-reel.mjs';

function showValue(input) {
  const wrapper = input.closest('.pick-wrap');
  if (wrapper) wrapper.dataset.value = input.value;
}

export function setField(input, value) {
  input.value = value;
  showValue(input);
}

// Keep the input editable by keyboard and expose its native value and validity to forms.
export function initPickers(today, {renderTime, renderMonthChoice} = {}) {
  document.querySelectorAll('input[data-year]').forEach(mountYearReel);
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'picker';
  dialog.setAttribute('aria-label','日期与时间选择');
  document.body.append(dialog);
  let input, disposePicker;
  const clearPicker = () => {
    disposePicker?.();
    disposePicker = undefined;
  };
  const icon = d => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const close = () => dialog.close();
  const commit = value => {
    const previous = input.value;
    input.value = value;
    if (!input.validity.valid) { input.value = previous; return; }
    close();
    for (const name of ['input','change']) input.dispatchEvent(new Event(name,{bubbles:true}));
  };
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', async () => {
    // Keep the rendered month or time controls in place through the exit transition.
    if (dialog.open) return;
    const dispose = disposePicker;
    const animations = dialog.getAnimations?.() ?? [];
    await Promise.allSettled(animations.map(animation => animation.finished));
    if (!dialog.open && dispose === disposePicker) clearPicker();
  });
  function timePicker() {
    const title = (input.id.endsWith('start') ? '上班时间' : '下班时间') + ' · 北京时间';
    const value = input.value || '00:00';
    const dispose = renderTime?.(dialog, {title, value, cancel: close, commit});
    if (dispose) return dispose;
    const [h,m] = value.split(':');
    const list = (n,val) => Array.from({length:n},(_,i)=>`<option ${pad(i)===val?'selected':''}>${pad(i)}</option>`).join('');
    dialog.innerHTML = `<div><h3>${title}</h3><div class="pick-time">
      <select aria-label="小时">${list(24,h)}</select> 时 <select aria-label="分钟">${list(60,m)}</select> 分</div>
      <div class="pick-actions"><button>取消</button><button class="solid">确定</button></div></div>`;
    dialog.querySelector('button').onclick = close;
    dialog.querySelector('.solid').onclick = () => commit([...dialog.querySelectorAll('select')].map(el=>el.value).join(':'));
  }

  function datePicker() {
    const min = input.min || '1000-01-01', max = input.max || '9998-12-31';
    const start = input.value && input.value >= min && input.value <= max ? input.value : today();
    let [year,month] = start.split('-').map(Number);
    dialog.innerHTML = `<div><div class="pick-head"><button class="step-arrow" aria-label="上个月">${icon('m15 6-6 6 6 6')}</button>
      <input type="number" aria-label="选择年份" min="${min.slice(0,4)}" max="${max.slice(0,4)}">
      <div class="glass-choice picker-month"><select aria-label="选择月份">${Array.from({length:12},(_,i)=>`<option value="${i+1}">${i+1} 月</option>`).join('')}</select></div>
      <button class="step-arrow" aria-label="下个月">${icon('m9 6 6 6-6 6')}</button></div><div class="picker-grid"></div>
      <div class="pick-actions"><button>取消</button><button class="solid">今天</button></div></div>`;
    const [prev,next,cancel,now] = dialog.querySelectorAll('button');
    const y = dialog.querySelector('input'), m = dialog.querySelector('select'), grid = dialog.querySelector('.picker-grid');
    let monthChoice;
    function draw() {
      y.value = year;
      m.value = month;
      monthChoice?.update();
      const prefix = year + '-' + pad(month);
      prev.disabled = prefix <= min.slice(0,7);
      next.disabled = prefix >= max.slice(0,7);
      const first = solar(prefix+'-01');
      const days = first.getSolarMonth().getDays().map(day => {
        const date = iso(day), lunar = day.getLunarDay();
        const label = day.getTermDay().getDayIndex()===0 ? day.getTerm().getName() :
          lunar.getDay()===1 ? lunar.getLunarMonth().getName() : lunar.getName();
        return `<button data-pick="${date}" aria-label="${date} ${lunarLabel(lunar)}"
          ${date===input.value?'aria-current="date"':''} ${date===today()?'class="now"':''} ${date<min||date>max?'disabled':''}>
          ${day.getDay()}<small>${label}</small></button>`;
      });
      grid.innerHTML = [...'日一二三四五六'].map(w=>'<b>'+w+'</b>').join('') +
        '<i></i>'.repeat(first.getWeek().getIndex()) + days.join('');
    }
    y.onchange = m.onchange = () => {
      if (!y.value || !y.validity.valid) { y.value = year; return; }
      year = +y.value;
      month = +m.value;
      draw();
    };
    prev.onclick = () => { if (--month === 0) { month = 12; year--; } draw(); };
    next.onclick = () => { if (++month === 13) { month = 1; year++; } draw(); };
    cancel.onclick = close;
    now.onclick = () => commit(today());
    grid.onclick = e => {
      const date = e.target.closest('button')?.dataset.pick;
      if (date) commit(date);
    };
    draw();
    mountYearReel(y);
    monthChoice = renderMonthChoice?.(m);
    return monthChoice?.dispose;
  }

  for (const field of document.querySelectorAll('input[type=date],input[type=time]')) {
    const wrap = document.createElement('span'), button = document.createElement('button');
    wrap.className = 'pick-wrap';
    button.type = 'button';
    button.className = 'open-picker';
    const date = field.type === 'date';
    button.setAttribute('aria-label', date ? '打开日期选择器' : '选择' + field.getAttribute('aria-label'));
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = icon(date?'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H10M14 14H16M8 17H10':'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M12 6V12L16 14');
    field.before(wrap);
    wrap.append(field,button);
    showValue(field);
    field.addEventListener('input', () => showValue(field));
    field.addEventListener('change', () => showValue(field));
    // The whole time field opens the reel. Tab still allows direct typing.
    if (!date) field.addEventListener('click', e => {
      e.preventDefault();
      button.click();
    });
    button.onclick = e => {
      e.preventDefault();
      if (field.disabled || dialog.open) return;
      clearPicker();
      input = field;
      dialog.classList.toggle('picker-date', date);
      disposePicker = date ? datePicker() : timePicker();
      dialog.showModal();
      dialog.querySelector('[aria-current=date]')?.focus();
    };
  }
}
