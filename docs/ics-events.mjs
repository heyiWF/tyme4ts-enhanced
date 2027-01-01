import {DayAlmanac, FestivalCategory as Cat, FestivalPeriods, Festivals, FolkFestival, HolidayCalendar, HolidayType, SolarDay} from './tyme.mjs';

export const eventTypes = {
  holiday: '法定节假日', work: '调休上班日', term: '二十四节气', lunar: '农历节日',
  folk: '传统民俗', anniversary: '纪念日', international: '国际日', activity: '多日活动',
  taoist: '道历', foto: '汉传佛历', deity: '民间神诞', worship: '初一十五', hebrew: '希伯来历',
  indian: '印度历', islamic: '伊斯兰历', persian: '波斯历', easter: '复活节相关节日',
  vesak: '佛教节日与月圆日', balinese: '巴厘岛萨卡历',
  countdown: '倒计时', lunarDay: '农历干支', almanacDay: '老黄历',
};
export const sourceLabels = {
  notice: '公告数据', rule: '地区规则', tyme: 'tyme 节日表', folk: '民俗节日表', '6tail': '6tail 纪念日表',
  official: '官方纪念日与活动', foto: '佛历表', taoist: '道历表', yuxiaji: '玉匣记', 'regional-deity': '地方神诞表', foreign: '外历节日表',
  cn: '中国日历',
};
export const exportRegions = [...HolidayCalendar.getRegions(), 'IL'];
const importedNotices = new Map();

export function importDataset(code, dataset) {
  HolidayCalendar.of(code).importJson(JSON.stringify(dataset));
  if (code === 'CN') chinaPeriodCache.clear();
  for (const day of dataset.days || []) importedNotices.set(code + '|' + day.date, {dataset, day});
}
const calendarSources = {foto: 'foto', taoist: 'taoist', yuxiaji: 'deity', 'regional-deity': 'deity', islamic: 'islamic', hebrew: 'hebrew', timeanddate: 'indian'};
const iso = day => [day.getYear(), day.getMonth(), day.getDay()].map(n => String(n).padStart(2, '0')).join('-');
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

/* ---------- 中国大陆：连续假期、补班与逐日信息 ---------- */

export const chinaPresetLabels = {
  off: '通用导出', holiday: '假期逐日', span: '整段假期', festivalDay: '只导出节日当天', countdown: '假期 + 倒计时',
  lunar: '假期 + 农历干支', almanac: '假期 + 农历干支 + 老黄历', full: '全部',
};

const chinaPresetTypes = {
  off: null,
  holiday: ['holiday', 'work'],
  span: ['holiday', 'work'],
  festivalDay: ['holiday'],
  countdown: ['holiday', 'work', 'countdown'],
  lunar: ['holiday', 'work', 'lunarDay'],
  almanac: ['holiday', 'work', 'lunarDay', 'almanacDay'],
  full: ['holiday', 'work', 'countdown', 'lunarDay', 'almanacDay', 'term', 'lunar', 'folk'],
};

export function chinaTypes(preset) {
  const types = chinaPresetTypes[preset];
  return types ? types.slice() : null;
}

// The export form supplies minute-precision Beijing time. UTC preserves the instant on import.
export function chinaWorkTiming(date, start, end, minutes) {
  const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if (!clock.test(start) || !clock.test(end) || end <= start) {
    throw new RangeError('请填写补班时间，下班时间须晚于当天的上班时间。');
  }
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 9999) {
    throw new RangeError('提前提醒时间须为 0 至 9999 之间的整数分钟。');
  }
  const utc = time => new Date(date + 'T' + time + ':00+08:00').toISOString().replace(/[-:]/g, '').replace('.000Z', 'Z');
  return {start: utc(start), end: utc(end), trigger: minutes ? '-PT' + minutes + 'M' : 'PT0M'};
}

const dateNumber = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
};
const isoFromNumber = (number) => {
  const date = new Date(number * 86400000);
  return [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, '0'), String(date.getUTCDate()).padStart(2, '0')].join('-');
};
const nextIso = (date) => isoFromNumber(dateNumber(date) + 1);
const dayFromIso = (date) => {
  const [year, month, day] = date.split('-').map(Number);
  return SolarDay.fromYmd(year, month, day);
};
const chinaAliases = {'国庆中秋': ['国庆节', '中秋节']};
const chinaNames = (names) => {
  const result = [];
  for (const raw of names) for (const part of raw.split('、')) {
    for (const name of chinaAliases[part] || [part]) if (name && !result.includes(name)) result.push(name);
  }
  return result;
};

