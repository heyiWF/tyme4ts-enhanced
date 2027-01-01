import {deepStrictEqual, equal, throws} from 'node:assert';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {DayAlmanac, HourBoundary, HourFortuneMethod, SolarDay} from '../lib';

const paper = (a: DayAlmanac, boundary?: HourBoundary) =>
    a.getHourFortunes('fengshui', boundary).map(h => h.getName()).join('');

describe('通胜各时辰推演', () => {
    it('checks all 364 printed tables against the independent 2027 transcription', () => {
        // 正月初一另印焚香和出行提示，没有十二时辰表。
        const rows = readFileSync(join(__dirname, 'fixtures/fengshui-hours-2027.txt'), 'utf8').trim().split(/\r?\n/);
        equal(rows.length, 364);
        const changes: string[] = [];
        let matchingCells = 0;
        const start = SolarDay.fromYmd(2027, 1, 1);
        rows.forEach((line, i) => {
            const [iso, printed] = line.split(' ');
            const day = SolarDay.fromYmd(...iso.split('-').map(Number) as [number, number, number]);
            equal(day.subtract(start), i < 36 ? i : i + 1);
            equal(printed.length, 12);
            const result = paper(DayAlmanac.fromSolarDay(day));
            equal(result.length, 12);
            matchingCells += Array.from(result).filter((c, j) => c === printed[j]).length;
            if (printed !== result) changes.push(iso + ' ' + result);
        });
        equal(matchingCells, 4359);
        // 不将个别印本异文推广到其他年份。
        deepStrictEqual(changes, [
            '2027-07-29 吉凶中凶吉吉吉吉吉中中凶',
            '2027-08-21 吉凶凶吉吉吉中吉凶吉中中',
            '2027-10-19 中凶吉吉凶吉吉中吉凶中中',
        ]);
    });

    it('honours both late and early transitions without mutating the default or the archive', () => {
        const a = DayAlmanac.fromYmd(2027, 1, 5);
        const original = a.getHourFortunes().map(String);
        equal(paper(a), '凶吉凶中吉吉凶吉吉吉中中');
        equal(paper(a), paper(a, 'start-hour'));
        equal(paper(a, 'solar-day')[7], '凶');
        equal(paper(a, 'both-months')[7], '凶');
        const spring = DayAlmanac.fromYmd(2027, 2, 4);
        equal(paper(spring), '中凶吉中吉中凶吉凶吉吉中');
        equal(paper(spring), paper(spring, 'solar-day'));
        equal(paper(spring, 'start-hour'), '凶中吉中吉中凶凶凶吉吉中');
        equal(paper(DayAlmanac.fromYmd(2027, 11, 8)), '中凶吉吉中凶吉中中凶吉中');
        deepStrictEqual(a.getHourFortunes().map(String), original);
        deepStrictEqual(a.getTungShing('mastersung')?.luckyHours, ['丑', '辰', '巳', '申', '酉']);
        throws(() => a.getHourFortunes('invalid' as HourFortuneMethod), RangeError);
        throws(() => paper(a, 'invalid' as HourBoundary), RangeError);
    });

    it('keeps overlapping conflicts, including both 五不遇 hours on 庚 and 己 days', () => {
        const rows = DayAlmanac.fromYmd(2027, 1, 1).getHourFortunes('fengshui');
        deepStrictEqual(rows[0].getConflicts(), ['岁破', '五不遇时']);
        deepStrictEqual(rows[10].getConflicts(), ['日破', '五不遇时']);
        equal(rows[6].getName(), '凶');
        rows[6].getConflicts().pop();
        deepStrictEqual(rows[6].getConflicts(), ['月破']);
        const tenth = DayAlmanac.fromYmd(2027, 1, 10).getHourFortunes('fengshui');
        deepStrictEqual(tenth[7].getConflicts(), ['月破', '日破']);
        deepStrictEqual(tenth.filter(h => h.getConflicts().includes('五不遇时'))
            .map(h => h.getHour().getSixtyCycle().getEarthBranch().getName()), ['丑', '亥']);
        for (const year of [1900, 2000, 2035, 2100]) {
            const a = DayAlmanac.fromYmd(year, 3, 1);
            equal(a.getTungShing('mastersung'), null);
            equal(paper(a).length, 12);
        }
    });

    it('reconstructs candidates from the 2005–2026 archive independently of the reference table', () => {
        const records = JSON.parse(readFileSync(join(__dirname, '../docs/mastersung.json'), 'utf8')) as
            Array<{date: string, luckyHours: string[]}>;
        const count = Array.from({length: 60}, () => new Map<string, number>());
        const start = SolarDay.fromYmd(2005, 1, 1);
        const firstIndex = start.getSixtyCycleDay().getSixtyCycle().getIndex();
        for (const {date, luckyHours} of records) {
            if (date < '2005' || date >= '2027') continue;
            const days = (Date.parse(date) - Date.UTC(2005, 0, 1)) / 86400000;
            const row = count[(firstIndex + days) % 60];
            for (const branch of luckyHours) row.set(branch, (row.get(branch) || 0) + 1);
        }
        // 多取几个月，让受月破遮挡的候选时也能复核。
        for (let i = 0; i < 365; i++) {
            const a = DayAlmanac.fromSolarDay(SolarDay.fromYmd(2034, 1, 1).next(i));
            const row = count[a.getSixtyCycleDay().getSixtyCycle().getIndex()];
            for (const h of a.getHourFortunes('mastersung-estimate')) {
                const branch = h.getHour().getSixtyCycle().getEarthBranch().getName();
                equal(h.getGrade(), h.getConflicts().length ? 2 : (row.get(branch) || 0) >= 50 ? 0 : 1);
            }
        }
    });

    it('compares estimated lucky hours against 396 records outside the fitting range', () => {
        const start = SolarDay.fromYmd(2027, 1, 1);
        const differences: string[] = [];
        for (let i = 0; i < 396; i++) {
            const a = DayAlmanac.fromSolarDay(start.next(i));
            const lucky = a.getHourFortunes('mastersung-estimate').filter(h => h.getGrade() === 0)
                .map(h => h.getHour().getSixtyCycle().getEarthBranch().getName()).join('');
            const recorded = a.getTungShing('mastersung')!.luckyHours.join('');
            if (recorded !== lucky) differences.push([i, recorded, lucky].join('/'));
        }
        deepStrictEqual(differences, ['59//子寅卯午未']);
    });
});
