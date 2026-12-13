/** Resumable update of the built-in snapshot. The public date page redirects HTTPS to HTTP.
 * Never execute page scripts, send cookies or follow redirects. */
import {readFileSync, existsSync, writeFileSync, renameSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {execFileSync} from 'node:child_process';
import {MasterSungCalendar} from '../docs/tyme.mjs';

const source = 'http://www.mastersung.com/almanac/index?date=';
const clean = text => text.replace(/<[^>]+>|&nbsp;|\s+/g, '');
function field(html, name, tag = 'div') {
  const value = new RegExp('<' + tag + ' class="' + name + '">([\\s\\S]*?)</' + tag + '>').exec(html);
  if (!value) throw new Error('Missing field ' + name);
  return value[1];
}
export function parseSung(html, date) {
  if (html.includes('没有记录</h3>') && html.includes('class="almanac_block"')) return null;
  const [year, month, day] = date.split('-').map(Number);
  if (clean(field(html, 'date_west', 'li')) !== year + '年' + month + '月' + day + '日') throw new Error('Wrong date ' + date);
  const items = name => Array.from(field(html, 'taboo ' + name).matchAll(/<li>(.*?)<\/li>/g), m => clean(m[1]));
  const hours = Array.from(field(html,'time').matchAll(/<dd>\s*\((.)时\)/g), m => m[1]);
  const directions = Array.from(field(html,'direction').matchAll(/<dd>(.*?)<\/dd>/g), m => clean(m[1]));
  const clash = /<label>(.)<\/label>/.exec(field(html,'zodiac','li'))?.[1];
  if (!clash || directions.length !== 3 || field(html,'time').split('<dd>').length !== hours.length + 1) throw new Error('Incomplete page ' + date);
  return {date, lunar: clean(field(html,'date_lunar','li')), grade: clean(field(html,'luck','li')), clash,
    recommends: items('dos'), avoids: items('donts'), caution: clean(field(html,'taboo badDay')),
    luckyHours: hours, joy: directions[0], wealth: directions[1], noble: directions[2],
    note: clean(/<li class="solarTerms">([^]*?)<\/li>/.exec(html)?.[1] || '')};
}

export function renderSnapshot(rows) {
  return '[\n' + [...rows].sort((a,b)=>a.date.localeCompare(b.date)).map(r=>'  ' + JSON.stringify(r)).join(',\n') + '\n]\n';
}

function iso(day) { return day.toISOString().slice(0, 10); }
async function collect(args) {
  const file = 'docs/mastersung.json';
  const saved = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : [];
  // Reject an invalid cache (including duplicate dates) before any replacement.
  new MasterSungCalendar(saved);
  const rows = new Map(saved.map(row => [row.date,row]));
  const unavailable = new Set();
  let next = 0;
  for (const range of args) {
    const [from,to = from,extra] = range.split('..');
    const start = new Date(from), end = new Date(to);
    if (extra !== undefined || iso(start) !== from || iso(end) !== to || start > end) throw new Error('Expected YYYY-MM-DD[..YYYY-MM-DD]');
    let consecutiveEmpty = 0;
    for (let day = start; day <= end; day.setUTCDate(day.getUTCDate() + 1)) {
      const key = iso(day);
      if (rows.has(key)) { consecutiveEmpty = 0; continue; }
      if (unavailable.has(key)) continue;
      await sleep(Math.max(0,next - Date.now()));
      next = Date.now() + 2500;
      let response;
      for (let attempt = 0; ; attempt++) {
        try {
          response = execFileSync('curl', ['-q','-sS','--max-time','30','-w','%{http_code}',
            source + key.split('-').map(Number).join('-')], {encoding:'utf8', windowsHide:true});
          break;
        } catch (error) {
          if (attempt >= 2 || ![28,52].includes(error.status) || error.stdout !== '000') throw error;
          await sleep(60000 * (attempt + 1));
          next = Date.now() + 2500;
        }
      }
      if (!response.endsWith('200')) throw new Error(key + ' HTTP ' + response.slice(-3) + ', stopped.');
      const row = parseSung(response.slice(0,-3),key);
      if (!row) {
        unavailable.add(key);
        console.log(key, 'No record');
        // An isolated missing day (e.g. 2015-04-15) need not end a valid year.
        if (++consecutiveEmpty >= 2) {
          console.log('Two consecutive empty days, stopping this interval');
          break;
        }
        continue;
      }
      consecutiveEmpty = 0;
      new MasterSungCalendar([row]);
      rows.set(key,row);
      writeFileSync(file + '.tmp',renderSnapshot([...rows.values()]));
      renameSync(file + '.tmp',file);
      if (rows.size % 30 === 0 || day.getTime() === end.getTime()) console.log(key, rows.size);
    }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await collect(process.argv.slice(2));