const chinaPeriodCache = new Map();
function chinaPeriods(year) {
  const hit = chinaPeriodCache.get(year);
  if (hit) return hit;
  const byDate = new Map();
  for (let y = year - 1; y <= year + 1; y++) {
    for (const holiday of HolidayCalendar.of('CN').getDays(y, true)) {
      const day = holiday.getDay(), date = iso(day);
      // A recurrence gives a festival date, but cannot establish the length of a public holiday.
      if (!day.getLegalHoliday() && !importedNotices.has('CN|' + date)) continue;
      byDate.set(date, {date, number: dateNumber(date), work: holiday.isWork(), name: holiday.getName()});
    }
  }
  const list = [...byDate.values()].sort((a, b) => a.number - b.number);
  const periods = [];
  for (let i = 0; i < list.length;) {
    if (list[i].work) { i++; continue; }
    let j = i + 1;
    while (j < list.length && !list[j].work && list[j].number === list[j - 1].number + 1) j++;
    const group = list.slice(i, j), names = chinaNames(group.map(day => day.name));
    const start = group[0].date, end = group[group.length - 1].date;
    periods.push({start, end, startN: group[0].number, endN: group[group.length - 1].number,
      total: group.length, names, label: names.join('、')});
    i = j;
  }
  const holidayByDate = new Map();
  for (const period of periods) {
    for (let n = period.startN; n <= period.endN; n++) holidayByDate.set(isoFromNumber(n), period);
  }
  const workGroups = new Map();
  for (const workday of list) {
    if (!workday.work) continue;
    const names = chinaNames([workday.name]);
    let best = null;
    for (const period of periods) {
      if (!names.some(name => period.names.includes(name))) continue;
      const distance = Math.min(Math.abs(workday.number - period.startN), Math.abs(workday.number - period.endN));
      if (!best || distance < best.distance || (distance === best.distance && period.startN >= workday.number && best.period.startN < workday.number)) {
        best = {period, distance};
      }
    }
    if (!best) continue;
    const key = best.period.start + '|' + best.period.label;
    if (!workGroups.has(key)) workGroups.set(key, {period: best.period, days: []});
    workGroups.get(key).days.push(workday);
  }
  const workByDate = new Map();
  for (const {period, days} of workGroups.values()) {
    days.sort((a, b) => a.number - b.number);
    days.forEach((day, index) => workByDate.set(day.date, {
      label: period.label, index: index + 1, total: days.length,
      start: days[0].date, end: days[days.length - 1].date,
    }));
  }
  const result = {periods, holidayByDate, workByDate};
  if (chinaPeriodCache.size >= 8) chinaPeriodCache.delete(chinaPeriodCache.keys().next().value);
  chinaPeriodCache.set(year, result);
  return result;
}

const lunarText = (day) => {
  const lunar = day.getLunarDay();
  return `${lunar.getYearSixtyCycle().getName()}年${lunar.getLunarMonth().getName()}${lunar.getName()}`;
};
const ganzhiText = (day) => {
  const lunar = day.getLunarDay();
  return `${lunar.getYearSixtyCycle().getName()}年 ${lunar.getYearSixtyCycle().getEarthBranch().getZodiac().getName()}年 `
    + `${lunar.getMonthSixtyCycle().getName()}月 ${lunar.getSixtyCycle().getName()}日`;
};
const weekText = (day) => '星期' + WEEK[day.getWeek().getIndex()];
const termText = (day) => {
  const termDay = day.getTermDay();
  return termDay.getDayIndex() === 0 ? termDay.getSolarTerm().getName() : '';
};

function decorateChinaRows(rows, year, span) {
  const {holidayByDate, workByDate} = chinaPeriods(year);
  for (const row of rows) {
    if (!row.holiday || row.regions.length !== 1 || row.regions[0] !== 'CN') continue;
    const day = dayFromIso(row.date);
    if (row.work) {
      const work = workByDate.get(row.date);
      if (!work) continue;
      row.workPeriod = work;
      row.detail = [`补班：${work.label} 第${work.index}天/共${work.total}天`, `农历：${lunarText(day)}`, weekText(day)].join('\n');
    } else {
      const period = holidayByDate.get(row.date);
      if (!period) continue;
      if (span) {
        row.name = `「${period.label} 假期」 共${period.total}天`;
        row.rawName = true;
        row.date = period.start;
        row.last = period.end;
        row.end = nextIso(period.end);
        row.detail = `假期：${period.start} 至 ${period.end}`;
        continue;
      }
      const index = dateNumber(row.date) - period.startN + 1;
      row.period = {label: period.label, index, total: period.total, start: period.start, end: period.end};
      row.detail = [`第${index}天/共${period.total}天`, `假期：${period.start} 至 ${period.end}`,
        `农历：${lunarText(day)}`, weekText(day)].join('\n');
    }
  }
}

