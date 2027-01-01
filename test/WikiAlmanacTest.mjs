import assert from 'node:assert/strict';
import {DayAlmanac, HolidayCalendar, LunarDay, MasterSungCalendar, SolarTerm} from '../docs/tyme.mjs';
import {almanacTags, animals, birthdays, coverDate, goodDays, hourDetails, iso, solar, taiSui, worshipYear} from '../docs/almanac-tools.mjs';
import {regionalYear, chinaExtras} from '../docs/ics-events.mjs';
import {readFileSync} from 'node:fs';
import {parseSung, renderSnapshot} from '../scripts/mastersung.mjs';
import {inspectSung} from '../scripts/verify-mastersung.mjs';
import {solarTermSigns, termIcon, zodiacIcon, zodiacSigns} from '../docs/almanac-art.mjs';

describe('Wiki 通胜与民俗', () => {
  it('uses the selected regional calendar and merges same-name festival and holiday tags', () => {
    const yearStart = DayAlmanac.fromYmd(2027, 1, 1);
    const tags = region => almanacTags(yearStart, HolidayCalendar.of(region));
    assert.deepEqual([...tags('CN')], [['元旦', 'holiday']]);
    assert.equal(tags('JP').get('令和9年'), 'calendar');
    assert.equal(tags('EG').get('回历 ' + yearStart.getSolarDay().getHijriDay()), 'calendar');
    assert.ok(!tags('US').has('令和9年'));
    const work = almanacTags(DayAlmanac.fromYmd(2026, 2, 14), HolidayCalendar.of('CN'));
    assert.equal(work.get('春节'), 'work');
  });

  it('includes the solar term on the cover only on its first civil day', () => {
    const term = solar('2027-01-05');
    assert.equal(coverDate(solar('2027-01-01')), '2027-01-01　星期五　·　丙午年十一月廿四');
    assert.ok(coverDate(term).endsWith('　·　小寒'));
    assert.doesNotMatch(coverDate(term.next(1)), /小寒|·\s*$/);
  });

  it('matches every zodiac name to a distinct local IconPark symbol', () => {
    const svg = readFileSync(new URL('../docs/zodiac.svg', import.meta.url), 'utf8');
    const ids = [...svg.matchAll(/<symbol id="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(Object.keys(zodiacSigns), animals);
    assert.equal(new Set(ids).size, 12);
    for (const animal of animals) {
      const id = zodiacSigns[animal];
      assert.ok(ids.includes(id));
      assert.ok(zodiacIcon(animal).includes(`href="./zodiac.svg#${id}"`));
    }
  });

  it('matches all 24 calendar terms to distinct local outline symbols', () => {
    const svg = readFileSync(new URL('../docs/solar-terms.svg', import.meta.url), 'utf8');
    const ids = [...svg.matchAll(/<symbol id="([^"]+)"/g)].map(match => match[1]);
    const names = Array.from({length:24}, (_, i) => SolarTerm.fromIndex(2026, i).getName());
    assert.deepEqual(new Set(Object.keys(solarTermSigns)), new Set(names));
    assert.equal(new Set(ids).size, 24);
    for (const name of names) {
      const id = solarTermSigns[name];
      assert.ok(ids.includes(id));
      assert.ok(termIcon(name).includes(`href="./solar-terms.svg#${id}"`));
    }
  });

  it('intersects activities, filters both days and hours and distinguishes missing data', () => {
    const filter = {from:'2026-12-20',to:'2027-02-28',actions:['祭祀','祈福'],weekends:true,excluded:['虎','兔']};
    const {rows,missing} = goodDays(filter,'cnlunar');
    assert.equal(missing,0);
    assert.ok(rows.length);
    for (const row of rows) {
      assert.ok([0,6].includes(row.day.getWeek().getIndex()));
      assert.deepEqual(row.hits,['宜 祭祀','宜 祈福']);
      assert.ok(!filter.excluded.includes(row.reading.clash));
      assert.ok(!row.hours.some(h => ['申','酉'].includes(h)));
    }
    const empty = goodDays({...filter,weekends:false},new MasterSungCalendar([]));
    assert.equal(empty.rows.length,0);
    assert.equal(empty.missing,71);
    assert.throws(() => goodDays({...filter,to:'2022-03-01'},'folk'),RangeError);
    assert.throws(() => goodDays({...filter,to:'2030-03-01'},'folk'),RangeError);
  });
  it('does not attach a local timezone offset or drop a leap month', () => {
    const birth = solar('2023-03-22');
    assert.equal(birth.getLunarDay().getLunarMonth().getMonthWithLeap(),-2);
    assert.equal(iso(LunarDay.fromYmd(2023,-2,1).getSolarDay()),'2023-03-22');
    const next = birthdays(birth,2024,1);
    assert.equal(next[0].date,'2024-03-10');
    const longMonth = LunarDay.fromYmd(2024,12,1).getSolarDay();
    assert.equal(birthdays(longMonth,2024,1)[0].date,'2024-12-31');
    const thirty = LunarDay.fromYmd(2023,12,30).getSolarDay();
    assert.deepEqual(birthdays(thirty,2024,1).map(r=>r.date),['2025-01-28','2025-01-29']);
    assert.equal(birthdays(thirty,2024,1,'both','next')[0].lunar,'正月初一');
    const repeats = birthdays(birth,2024,40).filter(r=>r.lunar==='闰二月初一');
    assert.ok(repeats.length);
    assert.equal(birthdays(birth,repeats[0].year,1,'regular').length,1);
    assert.equal(birthdays(birth,repeats[0].year,1,'leap')[0].lunar,'闰二月初一');
  });
  it('splits the Tai Sui year at the winter solstice, including the following January', () => {
    const t = taiSui(2026);
    assert.deepEqual(t.signs,{值:['马'],冲:['鼠'],刑:['马'],害:['牛']});
    assert.deepEqual(t.she,{from:'2026-02-04',to:'2026-12-21',actions:['祭祀','祈福']});
    assert.deepEqual(t.huan,{from:'2026-12-22',to:'2027-02-03',actions:['祭祀']});
    assert.equal(iso(solar(t.huan.to).next(1)),taiSui(2027).she.from);
  });
  it('preserves lunar year worship dates across Gregorian boundaries and export filters', () => {
    const {months,festivals} = worshipYear(2025);
    assert.equal(months.length,13);
    assert.equal(months[6].dates[0],'2025-07-25');
    assert.ok(months.at(-1).dates[2].startsWith('2026-'));
    assert.equal(worshipYear(2025,false).months.length,12);
    assert.ok(festivals.some(f=>f.name.includes('观音')));
    const rows = regionalYear(['HK','US'],2025).filter(r=>r.types.includes('worship'));
    assert.ok(rows.every(r=>r.regions.join()==='HK' && iso(solar(r.date).next(1))===r.end));
    assert.ok(rows.some(r=>r.date==='2025-07-25'));
  });
  it('allows independent estimates outside the selected edition and tracks regional birthdays', () => {
    const a = DayAlmanac.fromYmd(2027,1,5);
    const rows = hourDetails(a,null,'fengshui');
    assert.equal(rows.map(h=>h.grade).join(''),'凶吉凶中吉吉凶吉吉吉中中');
    assert.ok(rows[6].marks.includes('月破'));
    assert.ok(!rows[7].marks.includes('月破'));
    assert.ok(hourDetails(a,null,'mastersung-estimate')[7].marks.includes('月破'));
    assert.ok(hourDetails(a,null).every(h=>h.grade==='—'));
    assert.ok(worshipYear(2027).festivals.some(f=>f.date==='2027-12-24' && f.source==='regional-deity'));
    assert.ok(regionalYear(['HK'],2027).some(r=>r.date==='2027-01-04' && r.types.includes('deity')
      && r.name==='普庵祖师诞'));
  });
  it('ties the hourly list and daily export to the selected engine', () => {
    const a = DayAlmanac.fromYmd(2026,12,12);
    for(const method of ['tyme','cnlunar','folk','weighted']) {
      const r = a.getTungShing(method), hours = hourDetails(a,r);
      assert.equal(hours.length,12);
      assert.equal(hours[0].time,'23:00–00:59');
      assert.equal(hours.at(-1).time,'21:00–22:59');
      assert.deepEqual(hours.filter(h=>h.grade==='吉').map(h=>h.name),r.luckyHours);
    }
    const row = chinaExtras(2026,'almanac','cnlunar').find(r=>r.date==='2026-12-12'&&r.types.includes('almanacDay'));
    assert.ok(row.detail.includes(a.getTungShing('cnlunar').recommends.join('、')));
    assert.ok(row.detail.includes('吉时：' + a.getTungShing('cnlunar').luckyHours.join('、')));
    assert.ok(row.detail.includes('阳贵南、阴贵东北'));
  });
  it('ships a sorted, reproducible snapshot and reports known source differences', () => {
    const raw = readFileSync(new URL('../docs/mastersung.json',import.meta.url),'utf8');
    const records = JSON.parse(raw);
    assert.equal(renderSnapshot(records),raw.replace(/\r\n/g,'\n'));
    const report = inspectSung(records);
    assert.deepEqual(report.gaps,['2015-04-15','2015-04-25']);
    assert.equal(report.differences.length,57);
    assert.ok(report.differences.every(d=>d.date<'2025-01-01'));
    assert.deepEqual(MasterSungCalendar.getBuiltin().getDates(),records.map(row=>row.date));
  });
  it('checks imported coverage including leap days and keeps source differences visible', () => {
    const sample = {date:'2024-02-29', lunar:'丁巳日', grade:'', clash:'兔', recommends:[], avoids:[], caution:'',
      luckyHours:[], joy:'', wealth:'', noble:'', note:''};
    const report = inspectSung([sample],'2024-02-27','2024-03-01');
    assert.equal(report.total,1);
    assert.equal(report.missing,3);
    assert.deepEqual(report.gaps,['2024-02-27..2024-02-28','2024-03-01']);
    assert.equal(report.differences[0].date,'2024-02-29');
    assert.equal(report.differences[0].clash,'兔');
  });
  it('checks the public page date and keeps explicit cautions separate from unavailable days', () => {
    const html = '<div class="almanac_block"><li class="date_west">2027年6月1日</li><li class="date_lunar">辛亥日</li>' +
      '<li class="zodiac">属<label>蛇</label>犯冲</li><li class="luck"><span>不吉</span></li><div class="taboo dos"></div>' +
      '<div class="taboo donts"></div><div class="taboo badDay">日值月破大事勿用</div><div class="time"><dd>(寅时) 03时 至 05时</dd></div>' +
      '<div class="direction"><dd></dd><dd>正东</dd><dd></dd></div></div>';
    assert.equal(parseSung(html,'2027-06-01').caution,'日值月破大事勿用');
    assert.throws(()=>parseSung(html,'2027-06-02'),/Wrong date/);
    assert.equal(parseSung('<div class="almanac_block"><h3>没有记录</h3></div>','2028-12-31'),null);
    assert.throws(()=>parseSung('Too many requests','2026-01-01'));
  });
});
