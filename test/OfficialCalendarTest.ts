import {suite, test} from '@testdeck/mocha';
import {deepEqual, equal, ok, throws} from 'assert';
import {readFileSync} from 'fs';
import {HolidayCalendar, OfficialHolidayCalendar, SolarDay} from '../lib';

@suite
class OfficialCalendarTest {
    @test
    china2027NoticeMatchesExistingEncoding(): void {
        const expected = OfficialHolidayCalendar.create('CN', 2027).getDataset().days;
        const actual = HolidayCalendar.create('CN').getDays(2027, true).map(h => {
            const d = h.getDay();
            return {date: `${d.getYear()}-${String(d.getMonth()).padStart(2, '0')}-${String(d.getDay()).padStart(2, '0')}`, name: h.getName(), ...(h.isWork() ? {work: true} : {})};
        });
        deepEqual(actual, expected);
        equal(expected.length, 34);
    }

    @test
    unrelatedObservedHolidayDoesNotAbsorbAnother(): void {
        const christmas = SolarDay.fromYmd(2022, 12, 25);
        const c = HolidayCalendar.create('GB');
        const title = c.getHoliday(christmas)!.getName();
        c.importJson(JSON.stringify({region: 'GB', days: [{date: '2022-12-27', name: '另一节日补假'}]}));
        equal(c.getHoliday(SolarDay.fromYmd(2022, 12, 28))!.getName(), title + '（补假）');
        const same = HolidayCalendar.create('GB');
        same.importJson(JSON.stringify({region: 'GB', days: [{date: '2022-12-27', name: title + '补假'}]}));
        equal(same.getHoliday(SolarDay.fromYmd(2022, 12, 28)), null);
    }

    @test
    japanSpecialYears(): void {
        equal(OfficialHolidayCalendar.getAvailableYears('jp').length, 73);
        const jp = (y: number, m: number, d: number) => OfficialHolidayCalendar.create('JP', y).getHoliday(SolarDay.fromYmd(y, m, d));
        for (const d of [[2019, 4, 30], [2019, 5, 1], [2019, 5, 2], [2019, 10, 22], [2020, 7, 23], [2020, 7, 24], [2020, 8, 10], [2021, 7, 22], [2021, 7, 23], [2021, 8, 8], [2021, 8, 9]]) ok(jp(d[0], d[1], d[2]), d.join('-'));
        for (const d of [[2019, 12, 23], [2020, 7, 20], [2020, 8, 11], [2020, 10, 12], [2021, 7, 19], [2021, 8, 11], [2021, 10, 11]]) equal(jp(d[0], d[1], d[2]), null, d.join('-'));
        equal(jp(1955, 1, 15)!.getName(), '成人の日');
        equal(jp(2026, 9, 22)!.getName(), '休日');
    }

    @test
    taiwanOfficeSchedule(): void {
        const c = OfficialHolidayCalendar.create('TW', 2025);
        equal(c.getDays().length, 118);
        equal(c.getHoliday(SolarDay.fromYmd(2025, 2, 8))!.isWork(), true);
        equal(c.getHoliday(SolarDay.fromYmd(2025, 5, 1)), null);
        for (const [m, d] of [[9, 29], [10, 24], [12, 25]]) ok(c.getHoliday(SolarDay.fromYmd(2025, m, d)));
        const next = OfficialHolidayCalendar.create('TW', 2026);
        equal(next.getDays().length, 120);
        ok(next.getHoliday(SolarDay.fromYmd(2026, 5, 1)));
        equal(next.getDays(true).filter(h => h.isWork()).length, 0);
        const year2027 = OfficialHolidayCalendar.create('TW', 2027);
        equal(year2027.getDays(true).length, 121);
        equal(year2027.getDays(true).some(h => h.isWork()), false);
        equal(year2027.getHoliday(SolarDay.fromYmd(2027, 2, 10))!.getName(), '春节补假');
        equal(year2027.getHoliday(SolarDay.fromYmd(2027, 4, 6))!.getName(), '儿童节补假');
        equal(year2027.getHoliday(SolarDay.fromYmd(2027, 12, 31))!.getName(), '开国纪念日补假');
    }

