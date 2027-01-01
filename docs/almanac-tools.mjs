import {Clash, DayAlmanac, DeityFestival, DiyanetDay, Era, HolidayType, LunarDay, LunarYear, SolarDay, SolarTerm, UmmAlQuraDay} from './tyme.mjs';

export const versions = {
  tyme: 'Tyme 周期表', cnlunar: '协纪 · cnlunar', folk: '民间建除', weighted: '港式加权（近似）', mastersung: '宋韶光 · 官网实录'
};
export const animals = Array.from('鼠牛虎兔龙蛇马羊猴鸡狗猪');
export const pad = n => String(n).padStart(2, '0');
export const iso = day => [day.getYear(), pad(day.getMonth()), pad(day.getDay())].join('-');
export const week = day => '星期' + '日一二三四五六'[day.getWeek().getIndex()];
export const lunarLabel = lunar => lunar.getLunarMonth().getName() + lunar.getName();
export function coverDate(day) {
  const lunar = day.getLunarDay().toString().replace('农历', '');
  const term = day.getTermDay().getDayIndex() === 0 ? '　·　' + day.getTerm().getName() : '';
  return `${iso(day)}　${week(day)}　·　${lunar}${term}`;
}

// Use the same calendar as the region's holiday rules, including its month boundaries.
function regionalDate(day, calendar) {
  if (calendar.getRegion() === 'JP') {
    const era = Era.of(day);
    return era && `${era.getName()}${era.getYearName(day)}年`;
  }
  const rules = new Set(calendar.getRules().map(rule => rule.getType()));
  if (rules.has(HolidayType.HIJRI)) return '回历 ' + day.getHijriDay();
  if (rules.has(HolidayType.UMM_AL_QURA) && UmmAlQuraDay.inRange(day)) return '回历 ' + UmmAlQuraDay.fromSolarDay(day);
  // Distant years require the dedicated calendar view's background worker.
  if (rules.has(HolidayType.DIYANET) && Math.abs(day.getYear() - 2018) <= 100) return '回历 ' + DiyanetDay.fromSolarDay(day);
}

export function almanacTags(almanac, calendar) {
  const day = almanac.getSolarDay(), tags = new Map();
  const local = regionalDate(day, calendar);
  if (local) tags.set(local, 'calendar');
  for (const name of almanac.getFestivalNames()) tags.set(name, 'festival');
  const deity = almanac.getDeityFestival()?.getName();
  if (deity && !tags.has(deity)) tags.set(deity, 'deity');
  // A holiday or workday can share its name with a festival. Keep the local status.
  const holiday = calendar.getHoliday(day);
  if (holiday) {
    for (const name of holiday.getName().split('、')) tags.set(name, holiday.isWork() ? 'work' : 'holiday');
  }
  return tags;
}

export function solar(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new RangeError('请填写完整日期');
  const [y,m,d] = date.split('-').map(Number);
  if (y < 1000 || y > 9998) throw new RangeError('请选择 1000–9998 年');
  return SolarDay.fromYmd(y, m, d);
}

export const activities = {
  搬家: ['移徙','搬移','搬家'], 入宅: ['入宅'], 结婚: ['嫁娶'], 订婚: ['纳采','纳采问名','订盟','订婚'],
  开市: ['开市','开张'], 安床: ['安床'], 装修: ['修造','修造动土'], 动土: ['动土','起基动土','修造动土'],
  理发: ['理发','剃头'], 出行: ['出行'], 提车: ['提车','交车','出行'], 签约: ['立券','立约','立券交易','签约'],
  交易: ['交易','立券交易'], 入学: ['入学'], 祭祀: ['祭祀'], 祈福: ['祈福'], 安葬: ['安葬'],
  赴任: ['赴任','上任','上官'], 会友: ['会友','会亲友'], 打扫: ['扫舍','扫舍宇'], 安门: ['安门'],
  置业: ['置产','置业','买田'], 纳财: ['纳财'], 求医: ['求医疗病','疗病','求医','就医'],
  栽种: ['栽种'], 乘船: ['乘船','乘船渡水','行船'], 破土: ['破土'], 开光: ['开光']
};

export function matchActivity(reading, action) {
  if (!reading) return '缺记录';
  const terms = activities[action];
  if (!Array.isArray(terms)) throw new RangeError('请选择事项');
  const hit = items => items.filter(t => terms.includes(t));
  if (reading.caution || reading.recommends.includes('诸事不宜') || reading.avoids.includes('诸事不宜')) return '大事勿用';
  if (hit(reading.avoids).length) return '忌 ' + hit(reading.avoids).join('、');
  return hit(reading.recommends).length ? '宜 ' + hit(reading.recommends).join('、') : '未列';
}

// All dates are civil dates. Do not parse ISO dates into local JavaScript timestamps.
export function goodDays({from, to, actions, excluded = [], weekends = false}, source) {
  const start = solar(from), end = solar(to), span = end.subtract(start);
  if (span < 0 || span > 731) throw new RangeError('日期范围须按先后顺序，最多连续 732 天');
  if (!actions.length) throw new RangeError('请选择事项');
  const rows = [], unique = [...new Set(actions)];
  const counts = unique.map(()=>0);
  let missing = 0;
  for (let day = start; !day.isAfter(end); day = day.next(1)) {
    if (weekends && ![0,6].includes(day.getWeek().getIndex())) continue;
    const a = DayAlmanac.fromSolarDay(day), reading = a.getTungShing(source);
    if (!reading) { missing++; continue; }
    if (excluded.includes(reading.clash)) continue;
    const hits = unique.map(k => matchActivity(reading, k));
    hits.forEach((hit,i) => { if (hit.startsWith('宜 ')) counts[i]++; });
    if (!hits.every(x => x.startsWith('宜 '))) continue;
    rows.push({day, reading, hits, date:iso(day), lunar:lunarLabel(a.getLunarDay()),
      hours:reading.luckyHours.filter(h => !excluded.includes(animals[('子丑寅卯辰巳午未申酉戌亥'.indexOf(h) + 6) % 12]))});
  }
  return {rows, missing, counts};
}