function countdownState(number, period, withYear = false) {
  const name = (withYear ? Number(period.start.slice(0, 4)) + '年' : '') + period.label;
  if (number >= period.startN && number <= period.endN) {
    const left = period.endN - number;
    if (left === 0) return `今天${name}假期结束`;
    if (left === 1) return `明天${name}假期结束`;
    if (number === period.startN) return `今天${name}假期`;
    return `还有${left}天${name}假期结束`;
  }
  const days = period.startN - number;
  if (days === 1) return `明天${name}假期`;
  if (days === 2) return `后天${name}假期`;
  return `还有${days}天${name}假期`;
}

function countdownRow(day, periods) {
  const number = dateNumber(iso(day));
  const current = periods.find(period => number >= period.startN && number <= period.endN);
  const next = periods.find(period => period.startN > number);
  const target = current || next;
  if (!target) return null;
  const spring = periods.find(period => period.names.includes('春节') && period.endN >= number);
  const text = `『${countdownState(number, target)}』`;
  const location = spring ? `「${countdownState(number, spring, true)}」` : '';
  const detail = [text, location, `农历：${lunarText(day)}`, weekText(day)].filter(Boolean).join('\n');
  return {date: iso(day), last: iso(day), end: nextIso(iso(day)), name: text, types: ['countdown'],
    group: 'cn', source: 'cn', regions: ['CN'], rawName: true, location, detail};
}

function lunarRow(day) {
  const lunar = day.getLunarDay();
  const summary = `『农历${lunar.getLunarMonth().getName()}${lunar.getName()}』`;
  const term = termText(day), festivals = Festivals.of(day).getNames();
  const detail = [`农历：${lunarText(day)}`, `干支：${ganzhiText(day)}`, `公历：${iso(day)} ${weekText(day)}`,
    term ? `节气：${term}` : '', festivals.length ? `节日：${festivals.join('、')}` : ''].filter(Boolean).join('\n');
  return {date: iso(day), last: iso(day), end: nextIso(iso(day)), name: summary, types: ['lunarDay'],
    group: 'cn', source: 'cn', regions: ['CN'], rawName: true, location: ganzhiText(day), detail};
}

function almanacRow(day, source) {
  const almanac = DayAlmanac.fromSolarDay(day), advice = almanac.getTungShing(source);
  if (!advice) return null;
  const duty = almanac.getDuty().getName();
  const labels = {wealth:'财神', joy:'喜神', fortune:'福神', noble:'贵神', yang:'阳贵', yin:'阴贵'};
  const directions = Object.entries(labels).filter(([key])=>advice.directions[key])
    .map(([key,label])=>label + advice.directions[key]);
  const detail = [`建除：${duty}日`, `宜：${advice.recommends.join('、') || '—'}`, `忌：${advice.avoids.join('、') || '—'}`,
    advice.method === 'mastersung' ? `官网冲${advice.clash}，Tyme 煞${almanac.getClash().getDirection().getName()}` :
      `冲煞：冲${advice.clash}煞${almanac.getClash().getDirection().getName()}`,
    `农历：${lunarText(day)}`,
    '吉时：' + (advice.luckyHours.join('、') || '未列'), directions.join('、'),
    advice.grade, advice.caution, advice.note, ...(advice.discrepancies || []), advice.reason].filter(Boolean).join('\n');
  return {date: iso(day), last: iso(day), end: nextIso(iso(day)), name: `『黄历·${duty}日』`, types: ['almanacDay'],
    group: 'cn', source: 'cn', regions: ['CN'], rawName: true, detail};
}

/**
 * 中国大陆增强日程：每日倒计时、农历干支、建除宜忌。
 * 假期与补班由 regionalYear(..., {china: true}) 逐日标注，这里只追加新类型。
 */