    @test
    newlyVerifiedDatasets(): void {
        // 新疆、宁夏 2027 年度公告与越南 2027 公职人员休假安排
        const xj = OfficialHolidayCalendar.create('CN-XJ', 2027);
        equal(xj.getDays().length, 35);
        equal(xj.getDays(true).filter(h => h.isWork()).length, 5);
        equal(xj.getHoliday(SolarDay.fromYmd(2027, 3, 10))!.getName(), '肉孜节');
        equal(xj.getHoliday(SolarDay.fromYmd(2027, 10, 9))!.isWork(), true);
        const nx = OfficialHolidayCalendar.create('CN-NX', 2027);
        equal(nx.getDays().length, 33);
        equal(nx.getHoliday(SolarDay.fromYmd(2027, 3, 11))!.getName(), '开斋节');
        equal(nx.getHoliday(SolarDay.fromYmd(2027, 5, 18))!.getName(), '古尔邦节');
        const vn = OfficialHolidayCalendar.create('VN', 2027);
        equal(vn.getDays().length, 23);
        equal(vn.getDays(true).some(h => h.isWork()), false);
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 1, 3))!.getName(), '元旦');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 2, 4))!.getName(), '春节');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 2, 10))!.getName(), '春节');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 4, 16))!.getName(), '雄王忌日');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 5, 3))!.getName(), '劳动节');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 7, 27))!.getName(), '荣军烈士日');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 9, 5))!.getName(), '国庆日');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 11, 24))!.getName(), '越南文化日');
        equal(vn.getHoliday(SolarDay.fromYmd(2027, 5, 4)), null);
        // 越南规则日历仍按规则推算，不被年度表改变
        equal(HolidayCalendar.of('VN').getHoliday(SolarDay.fromYmd(2027, 1, 2)), null);
        // 斯里兰卡 2025、2026 升格为已核验年度表
        equal(OfficialHolidayCalendar.create('LK', 2025).getDays().length, 25);
        const lk = OfficialHolidayCalendar.create('LK', 2026);
        equal(lk.getDays().length, 25);
        equal(lk.getHoliday(SolarDay.fromYmd(2026, 5, 2)), null);
        equal(lk.getHoliday(SolarDay.fromYmd(2026, 5, 31))!.getName(), '卫塞节次日');
    }

    @test
    opmActualCalendarYearAndScope(): void {
        for (const year of [2021, 2027]) {
            const c = OfficialHolidayCalendar.create('US', year);
            ok(c.getHoliday(SolarDay.fromYmd(year, 12, 31)));
            equal(c.getHoliday(SolarDay.fromYmd(year, 12, 25)), null);
            equal(c.getDays().length, 12);
        }
        equal(OfficialHolidayCalendar.create('US', 2021).getHoliday(SolarDay.fromYmd(2021, 1, 20)), null);
        const source = JSON.parse(readFileSync('scripts/fixtures/opm-holidays.json', 'utf8'));
        const expected: {[year: number]: string[]} = {};
        for (const rows of Object.values(source.schedules) as {date: string, name: string}[][]) {
            for (const row of rows) {
                if (row.name === 'Inauguration Day') continue;
                const year = Number(row.date.slice(0, 4));
                (expected[year] || (expected[year] = [])).push(row.date);
            }
        }
        for (const year of OfficialHolidayCalendar.getAvailableYears('US')) {
            deepEqual(OfficialHolidayCalendar.create('US', year).getDataset().days.map(d => d.date), expected[year].sort());
        }
    }

    @test
    missingAndMutableDataCannotMasqueradeAsVerified(): void {
        throws(() => OfficialHolidayCalendar.create('JP', 2028));
        throws(() => OfficialHolidayCalendar.create('MY', 2026));
        throws(() => OfficialHolidayCalendar.create('US', 2026.5));
        const calendar = OfficialHolidayCalendar.create('SG', 2025);
        equal(calendar.getHoliday(SolarDay.fromYmd(2025, 8, 11)), null);
        throws(() => calendar.getHoliday(SolarDay.fromYmd(2026, 1, 1)));
        const copy = calendar.getDataset();
        copy.days.length = 0;
        equal(OfficialHolidayCalendar.create('SG', 2025).getDays().length, 12);
        equal(OfficialHolidayCalendar.create('CN-NX', 2026).getHoliday(SolarDay.fromYmd(2026, 2, 28))!.isWork(), true);
    }
}
