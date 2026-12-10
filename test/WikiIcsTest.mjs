import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chinaExtras, chinaTypes, chinaWorkTiming, exportRegions, importDataset, regionalYear, selectEvents, sourceLabels} from '../docs/ics-events.mjs';
import {Festivals, HolidayCalendar, SolarDay} from '../docs/tyme.mjs';

const year = (...regions) => regionalYear(regions, 2026);
const chinaYear = (value) => regionalYear(['CN'], value, {china: true});
const select = (rows, ...types) => selectEvents(rows, new Set(types), new Set(Object.keys(sourceLabels)), true);

describe('Wiki ICS regional export', () => {
    it('assigns every built-in source entry an explicit jurisdiction or international scope', () => {
        for (let d = SolarDay.fromYmd(2026, 1, 1); d.getYear() === 2026; d = d.next(1)) {
            for (const e of Festivals.getSourceEntries(d, true)) {
                const regions = e.getRegions();
                assert.ok(regions.length && regions.every(r => r === '*' || exportRegions.includes(r)), e.getName());
            }
        }
    });

    it('exports all 24 terms independently of traditional festivals', () => {
        const terms = select(year('CN'), 'term');
        assert.equal(terms.length, 24);
        assert.ok(terms.some(e => e.name === '清明') && terms.some(e => e.name === '冬至'));
    });

    it('uses only the US calendar for US public holidays, including dates coinciding with Chinese notices', () => {
        const rows = year('US');
        assert.deepEqual(select(rows, 'holiday').map(e => e.name), HolidayCalendar.of('US').getDays(2026).map(h => h.getName()));
        assert.ok(rows.filter(r => r.holiday).every(r => r.group === 'rule'));
        assert.deepEqual(select(rows, 'term', 'lunar', 'taoist', 'activity'), []);
    });

    it('shares only applicable events across regions and inherits national festival scope in subdivisions', () => {
        const events = select(year('SG', 'CN-GX', 'US-TX'), 'lunar', 'activity', 'international');
        assert.deepEqual([...events.find(e => e.name === '中秋节').regions].sort(), ['CN-GX', 'SG']);
        assert.deepEqual([...events.find(e => e.name === '全国科普月').regions], ['CN-GX']);
        assert.equal(events.find(e => e.name === '世界水日').regions.size, 3);
    });

    it('supports festival-only regions and limits foreign calendars to mapped regions', () => {
        assert.ok(select(year('IL'), 'hebrew').length);
        assert.ok(select(year('IN'), 'indian').length);
        assert.ok(select(year('IR'), 'persian').length);
        assert.ok(select(year('CN-NX'), 'islamic').length);
        assert.deepEqual(select(year('CN'), 'hebrew', 'indian', 'persian', 'islamic'), []);
    });

    it('lets users export workdays independently of days off', () => {
        const rows = year('CN');
        assert.deepEqual(select(rows, 'work').map(e => e.name), HolidayCalendar.of('CN').getDays(2026, true).filter(h => h.isWork()).map(h => h.getName()));
        assert.ok(select(rows, 'holiday').every(e => !e.work));
    });

    it('recognizes official observances even when their published names or dates differ from the rule table', () => {
        for (const code of ['GB', 'SG']) {
            const file = new URL('../data/holidays/' + code + '-2026.json', import.meta.url);
            importDataset(code, JSON.parse(readFileSync(file, 'utf8')));
        }
        const notices = new Set(['notice']);
        const events = (code, type) => selectEvents(regionalYear([code], 2026), new Set([type]), notices, true);
        assert.deepEqual(events('GB', 'easter').map(e => e.name), ['Good Friday', 'Easter Monday']);
        assert.deepEqual(events('SG', 'indian').map(e => [e.date, e.name]), [['2026-11-08', '排灯节']]);
        assert.deepEqual(events('SG', 'islamic').map(e => e.date), ['2026-03-21', '2026-05-27']);
    });

    it('keeps region, type and source together when merging events', () => {
        const base = {date: '2026-01-01', last: '2026-01-01', end: '2026-01-02', name: 'test', holiday: true};
        const rows = [
            {...base, regions: ['CN'], types: ['work'], group: 'notice', source: '公告', work: true},
            {...base, regions: ['HK'], types: ['holiday'], group: 'rule', source: '规则'},
        ];
        assert.equal(selectEvents(rows, new Set(['holiday']), new Set(['notice']), false).length, 0);
        const merged = select(rows, 'work', 'holiday');
        assert.equal(merged.length, 2);
        assert.deepEqual([...merged.find(e => e.work).regions], ['CN']);
    });

    it('retains exclusive end dates and excludes years without an announced activity', () => {
        const activity = select(year('CN'), 'activity').find(e => e.name === '全民阅读活动周');
        assert.equal(activity.date, '2026-04-20');
        assert.equal(activity.end, '2026-04-27');
        const previous = select(regionalYear(['CN'], 2024), 'activity');
        assert.deepEqual(previous, []);
    });

    it('labels every mainland holiday day with its period index and total', () => {
        const events = select(chinaYear(2026), 'holiday');
        const day = (date) => events.find(e => e.date === date);
        assert.deepEqual(day('2026-01-01').period, {label: '元旦', index: 1, total: 3, start: '2026-01-01', end: '2026-01-03'});
        assert.equal(day('2026-02-15').period.index, 1);
        assert.equal(day('2026-02-23').period.index, 9);
        assert.equal(day('2026-02-23').period.total, 9);
    });

    it('exports each mainland festival on its actual date as a one-day event', () => {
        const rows = regionalYear(['CN'], 2026, {china: 'festivalDay'});
        assert.deepEqual(chinaTypes('festivalDay'), ['holiday']);
        assert.deepEqual(chinaExtras(2026, 'festivalDay'), []);
        const events = select(rows, 'holiday', 'work');
        assert.deepEqual(events.map(e => [e.name, e.date]), [
            ['元旦', '2026-01-01'], ['春节', '2026-02-17'], ['清明节', '2026-04-05'],
            ['劳动节', '2026-05-01'], ['端午节', '2026-06-19'], ['中秋节', '2026-09-25'], ['国庆节', '2026-10-01'],
        ]);
        for (const event of events) {
            assert.equal(event.last, event.date);
            assert.equal(Date.parse(event.end) - Date.parse(event.date), 86400000);
            assert.ok(!event.work && !event.period);
        }
    });

    it('keeps both festivals when Mid-Autumn Festival falls on National Day', () => {
        const events = select(regionalYear(['CN'], 2020, {china: 'festivalDay'}), 'holiday');
        assert.deepEqual(new Set(events.filter(e => e.date === '2020-10-01').map(e => e.name)), new Set(['中秋节', '国庆节']));
    });

    it('groups mainland make-up workdays by their holiday', () => {
        const events = select(chinaYear(2026), 'work');
        const work = (date) => events.find(e => e.date === date);
        assert.deepEqual(work('2026-02-14').workPeriod, {label: '春节', index: 1, total: 2, start: '2026-02-14', end: '2026-02-28'});
        assert.equal(work('2026-02-28').workPeriod.index, 2);
        assert.equal(work('2026-09-20').workPeriod.label, '国庆节');
        assert.equal(work('2026-10-10').workPeriod.index, 2);
    });

    it('anchors shifts in Beijing time and preserves reminders at the start of work', () => {
        const timing = (start, end, minutes) => chinaWorkTiming('2026-01-04', start, end, minutes);
        assert.deepEqual(timing('00:15', '09:00', 0), {
            start: '20260103T161500Z', end: '20260104T010000Z', trigger: 'PT0M',
        });
        assert.equal(timing('09:00', '18:00', 60).trigger, '-PT60M');
        for (const end of ['08:59', '09:00', '']) assert.throws(() => timing('09:00', end, 0), RangeError);
        for (const minutes of [NaN, -1, 0.5, 10000]) assert.throws(() => timing('09:00', '18:00', minutes), RangeError);
    });

    it('joins adjacent mid-autumn and national-day holidays into one period', () => {
        const events = select(chinaYear(2023), 'holiday');
        const first = events.find(e => e.date === '2023-09-29'), last = events.find(e => e.date === '2023-10-06');
        assert.equal(first.period.label, '中秋节、国庆节');
        assert.equal(first.period.total, 8);
        assert.equal(last.period.index, 8);
    });

    it('keeps the generic mainland export free of daily period labels', () => {
        const events = select(year('CN'), 'holiday');
        assert.ok(events.length);
        assert.ok(events.every(e => !e.period && !e.workPeriod && !e.detail));
        assert.equal(events.find(e => e.date === '2026-01-01').name, '元旦');
    });

    it('exports a complete cross-year holiday once with an exclusive end, even for a single selected year', () => {
        const span = y => regionalYear(['CN'], y, {china: 'span'});
        const a = span(2023), b = span(2024);
        for (const rows of [a, b, [...a, ...b]]) {
            const events = select(rows, 'holiday', 'work');
            const newYear = events.filter(e => e.date === '2023-12-30');
            assert.equal(newYear.length, 1);
            assert.equal(newYear[0].last, '2024-01-01');
            assert.equal(newYear[0].end, '2024-01-02');
            assert.match(newYear[0].name, /元旦.*共3天/);
            assert.ok(events.filter(e => e.work).every(e => e.date === e.last));
        }
    });

    it('does not invent a holiday period or countdown from festival rules alone', () => {
        const events = select(regionalYear(['CN'], 2098, {china: 'holiday'}), 'holiday');
        assert.ok(events.length && events.every(e => !e.period));
        assert.deepEqual(chinaExtras(2098, 'countdown'), []);
    });

    it('adds countdown, lunar and almanac rows for the mainland preset', () => {
        const rows = chinaExtras(2026, 'full');
        assert.deepEqual([...new Set(rows.flatMap(r => r.types))].sort(), ['almanacDay', 'countdown', 'lunarDay']);
        assert.equal(rows.length, 365 * 3);
        const countdown = rows.find(r => r.types.includes('countdown') && r.date === '2026-01-01');
        assert.equal(countdown.name, '『今天元旦假期』');
        assert.equal(countdown.location, '「还有45天2026年春节假期」');
        const lunar = rows.find(r => r.types.includes('lunarDay') && r.date === '2026-02-17');
        assert.equal(lunar.name, '『农历正月初一』');
        assert.match(lunar.location, /^丙午年 马年 /);
        const almanac = rows.find(r => r.types.includes('almanacDay') && r.date === '2026-02-17');
        assert.match(almanac.detail, /^建除：/);
        assert.match(almanac.detail, /宜：/);
        assert.match(almanac.detail, /忌：/);
    });

    it('keeps non-mainland holiday labels untouched', () => {
        const events = select(regionalYear(['HK'], 2026), 'holiday');
        assert.ok(events.length && events.every(e => !e.period));
    });

    it('exposes the mainland preset type lists', () => {
        assert.deepEqual(chinaTypes('holiday'), ['holiday', 'work']);
        assert.ok(chinaTypes('full').includes('almanacDay'));
        assert.equal(chinaTypes('off'), null);
    });
});