export function chinaExtras(year, preset, source = 'tyme') {
  const types = chinaPresetTypes[preset];
  if (!types) return [];
  const want = new Set(types);
  if (!['countdown', 'lunarDay', 'almanacDay'].some(type => want.has(type))) return [];
  const periods = want.has('countdown') ? chinaPeriods(year).periods : [], rows = [];
  if (!periods.length && !want.has('lunarDay') && !want.has('almanacDay')) return rows;
  let day = SolarDay.fromYmd(year, 1, 1);
  while (day.getYear() === year) {
    const next = day.next(1);
    if (want.has('countdown')) {
      const row = countdownRow(day, periods);
      if (row) rows.push(row);
    }
    if (want.has('lunarDay')) rows.push(lunarRow(day));
    if (want.has('almanacDay')) {
      const row = almanacRow(day, source);
      if (row) rows.push(row);
    }
    day = next;
  }
  return rows;
}

function entryType(entry) {
  const source = entry.getSource(), name = entry.getName();
  if (calendarSources[source]) return calendarSources[source];
  if (['妇女节', '护士节', '世界住房日', '消费者权益日'].includes(name)) return 'international';
  switch (entry.getCategory()) {
    case Cat.SOLAR_TERM: return 'term';
    case Cat.TRADITIONAL: return ['清明节', '冬至节'].includes(name) ? 'folk' : 'lunar';
    case Cat.FOLK: return FolkFestival.isLunarFestival(name) ? 'lunar' : 'folk';
    case Cat.INTERNATIONAL: return 'international';
    case Cat.COMMEMORATIVE: return 'anniversary';
    default: return null; // Statutory observances come exclusively from the chosen jurisdiction.
  }
}

const years = new Map();
function festivalYear(year) {
  if (years.has(year)) return years.get(year);
  const rows = [];
  let day = SolarDay.fromYmd(year, 1, 1);
  while (day.getYear() === year) {
    const next = day.next(1), date = iso(day), end = iso(next);
    const lunar = day.getLunarDay();
    if ([1, 15].includes(lunar.getDay())) {
      rows.push({date, end, last:date, name:'农历' + lunar.getLunarMonth().getName() + lunar.getName(),
        types:['worship'], group:'tyme', source:'tyme', regions:['CN','HK','MO','TW','SG','MY']});
    }
    for (const entry of Festivals.getSourceEntries(day, true)) {
      const type = entryType(entry);
      if (!type) continue;
      const source = entry.getSource();
      const group = entry.getCategory() === Cat.FOREIGN ? 'foreign' : source.startsWith('https:') ? 'official' : source;
      rows.push({date, end, last: date, name: entry.getName(), types: [type], group, source,
        regions: entry.getRegions(), note: entry.getNote()});
    }
    day = next;
  }
  for (const period of FestivalPeriods.getYear(year)) {
    const entry = period.toEntry();
    rows.push({date: iso(period.getStart()), end: iso(period.getEnd().next(1)), last: iso(period.getEnd()),
      name: period.getName(), types: ['activity'], group: 'official', source: period.getSource(),
      regions: entry.getRegions(), note: '活动期间，不代表放假'});
  }
  if (years.size >= 5) years.delete(years.keys().next().value);
  years.set(year, rows);
  return rows;
}

const ruleCalendars = new Map([
  [HolidayType.LUNAR, 'lunar'], [HolidayType.PERSIAN, 'persian'], [HolidayType.EASTER, 'easter'],
  [HolidayType.ORTHODOX_EASTER, 'easter'], [HolidayType.HIJRI, 'islamic'],
  [HolidayType.UMM_AL_QURA, 'islamic'], [HolidayType.DIYANET, 'islamic'],
]);

// Official catalogues also contain events without a matching recurrence rule.
// Match the actual observance label; substitute days keep their holiday type.
const noticeCalendars = new Map(Object.entries({
  easter: ['Good Friday', 'Easter Monday', '耶稣受难日', '复活节', '耶稣升天节', '闻风节', '耶稣受难节', '耶稣受难节翌日', '复活节星期一', '复活节前日'],
  lunar: ['农历新年', '农历新年次日', '农历年初一', '农历年初三', '中秋节翌日', '佛诞', '农历正月初一', '农历正月初二', '农历正月初三', '佛诞节'],
  islamic: ['肉孜节', '开斋节', '开斋节次日', '哈芝节', '古尔邦节', '阿拉法特日', '先知登霄日', '伊斯兰新年', '圣纪'],
  indian: ['排灯节', '泰米尔庞格尔节', '湿婆节'],
  vesak: ['卫塞节', '卫塞节次日'],
  balinese: ['静居日'],
}).flatMap(([type, names]) => names.map(name => [name, type])));

