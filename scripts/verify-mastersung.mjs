/** Offline check of the built-in snapshot. Never fetch or silently replace a record. */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {DayAlmanac, MasterSungCalendar} from '../docs/tyme.mjs';
import {iso, solar} from '../docs/almanac-tools.mjs';

export function inspectSung(records, from, to) {
  const calendar = new MasterSungCalendar(records);
  const dates = calendar.getDates();
  if (!dates.length) throw new Error('没有逐日记录');
  const first = solar(from || dates[0]), last = solar(to || dates.at(-1));
  if (last.isBefore(first)) throw new RangeError('结束日期早于开始日期');
  const years = new Map(), gaps = [], differences = [];
  let start, previous, total = 0, missing = 0;
  function closeGap() {
    if (start) gaps.push(start === previous ? start : start + '..' + previous);
    start = undefined;
  }
  const rows = new Map(records.map(r => [r.date,r]));
  for (let day = first; !day.isAfter(last); day = day.next(1)) {
    const date = iso(day), row = rows.get(date), year = day.getYear();
    if (!years.has(year)) years.set(year,{count:0,expected:0});
    const stats = years.get(year);
    stats.expected++;
    if (!row) {
      start ||= date;
      previous = date;
      missing++;
      continue;
    }
    closeGap();
    stats.count++;
    total++;
    const {discrepancies} = DayAlmanac.fromSolarDay(day).getTungShing(calendar);
    if (discrepancies.length) {
      differences.push({date, lunar:row.lunar, clash:row.clash, discrepancies});
    }
  }
  closeGap();
  return {from:iso(first),to:iso(last),total,missing,years:Object.fromEntries(years),gaps,differences};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = JSON.parse(readFileSync('docs/mastersung.json','utf8'));
  const report = inspectSung(rows,process.argv[2],process.argv[3]);
  console.log(JSON.stringify(report,null,2));
  if (report.missing || report.differences.length) process.exitCode = 1;
}
