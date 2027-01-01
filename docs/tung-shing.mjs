import {DayAlmanac, LunarYear, LunarDay, MasterSungCalendar, HolidayCalendar} from './tyme.mjs';
import {versions, animals, pad, iso, solar, week, activities, matchActivity, goodDays, hourDetails,
  birthdays, taiSui, worshipYear, lunarLabel} from './almanac-tools.mjs?v=hour-policy';
import {mansionIcon, radar, termIcon, zodiacIcon} from './almanac-art.mjs';
import {initPickers, setField} from './pickers.mjs?v=year-reel';

const options = entries => entries.map(([value,name]) => `<option value="${value}">${name}</option>`).join('');
const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const jump = date => `<button class="text-link" data-day="${date}">${date}</button>`;
const tag = (label, tone='jade') => `<span class="tag tone-${tone}">${label}</span>`;
const store = (key,val) => { try { localStorage.setItem('tyme.' + key,val); } catch {} };
const restore = key => { try { return localStorage.getItem('tyme.' + key); } catch { return null; } };

export function initTools({$, esc, todayStr, selected, regionName, renderMonth, renderCalendars, selectDay, render, serialize, refreshExport, transitionTheme, renderTime, renderMonthChoice}) {
  const year = +todayStr().slice(0,4);
  let sung = MasterSungCalendar.getBuiltin(), reading;
  const mode = () => $('edition').value;
  const source = (key = mode()) => key === 'mastersung' ? sung : key;
  function download(title, rows) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([serialize(title, rows)], {type:'text/calendar;charset=utf-8'}));
    link.download = title + '.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }

  function theme(value) {
    document.documentElement.dataset.theme = value;
    $('theme').title = value === 'dark' ? '切换为浅色' : '切换为深色';
    $('theme').setAttribute('aria-pressed', String(value === 'dark'));
  }
  theme(document.documentElement.dataset.theme || 'light');
  $('theme').onclick = () => transitionTheme(() => {
    theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    store('theme', document.documentElement.dataset.theme);
  });

  function go(id) {
    const target = $(id), page = target.closest('section[id^=page-]');
    if (target.tagName === 'DETAILS') target.open = true;
    const hash = 'tab-' + page.id.slice(5);
    if (location.hash !== '#' + hash) location.hash = hash;
    requestAnimationFrame(() => requestAnimationFrame(() => target.scrollIntoView({block:'start', behavior:'instant'})));
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.day) {
      $('good-days').open = false;
      selectDay(button.dataset.day);
      go('page-almanac');
    }
    if (button.dataset.tool) {
      if (button.dataset.tool === 'perpetual') browse(selected());
      go(button.dataset.tool);
    }
  });

  for (const select of document.querySelectorAll('.edition')) {
    select.innerHTML = options(Object.entries(versions));
    const saved = restore('edition');
    if (Object.hasOwn(versions, saved)) select.value = saved;
    select.onchange = () => chooseVersion(select.value);
  }
  const hourPolicy = $('hour-policy');
  const savedHours = restore('hour-policy');
  if ([...hourPolicy.options].some(o => o.value === savedHours)) hourPolicy.value = savedHours;
  hourPolicy.onchange = () => {
    store('hour-policy', hourPolicy.value);
    render();
  };
  function chooseVersion(value) {
    $('edition').value = $('ics-edition').value = value;
    store('edition',value);
    comparisons.clear();
    render();
    refreshExport();
    if ($('good-days').open) runQuery();
    else resetMatches();
  }
  function installData(input) {
    const dates = input.getDates();
    if (!dates.length) throw new Error('逐日表为空');
    sung = input;
    const counts = new Map();
    dates.forEach(d => counts.set(d.slice(0,4), (counts.get(d.slice(0,4)) || 0)+1));
    const complete = [], partial = [];
    for (const [y,n] of counts) {
      if (n !== (new Date(Date.UTC(+y,1,29)).getUTCMonth() === 1 ? 366 : 365)) partial.push(y + ' 年 ' + n + ' 天');
      else if (complete.length && complete.at(-1)[1] === +y-1) complete.at(-1)[1] = +y;
      else complete.push([+y,+y]);
    }
    const full = complete.map(([a,b]) => (a === b ? a : a + '–' + b) + ' 年完整');
    const builtin = sung === MasterSungCalendar.getBuiltin();
    $('sung-reset').hidden = builtin;
    $('sung-status').textContent = (builtin ? '内置实录' : '自定义实录') + ' · 共 ' + dates.length + ' 天 · ' + [...full,...partial].join(' / ');
  }
  installData(sung);
  $('sung-reset').onclick = () => {
    installData(MasterSungCalendar.getBuiltin());
    chooseVersion('mastersung');
  };
  $('sung-import').onclick = () => $('sung-file').click();
  $('sung-file').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      installData(new MasterSungCalendar(JSON.parse(await file.text())));
      chooseVersion('mastersung');
    } catch (error) { $('sung-status').textContent = '导入失败，保留原表。' + error.message; }
    e.target.value = '';
  };

  function renderDay(a, chip) {
    const sc = a.getSixtyCycleDay(), lunar = a.getLunarDay(), day = a.getSolarDay();
    const animal = lunar.getLunarMonth().getLunarYear().getSixtyCycle().getEarthBranch().getZodiac();
    const star = sc.getTwentyEightStar(), term = day.getTerm();
    $('animal').innerHTML = zodiacIcon(animal.getName()) + animal.getName() + '年';
    $('season').innerHTML = termIcon(term.getName());
    $('mansion').innerHTML = mansionIcon(star) + `<div><b>${star.getName()}${star.getSevenStar().getName()}${star.getAnimal().getName()}</b>
      <small>二十八宿 · ${({东:'东方青龙',北:'北方玄武',西:'西方白虎',南:'南方朱雀'})[star.getZone().getName()]} · ${star.getLuck().getName()}</small></div>`;
    $('folk-day').textContent = '随黄历日期 · ' + iso(day);
    const edition = mode();
    reading = a.getTungShing(source());
    $('sung-panel').hidden = edition !== 'mastersung';
    $('sung-link').href = 'https://www.mastersung.com/almanac/index?date=' + [day.getYear(),day.getMonth(),day.getDay()].join('-');
    $('edition-name').textContent = versions[edition];
    $('yi').innerHTML = reading?.recommends.map(chip).join('') || chip(reading ? '未列' : '—');
    $('ji').innerHTML = reading?.avoids.map(chip).join('') || chip(reading ? '未列' : '—');
    $('advice-note').textContent = reading ? [reading.grade, reading.caution, reading.note, ...(reading.discrepancies || [])].filter(Boolean).join(' · ') : '当前逐日表未收录这一天。可导入数据或查看官网。';
    $('duty').textContent = '建除 · ' + sc.getDuty().getName() + '日　' + (reading?.reason || '未以其他版本补算');
    $('variants').innerHTML = Object.entries(versions).map(([key,label]) => {
      const item = key === edition ? reading : a.getTungShing(source(key));
      return `<div><b>${label}</b>${item ? '　宜 ' + esc(item.recommends.join('、') || '未列') + '<br>忌 ' +
        esc(item.avoids.join('、') || '未列') + (item.caution ? ' · ' + esc(item.caution) : '') : '　无记录'}</div>`;
    }).join('');
    const gods = reading?.goodGods ? reading : a.getTungShing();
    $('gods').innerHTML = ['good','bad'].map(k => `<div class="god-cloud"><strong>${k === 'good' ? '吉神' : '凶神'}</strong>${gods[k+'Gods'].map(g => tag(esc(g),k==='good'?'jade':'red')).join('') || '—'}</div>`).join('')
      + `<div class="note">${edition === 'cnlunar' ? '协纪神煞' : 'Tyme 神煞'} · ${gods.goodGods.length} 吉 / ${gods.badGods.length} 凶</div>`;
    const dirs = reading?.directions;
    $('pos-method').textContent = edition === 'mastersung' ? '宋韶光日页' : '日干所定';
    $('compass').innerHTML = radar(dirs || {});
    const labels = {wealth:'财神', joy:'喜神', fortune:'福神', noble:'贵神', yang:'阳贵', yin:'阴贵'};
    $('pos').innerHTML = dirs ? Object.entries(labels).filter(([key]) => key in dirs).map(([key,name]) =>
      `<div><span>${name}</span><b>${esc(dirs[key] || '未列')}</b></div>`).join('') : '无记录';
    const policy = hourPolicy.value, estimated = policy !== 'edition';
    $('hours-method').textContent = estimated ? '独立推演' : edition === 'mastersung' ? '官网吉时' : edition === 'cnlunar' ? '协纪时表' : '黄道兼吉神';
    const rows = hourDetails(a,reading,policy);
    $('hours').innerHTML = rows.map(h => `<div class="hour ${h.grade === '吉' ? 'j' : h.grade === '凶' ? 'x' : ''}">
      <div class="n">${h.name}</div><div class="g">${h.grade}</div><div class="m">${h.time.slice(0,2)}时</div></div>`).join('');
    const stretches = [];
    for (const h of rows) {
      if (h.grade !== '吉') continue;
      const [from,until] = h.time.split('–');
      const last = stretches.at(-1);
      if (last && parseInt(last.until) + 1 === parseInt(from)) last.until = until;
      else stretches.push({from,until});
    }
    const estimateNote = policy === 'fengshui' ? '按正午定年月柱。2027 年纸历有三天与推演不同。'
      : '交节日兼查首时和当日年月柱，吉时由实录归纳，中、凶为推演分类。';
    $('hours-note').textContent = reading || estimated ? '吉时段　' + (stretches.map(t => (t.from==='23:00'?'前日 ':'') + t.from+'–'+t.until).join('　') || '未列')
      + (estimated ? '。' + estimateNote + '只影响此处与逐时明细。' : edition==='mastersung' ? '。未列时辰不判凶。' : edition==='cnlunar' ? '。按日干支查时辰表。' : '。黄道兼贵、禄、合为吉，其余黄道为中，黑道为凶。') : '当日未收录';
    $('hour-detail').innerHTML = table(['时辰','北京时间','干支','纳音','冲煞','值神','神煞','吉凶','喜神','福神','财神'],
      rows.map(h => [h.name+'时',h.time,h.cycle,h.sound,h.clash,h.god,h.marks.join(' · ')||'—',tag(h.grade,h.grade==='吉'?'jade':h.grade==='凶'?'red':'gold'),h.joy,h.fortune,h.wealth]));
    renderCheck();
  }

  const actions = Object.keys(activities);
  const actionOptions = actions.map(k => [k,({赴任:'开工 / 赴任',开市:'开市 / 开张',提车:'提车（参考出行）'})[k] || k]);
  $('good-action').innerHTML = options(actionOptions);
  $('good-also').innerHTML = options([['','不限定'], ...actionOptions]);
  $('exclusions').innerHTML = animals.map(name => `<label><input type="checkbox" value="${name}">${zodiacIcon(name)}${name}</label>`).join('');
  let matches = [];
  const comparisons = new Map();
  function criteria() {
    return {from:$('good-from').value, to:$('good-to').value, actions:[$('good-action').value,$('good-also').value].filter(Boolean),
      excluded:[...$('exclusions').querySelectorAll('input:checked')].map(input=>input.value), weekends:$('weekends').checked};
  }
  function renderCheck() {
    const {actions,excluded} = criteria();
    $('day-check').textContent = selected() + '　' + [...new Set(actions)].map(k => k+' · '+matchActivity(reading,k)).join('　')
      + (reading && excluded.includes(reading.clash) ? '　冲'+reading.clash+'，已排除' : '');
  }
  function resetMatches() {
    matches = [];
    $('matches').replaceChildren();
    $('save-good').disabled = true;
    $('good-status').textContent = '当前版本为' + versions[mode()];
    renderCheck();
    displayComparison();
  }
  function period(month) {
    const day = solar(selected()), y = day.getYear(), m = pad(day.getMonth());
    setField($('good-from'), y + '-' + (month ? m : '01') + '-01');
    setField($('good-to'), y + '-' + (month ? m + '-' + day.getSolarMonth().getDays().at(-1).getDay() : '12-31'));
    resetMatches();
  }
  $('good-year').onclick = () => period(false);
  $('good-month').onclick = () => period(true);
  $('combos').onclick = e => {
    if (e.target.tagName !== 'BUTTON') return;
    [$('good-action').value,$('good-also').value] = e.target.textContent.split('＋');
    runQuery();
  };
  $('good-form').oninput = resetMatches;
  $('good-form').onsubmit = e => { e.preventDefault(); runQuery(); };
  function displayComparison() {
    $('pin-days').disabled = $('clear-compare').disabled = !comparisons.size;
    $('clear-compare').querySelector('span').textContent = '清空对比（' + comparisons.size + '/3）';
    $('compare').innerHTML = [...comparisons.values()].map(({date,reading:r,lunar}) =>
      `<article><button data-remove="${date}" aria-label="取消对比 ${date}">×</button>${jump(date)}　${lunar}
        <p>冲${r.clash} · 吉时 ${r.luckyHours.join('、') || '未列'}</p>${r.discrepancies?.length ? '<p>' + esc(r.discrepancies.join(' · ')) + '</p>' : ''}<p>宜　${esc(r.recommends.join('、'))}</p>
        <p>忌　${esc(r.avoids.join('、') || '未列')}</p></article>`).join('');
    for (const input of $('matches').querySelectorAll('input')) {
      input.checked = comparisons.has(input.value);
      input.disabled = !input.checked && comparisons.size === 3;
    }
  }
  $('compare').onclick = e => {
    comparisons.delete(e.target.dataset.remove);
    displayComparison();
  };
  $('matches').onchange = e => {
    const date = e.target.value;
    if (e.target.checked) comparisons.set(date,matches.find(r=>r.date===date));
    else comparisons.delete(date);
    displayComparison();
  };
  function runQuery() {
    resetMatches();
    try {
      const filters = criteria(), {rows,missing,counts} = goodDays(filters,source());
      matches = rows;
      $('save-good').disabled = !rows.length;
      const totals = counts.length > 1 ? counts.map((n,i)=>filters.actions[i] + ' ' + n + ' 天').join('、') + '，同日 ' : '';
      $('good-status').textContent = `${versions[mode()]} · ${totals}${rows.length} 天` + (missing ? `，另缺 ${missing} 天记录` : '');
      $('matches').innerHTML = rows.length ? table(['对比','公历','星期','农历','入选依据','日冲','避冲后吉时'],
        rows.map(r=>[`<input type="checkbox" aria-label="对比 ${r.date}" value="${r.date}">`,jump(r.date),week(r.day),r.lunar,
          esc([...r.hits,...(r.reading.discrepancies || [])].join(' · ')),r.reading.clash,r.hours.join('、') || '无'])) : '<p>没有符合条件的日期，可更改事项或扩大日期范围。</p>';
      displayComparison();
    } catch (error) { $('good-status').textContent = error.message; }
  }
  $('save-good').onclick = () => download('吉日·'+criteria().actions.join('与'),matches.map(r => ({
    date:r.date,name:r.hits.join('、'),note:[versions[mode()], '冲'+r.reading.clash, '避冲后吉时 '+(r.hours.join('、')||'无'),
      ...(r.reading.discrepancies || [])].join(' · ')})));
  function filterParams() {
    const c = criteria();
    return new URLSearchParams({from:c.from,to:c.to,do:c.actions.join(','),avoid:c.excluded.join(''),weekend:+c.weekends,v:mode()});
  }
  function parseFilter(params) {
    const list = (params.get('do') || '').split(','), version = params.get('v');
    if (!actions.includes(list[0])) return null;
    return {actions:list.filter(a=>actions.includes(a)).slice(0,2), from:params.get('from'), to:params.get('to'),
      excluded:animals.filter(a=>(params.get('avoid') || '').includes(a)), weekends:params.get('weekend')==='1',
      version:Object.hasOwn(versions,version) ? version : mode()};
  }
  function applyFilter(c) {
    $('good-action').value = c.actions[0];
    $('good-also').value = c.actions[1] || '';
    setField($('good-from'),c.from);
    setField($('good-to'),c.to);
    $('weekends').checked = c.weekends;
    for (const input of $('exclusions').querySelectorAll('input')) input.checked = c.excluded.includes(input.value);
    go('good-days');
    if (c.version !== mode()) chooseVersion(c.version);
    else runQuery();
  }
  const validDate = d => { try { return iso(solar(d)) === d; } catch { return false; } };
  function saved(key,limit) {
    try {
      const list = JSON.parse(restore(key));
      return list.filter(v => typeof v === 'string' && v.length < 600).slice(0, limit);
    } catch { return []; }
  }
  const filters = saved('filters',5).filter(v => {
    const c = parseFilter(new URLSearchParams(v));
    return c && validDate(c.from) && validDate(c.to);
  });
  const candidates = saved('candidates',12).filter(validDate);
  function pinStatus(text) { $('pin-status').textContent = text; }
  function refreshPins() {
    $('pin-count').textContent = filters.length + ' 组 · ' + candidates.length + ' 天';
    const list = (id, items, label, apply) => {
      const container = $(id);
      container.replaceChildren();
      items.forEach((value,index) => {
        const entry = document.createElement('span'), use = document.createElement('button'), remove = document.createElement('button');
        use.textContent = label(value);
        use.onclick = () => apply(value);
        remove.textContent = '×';
        remove.setAttribute('aria-label','移除 ' + use.textContent);
        remove.onclick = () => { items.splice(index,1); persistPins('已移除'); };
        entry.append(use,remove);
        container.append(entry);
      });
    };
    list('filters',filters,value => {
      const c = parseFilter(new URLSearchParams(value));
      return [versions[c.version], c.actions.join('＋'), c.from + ' 至 ' + c.to, c.weekends && '周末',
        c.excluded.length && '避' + c.excluded.join('')].filter(Boolean).join(' · ');
    },value => applyFilter(parseFilter(new URLSearchParams(value))));
    list('candidates',candidates,d=>d,date => {
      if (comparisons.size >= 3 && !comparisons.has(date)) return pinStatus('最多对比三天，请先移除一个日期。');
      const a = DayAlmanac.fromSolarDay(solar(date)), reading = a.getTungShing(source());
      if (!reading) return pinStatus('当前版本未收录这一天。');
      comparisons.set(date,{date,reading,lunar:lunarLabel(a.getLunarDay())});
      displayComparison();
      pinStatus('已加入对比');
    });
  }
  function persistPins(message) {
    refreshPins();
    store('filters',JSON.stringify(filters));
    store('candidates',JSON.stringify(candidates));
    if (restore('filters') !== JSON.stringify(filters) || restore('candidates') !== JSON.stringify(candidates)) {
      pinStatus('浏览器存储不可用，仅本次打开有效。');
    } else pinStatus(message);
  }
  $('pin-filter').onclick = () => {
    if (!$('good-form').reportValidity()) return;
    const {from,to} = criteria(), value = filterParams().toString();
    if (!validDate(from) || !validDate(to) || to < from || solar(to).subtract(solar(from)) > 731) return pinStatus('请检查日期范围，最多 732 天。');
    if (filters.includes(value)) return pinStatus('已保存这组筛选。');
    if (filters.length >= 5) return pinStatus('已保存五组，请先移除一组。');
    filters.push(value);
    persistPins('已保存筛选');
  };
  $('pin-days').onclick = () => {
    const dates = [...comparisons.keys()].filter(d=>!candidates.includes(d));
    if (dates.length + candidates.length > 12) return pinStatus('超出 12 天上限，请先移除部分候选日期。');
    candidates.push(...dates);
    persistPins('已保存对比日期');
  };
  $('clear-compare').onclick = () => { comparisons.clear(); displayComparison(); };
  refreshPins();
  $('copy-filter').onclick = async () => {
    const url = new URL(location.href);
    url.hash = 'tab-almanac';
    url.search = filterParams();
    try { await navigator.clipboard.writeText(url.href); $('good-status').textContent = '已复制筛选链接'; }
    catch { $('good-status').textContent = url.href; }
  };

  // The browsing cursor is independent of the daily almanac.
  let cursor;
  $('browse-month').innerHTML = options(Array.from({length:12},(_,i)=>[i+1,(i+1)+' 月']));
  function browse(date) {
    if (!date || +date.slice(0,4) < 1000 || +date.slice(0,4) > 9998) return;
    if (date >= '1582-10-05' && date <= '1582-10-14') {
      date = '1582-10-15';
    }
    cursor = solar(date);
    const y = cursor.getYear(), m = cursor.getMonth();
    $('browse-year').value = y;
    $('browse-month').value = m;
    $('month-prev').disabled = y === 1000 && m === 1;
    $('month-next').disabled = y === 9998 && m === 12;
    $('browse-region').textContent = regionName() + ' · ' + y + ' 年 ' + m + ' 月';
    const a = DayAlmanac.fromSolarDay(cursor), term = cursor.getTermDay();
    const holiday = HolidayCalendar.of($('region').value).getHoliday(cursor);
    const notes = new Set(a.getFestivalNames());
    if (holiday) notes.add(holiday.getName() + (holiday.isWork()?'（班）':''));
    $('browse-detail').innerHTML = `<small>${date} · ${week(cursor)}</small><h2>${lunarLabel(a.getLunarDay())}</h2>
      <p>${a.getSixtyCycleDay().getSixtyCycle().getName()}日 · ${a.getDuty().getName()}日 · ${a.getClash().getName()}</p>
      <p>${term.getSolarTerm().getName()} · 第 ${term.getDayIndex()+1} 天</p>
      <p>${esc([...notes].join(' · ') || '无节日记录')}</p><button data-day="${date}" class="solid">打开当天黄历 →</button>`;
    renderMonth(a,'browse-table',browse);
    if (!$('year-grid').hidden) yearGrid();
    setField($('cdate'), date);
    renderCalendars();
  }
  function monthAt(y,m) {
    if (m < 1) { m=12; y--; }
    if (m > 12) { m=1; y++; }
    if (y < 1000 || y > 9998 || !Number.isInteger(y)) return;
    const last = solar(y+'-'+pad(m)+'-01').getSolarMonth().getDays().at(-1).getDay();
    browse(y+'-'+pad(m)+'-'+pad(Math.min(last,cursor.getDay())));
  }
  function yearGrid() {
    const y = cursor.getYear();
    $('year-grid').innerHTML = Array.from({length:12},(_,i)=>{
      const first = solar(y+'-'+pad(i+1)+'-01');
      const dates = first.getSolarMonth().getDays().map(day =>
        `<button data-browse="${iso(day)}" ${day.equals(cursor)?'aria-current="date"':''}>${day.getDay()}</button>`);
      return `<article><b>${i+1} 月</b><div>${[...'日一二三四五六'].map(w=>'<small>'+w+'</small>').join('')}
      ${'<i></i>'.repeat(first.getWeek().getIndex())}${dates.join('')}</div></article>`;
    }).join('');
  }
  $('year-grid').onclick = e => {
    if (!e.target.dataset.browse) return;
    $('show-year').click();
    browse(e.target.dataset.browse);
    $('perpetual').scrollIntoView();
  };
  $('show-year').onclick = () => {
    const grid = $('year-grid');
    grid.hidden = !grid.hidden;
    $('show-year').querySelector('span').textContent = grid.hidden ? '全年总览' : '收起全年';
    if (!grid.hidden) yearGrid();
  };
  $('month-prev').onclick = () => monthAt(cursor.getYear(),cursor.getMonth()-1);
  $('month-next').onclick = () => monthAt(cursor.getYear(),cursor.getMonth()+1);
  $('browse-year').onchange = $('browse-month').onchange = () => {
    if (!$('browse-year').value || !$('browse-year').reportValidity()) return;
    monthAt(+$('browse-year').value,+$('browse-month').value);
  };
  $('cdate').onchange = e => {
    if (e.target.validity.valid) browse(e.target.value);
    else setField(e.target,iso(cursor));
  };
  $('browse-today').onclick = () => browse(todayStr());
  $('region').addEventListener('change', () => browse(iso(cursor)));

  let birth, birthRows = [];
  const convert = $('convert-date');
  convert.min = iso(LunarDay.fromYmd(1899,1,1).getSolarDay());
  convert.max = iso(LunarDay.fromYmd(2101,1,1).getSolarDay().next(-1));
  function clearBirthdays() {
    birthRows = [];
    $('save-birth').disabled = true;
    $('birthday-list').replaceChildren();
  }
  function lunarOptions(month, day) {
    const input = $('lunar-year');
    if (!input.value || !input.reportValidity()) return;
    const months = LunarYear.fromYear(+input.value).getMonths();
    const chosen = months.find(m => m.getMonthWithLeap() === month) || months.find(m => m.getMonth() === Math.abs(month)) || months[0];
    $('lunar-month').innerHTML = options(months.map(m => [m.getMonthWithLeap(),m.getName()]));
    $('lunar-month').value = chosen.getMonthWithLeap();
    $('lunar-day').innerHTML = options(chosen.getDays().map(d => [d.getDay(),d.getName()]));
    $('lunar-day').value = Math.min(day,chosen.getDayCount());
  }
  function syncBirth(day) {
    clearBirthdays();
    const lunar = day.getLunarDay(), month = lunar.getLunarMonth();
    birth = day;
    $('birthday').disabled = $('birth-tai').disabled = false;
    setField($('convert-date'), iso(day));
    $('lunar-year').value = lunar.getYear();
    lunarOptions(month.getMonthWithLeap(),lunar.getDay());
    const cycle = month.getLunarYear().getSixtyCycle();
    $('converted').innerHTML = `${jump(iso(day))} · ${week(day)}　⇄　农历 ${lunar.getYear()} 年 ${lunarLabel(lunar)} · ${cycle.getName()}年 · 属${cycle.getEarthBranch().getZodiac().getName()}`;
  }
  function fromSolar() {
    const input = $('convert-date');
    if (input.value && input.reportValidity()) syncBirth(solar(input.value));
  }
  function fromLunar() {
    if (!$('lunar-year').value || !$('lunar-year').reportValidity()) return;
    syncBirth(LunarDay.fromYmd(+$('lunar-year').value,+$('lunar-month').value,+$('lunar-day').value).getSolarDay());
  }
  $('lunar-year').onchange = $('lunar-month').onchange = () => {
    lunarOptions(+$('lunar-month').value,+$('lunar-day').value);
    fromLunar();
  };
  $('lunar-day').onchange = fromLunar;
  convert.onchange = fromSolar;
  $('use-day').onclick = () => {
    const day = solar(selected());
    if (selected() < convert.min || selected() > convert.max) {
      $('converted').textContent = '请选择农历 1899–2100 年之间的生日。';
      $('birthday').disabled = $('birth-tai').disabled = true;
      birth = null;
      clearBirthdays();
    } else syncBirth(day);
  };
  $('birthday-year').value = year;
  $('converter').addEventListener('input', e => {
    clearBirthdays();
    if (['convert-date','lunar-year','lunar-month','lunar-day'].includes(e.target.id)) {
      birth = null;
      $('birthday').disabled = $('birth-tai').disabled = true;
      $('converted').textContent = '请填写完整有效的日期。';
    }
  });
  $('birthday').onclick = () => {
    const first = $('birthday-year');
    if (!birth || !first.value || !first.reportValidity() || !$('convert-date').value || !$('lunar-year').value) return;
    birthRows = birthdays(birth,+first.value,+$('birthday-count').value,$('leap-choice').value,$('short-choice').value);
    $('birthday-list').innerHTML = table(['农历年','农历生日','公历','星期','虚岁','备注'],birthRows.map(r =>
      [r.year,r.lunar,jump(r.date),week(r.day),r.year-birth.getLunarDay().getYear()+1,r.note || '—']));
    $('save-birth').disabled = false;
  };
  $('save-birth').onclick = () => download('农历生日',birthRows.map(r => ({date:r.date,name:'农历生日 · '+r.lunar,note:r.note})));

  function showTai() {
    const input = $('tai-year'), sign = $('tai-sign').value;
    if (!input.value || !input.reportValidity()) return;
    const result = taiSui(+input.value);
    const relations = Object.entries(result.signs);
    const relevant = relations.filter(([,names])=>names.includes(sign)).map(([key])=>key+'太岁');
    $('tai-result').textContent = result.cycle+'年　'+(sign ? (relevant.join('、') || '未涉及这四类') : '选择生肖查看关系');
    $('tai-signs').innerHTML = relations.map(([key,names])=>`<article class="${names.includes(sign)?'related':''}">
      <small>${key}太岁</small>${names.map(n=>zodiacIcon(n)+n).join(' ')}</article>`).join('');
    $('tai-dates').innerHTML = ['she','huan'].map(k=>`<button data-window="${k}">${k==='she'?'摄':'还'}太岁 · ${result[k].from} 至 ${result[k].to} →</button>`).join('');
    $('tai-dates').onclick = e => {
      const range = result[e.target.dataset.window];
      if (!range) return;
      setField($('good-from'), range.from);
      setField($('good-to'), range.to);
      $('good-action').value = range.actions[0];
      $('good-also').value = range.actions[1] || '';
      $('weekends').checked = false;
      for (const input of $('exclusions').querySelectorAll('input')) input.checked = input.value === sign;
      go('good-days');
      runQuery();
    };
  }
  $('birth-tai').onclick = () => {
    if (!birth) return;
    $('tai-sign').value = birth.getLunarDay().getLunarMonth().getLunarYear().getSixtyCycle().getEarthBranch().getZodiac().getName();
    showTai();
    go('taisui');
  };
  $('tai-year').value = year;
  $('tai-sign').innerHTML = options([['','全部生肖'], ...animals.map(n=>[n,n])]);
  $('tai-year').onchange = $('tai-sign').onchange = showTai;

  let worship, filtered;
  $('worship-year').value = year;
  function showWorship() {
    const input = $('worship-year');
    if (!input.value || !input.reportValidity()) {
      worship = null;
      $('save-worship').disabled = true;
      for (const id of ['worship-table','deity-table','deity-count']) $(id).replaceChildren();
      return;
    }
    worship = worshipYear(+input.value,$('worship-leap').checked);
    $('worship-table').innerHTML = table(['农历月','初一','初二 · 做牙','十五','十六 · 做牙'],
      worship.months.map(m=>[m.name,...m.dates.map(jump)]));
    filterDeities();
  }
  function filterDeities() {
    if (!worship) return;
    const q = $('deity-query').value.trim();
    filtered = worship.festivals.filter(r => r.name.includes(q));
    $('deity-count').textContent = '共 ' + filtered.length + ' 条 · 导出神诞时按搜索结果筛选';
    $('deity-table').innerHTML = table(['日期','农历','神诞及斋期'],filtered.map(r=>[jump(r.date),r.lunar,esc(r.name)]));
    $('save-worship').disabled = !filtered.length && $('worship-type').value === 'deity';
  }
  $('worship').ontoggle = () => { if ($('worship').open) showWorship(); };
  $('worship-year').onchange = $('worship-leap').onchange = showWorship;
  $('deity-query').oninput = $('worship-type').onchange = filterDeities;
  $('save-worship').onclick = () => {
    const type = $('worship-type').value, rows = type === 'worship' ? [] : filtered.map(r=>({...r,note:'农历'+r.lunar+' · '+(r.source==='regional-deity'?'地方神诞表':'玉匣记')}));
    if (type !== 'deity') for (const m of worship.months) {
      rows.push({date:m.dates[0],name:'农历'+m.name+'初一'},{date:m.dates[2],name:'农历'+m.name+'十五'});
    }
    download($('worship-type').selectedOptions[0].textContent + '·' + $('worship-year').value,rows.sort((a,b)=>a.date.localeCompare(b.date)));
  };

  function start() {
    initPickers(todayStr, {renderTime, renderMonthChoice});
    period(false);
    showTai();
    browse(selected());
    syncBirth(solar(selected()));
    const shared = parseFilter(new URLSearchParams(location.search));
    if (shared) applyFilter(shared);
  }
  return {start, source, renderDay, clash:a => reading?.method === 'mastersung'
    ? '冲' + reading.clash + ' · 煞' + a.getClash().getDirection().getName() + '（Tyme）' : a.getClash().toString()};
}