function collectHolidays(code, year, rows) {
  if (code === 'IL') return; // The Hebrew festival catalogue has no statutory holiday table.
  const calendar = HolidayCalendar.of(code), ruleDates = new Map();
  for (const rule of calendar.getRules()) {
    const type = ruleCalendars.get(rule.getType());
    if (!type) continue;
    const day = rule.getDay(year);
    if (day) ruleDates.set(iso(day) + '|' + rule.getName(), type);
  }
  for (const holiday of calendar.getDays(year, true)) {
    const day = holiday.getDay(), date = iso(day), name = holiday.getName(), work = holiday.isWork();
    const record = importedNotices.get(code + '|' + date);
    const builtin = !record && code.split('-')[0] === 'CN' && day.getLegalHoliday();
    const group = record || builtin ? 'notice' : 'rule';
    const types = new Set([work ? 'work' : 'holiday']);
    if (!work) for (const part of name.split('、')) {
      const noticeType = record && (noticeCalendars.get(part) || (code === 'LK' && part.endsWith('月圆日') ? 'vesak' : null));
      const type = ruleDates.get(date + '|' + part) || noticeType;
      if (type) types.add(type);
    }
    rows.push({date, last: date, end: iso(day.next(1)), name, types: [...types], group,
      regions: [code], work, holiday: true, weekend: name === '例假日' && day.getWeek().getIndex() % 6 === 0,
      source: record ? record.dataset.source : builtin ? '内置公告数据' : '地区规则',
      scope: record?.dataset.scope, note: record?.day.note});
  }
}

// Each candidate retains its own region, type and source until all filters have matched.
// The optional {china: true} enables the mainland subscription labels; the default path stays unchanged.
export function regionalYear(regions, year, options = {}) {
  const rows = [];
  for (const code of regions) {
    if (code === 'CN' && options.china === 'festivalDay') {
      for (const rule of HolidayCalendar.of(code).getRules()) {
        const day = rule.getDay(year);
        if (!day) continue;
        const date = iso(day);
        rows.push({date, last: date, end: iso(day.next(1)), name: rule.getName(), types: ['holiday'],
          group: 'rule', source: 'rule', regions: [code], holiday: true});
      }
    } else {
      collectHolidays(code, year, rows);
    }
  }
  if (options.china && options.china !== 'festivalDay' && regions.includes('CN')) decorateChinaRows(rows, year, options.china === 'span');
  // Holiday-only presets do not need the daily festival catalogue.
  if (options.china && chinaPresetTypes[options.china] && options.china !== 'full') return rows;
  for (const row of festivalYear(year)) {
    const matches = regions.filter(code => row.regions.includes('*') || row.regions.includes(code) || row.regions.includes(code.split('-')[0]));
    if (matches.length) rows.push({...row, regions: matches});
  }
  return rows;
}

export function selectEvents(rows, types, sources, skipWeekends) {
  const merged = new Map();
  for (const row of rows) {
    if ((skipWeekends && row.weekend) || !sources.has(row.group)) continue;
    const matched = row.types.filter(type => types.has(type));
    if (!matched.length) continue;
    const key = [row.date, row.name, !!row.work, row.end].join('|');
    let event = merged.get(key);
    if (!event) {
      event = {date: row.date, last: row.last, end: row.end, name: row.name, work: !!row.work,
        types: new Set(), regions: new Set(), holidayRegions: new Set(), sources: new Set(), notes: new Set(),
        detail: row.detail, location: row.location, rawName: !!row.rawName,
        period: row.period, workPeriod: row.workPeriod,
        status: row.work ? 'TENTATIVE' : 'CONFIRMED', transp: row.work ? 'OPAQUE' : 'TRANSPARENT'};
      merged.set(key, event);
    }
    matched.forEach(type => event.types.add(type));
    for (const code of row.regions) {
      event.regions.add(code);
      if (row.holiday) event.holidayRegions.add(code);
    }
    event.sources.add(sourceLabels[row.source] || row.source);
    if (row.detail) event.detail = row.detail;
    if (row.location) event.location = row.location;
    if (row.rawName) event.rawName = true;
    if (row.period) event.period = row.period;
    if (row.workPeriod) event.workPeriod = row.workPeriod;
    if (row.note) event.notes.add(row.note);
    if (row.scope) event.notes.add(row.scope);
  }
  return [...merged.values()].sort((a, b) => a.date.localeCompare(b.date) || Number(b.holidayRegions.size > 0) - Number(a.holidayRegions.size > 0) || a.name.localeCompare(b.name, 'zh'));
}