export function hourDetails(a, reading, policy = 'edition') {
  const sc = a.getSixtyCycleDay(), cycle = sc.getSixtyCycle(), branch = cycle.getEarthBranch();
  const estimated = policy !== 'edition';
  const hours = estimated ? a.getHourFortunes(policy) : a.getHourFortunes();
  return hours.map((h,i) => {
    const hour = h.getHour().getSixtyCycle(), stem = hour.getHeavenStem(), b = hour.getEarthBranch();
    const clash = Clash.fromSixtyCycle(hour), name = b.getName();
    const marks = [
      h.isNoble() && '天乙贵人', h.isProsperity() && '日禄', h.isCombine() && '六合',
      b.equals(branch) && '日建', !estimated && b.equals(branch.getOpposite()) && '日破',
      b.equals(branch.getHarm()) && '日害', branch.getPunishments().some(p => p.equals(b)) && '日刑',
      ...(estimated ? h.getConflicts() : []),
      !estimated && b.equals(sc.getMonth().getEarthBranch().getOpposite()) && '月破',
      !estimated && b.equals(sc.getYear().getEarthBranch().getOpposite()) && '岁破',
      a.getVoidBranches().some(p => p.equals(b)) && '旬空'
    ].filter(Boolean);
    const lucky = reading?.luckyHours.includes(name);
    const grade = estimated ? h.getName() : !reading ? '—' : lucky ? '吉' : reading.method === 'mastersung' ? '未列'
      : reading.method === 'cnlunar' ? '凶' : h.getName();
    return {name, time:pad((i * 2 + 23) % 24) + ':00–' + pad(i * 2) + ':59', cycle:hour.getName(),
      sound:hour.getSound().getName(), clash:clash.getName() + '煞' + clash.getDirection().getName(),
      god:h.getTwelveStar().getName(), marks, grade, joy:stem.getJoyDirection().getName(),
      fortune:stem.getFortuneDirection().getName(), wealth:stem.getWealthDirection().getName()};
  });
}

export function birthdays(birth, firstYear, count, leap = 'both', short = 'both') {
  const born = birth.getLunarDay(), month = born.getLunarMonth(), result = [];
  const start = Math.max(firstYear, born.getYear());
  for (let year = start; year < start + count; year++) {
    const m = month.getMonth(), hasLeap = month.isLeap() && LunarYear.fromYear(year).getLeapMonth() === m;
    const months = !hasLeap || leap === 'regular' ? [m] : leap === 'leap' ? [-m] : [m, -m];
    for (const index of months) {
      const first = LunarDay.fromYmd(year,index,1);
      const small = born.getDay() > first.getLunarMonth().getDayCount();
      const days = !small ? [born.getDay()] : short === 'both' ? [29,30] : [short === 'last' ? 29 : 30];
      for (const d of days) {
        const lunar = first.next(d - 1), day = lunar.getSolarDay();
        if (day.isBefore(birth)) continue;
        result.push({year, day, lunar:lunarLabel(lunar), date:iso(day),
          note:[month.isLeap() && index > 0 && '按同名普通月', small && (d === 29 ? '小月提前' : '顺延至次月'),
            birth.getMonth() === day.getMonth() && birth.getDay() === day.getDay() && '公农历同日'].filter(Boolean).join(' · ')});
      }
    }
  }
  return result;
}

export function taiSui(year) {
  const cycle = LunarYear.fromYear(year).getSixtyCycle(), b = cycle.getEarthBranch();
  const spring = y => SolarTerm.fromIndex(y,3).getSolarDay();
  const winter = SolarTerm.fromIndex(year,24).getSolarDay();
  const sign = branch => branch.getZodiac().getName();
  return {cycle:cycle.getName(), signs:{值:[sign(b)], 冲:[sign(b.getOpposite())], 刑:b.getPunishments().map(sign), 害:[sign(b.getHarm())]},
    she:{from:iso(spring(year)), to:iso(winter.next(-1)), actions:['祭祀','祈福']},
    huan:{from:iso(winter), to:iso(spring(year + 1).next(-1)), actions:['祭祀']}};
}

export function worshipYear(year, includeLeap = true) {
  const months = [], festivals = [];
  for (const month of LunarYear.fromYear(year).getMonths()) {
    if (month.isLeap() && !includeLeap) continue;
    const days = month.getDays();
    months.push({name:month.getName(), dates:[1,2,15,16].map(n => iso(days[n-1].getSolarDay()))});
    for (const lunar of days) {
      const deity = DeityFestival.fromLunarDay(lunar);
      if (deity) for (const name of deity.getNames()) {
        festivals.push({date:iso(lunar.getSolarDay()), lunar:lunarLabel(lunar), name, source:deity.getSource()});
      }
    }
  }
  return {months, festivals};
}
