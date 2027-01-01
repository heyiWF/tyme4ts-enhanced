import {SixtyCycle} from './basic';
import {SixtyCycleDay, SixtyCycleHour, SolarTime} from '../calendar/core';
import {HourFortune} from './extra';

export type HourFortuneMethod = 'tyme' | 'fengshui' | 'mastersung-estimate';
export type HourBoundary = 'noon' | 'start-hour' | 'solar-day' | 'both-months';
export type HourConflict = '岁破' | '月破' | '日破' | '五不遇时';

// 甲子起，每行六日。2005–2026 年内置通胜实录按日柱统计，同一时支至少出现 50 次才计入。
// 只保存候选时支，年、月、日冲及五不遇时在查询时排除。
const CANDIDATES: readonly string[] = [
    '子丑寅辰未申', '子丑寅卯申酉', '子卯午酉', '寅午未', '丑卯巳未申酉', '子寅午未申',
    '丑寅午未申酉', '寅卯巳午申', '子丑卯辰巳未酉', '子丑寅辰巳申', '丑寅卯巳未', '子丑寅卯未',
    '子丑巳酉戌亥', '子巳午酉亥', '丑卯辰巳午未', '子寅卯午未', '丑寅辰巳午未亥', '丑寅巳午未戌',
    '丑寅卯巳未亥', '子寅卯巳午戌', '子丑辰巳未申酉', '子丑寅辰申酉', '子寅卯巳申酉戌亥', '丑寅午未酉戌亥',
    '丑卯辰巳申酉', '子寅卯巳申酉', '丑寅卯辰', '寅卯巳午戌', '丑寅卯巳酉亥', '子卯辰巳申戌',
    '丑寅未酉', '子寅卯申戌亥', '子丑巳未申酉戌亥', '丑午未酉亥', '丑卯午未申', '子寅卯午未申',
    '丑未申酉', '丑寅卯巳午申亥', '丑寅卯未戌', '子寅卯戌', '子丑寅辰未酉亥', '子丑申酉戌',
    '巳午申酉戌亥', '巳午未酉亥', '丑辰巳未申', '子辰巳午未申', '丑午未申', '丑寅卯午未戌',
    '子丑寅卯辰巳未', '子丑辰巳申酉戌', '寅辰未酉戌', '寅卯未申戌亥', '巳申酉亥', '丑巳午未酉戌',
    '卯巳未申酉', '寅卯巳午未申', '丑辰巳午未申', '寅辰巳午', '寅卯巳未戌亥', '寅卯辰午戌亥',
];

// 2027 年《风生水起》同一日柱多次重复出现的增补。个别日页的异文不作通则。
const PAPER_ADDITIONS: Readonly<Record<number, string>> = {
    3: '亥', 11: '申', 26: '未', 49: '卯', 51: '子',
};

type Pillars = Pick<SixtyCycleDay, 'getYear' | 'getMonth'>;

function pillars(day: SixtyCycleDay, start: SixtyCycleHour, boundary: HourBoundary): Pillars[] {
    switch (boundary) {
        case 'solar-day': return [day];
        case 'start-hour': return [start];
        case 'both-months': return [start, day];
        case 'noon': {
            const d = day.getSolarDay();
            return [SolarTime.fromYmdHms(d.getYear(), d.getMonth(), d.getDay(), 12, 0, 0).getSixtyCycleHour()];
        }
        default: throw new RangeError('未知交节口径 ' + boundary);
    }
}

/**
 * 通胜择时推演。getName() 和 getGrade() 返回三级结果。
 * getLuck()、贵人、禄、合仍为独立的黄黑道及神煞信息。
 */
export class AlmanacHourFortune extends HourFortune {
    private constructor(hour: SixtyCycleHour, private readonly candidate: boolean,
                        private readonly conflicts: HourConflict[]) {
        super(hour);
    }

    /** 一天共用同一组年、月柱，避免在十二时辰中途换月。 */
    static fromDay(day: SixtyCycleDay, method: Exclude<HourFortuneMethod, 'tyme'>,
                   boundary: HourBoundary = method === 'fengshui' ? 'noon' : 'both-months'): AlmanacHourFortune[] {
        if (method !== 'fengshui' && method !== 'mastersung-estimate') {
            throw new RangeError('未知择时方法 ' + method);
        }
        const hours = day.getHours();
        const cycle = day.getSixtyCycle();
        const index = cycle.getIndex();
        const bases = pillars(day, hours[0], boundary);
        const candidates = CANDIDATES[index] + (method === 'fengshui' ? PAPER_ADDITIONS[index] || '' : '');
        return hours.map(hour => {
            const h = hour.getSixtyCycle();
            const branch = h.getEarthBranch();
            const clashes = (pillar: SixtyCycle) => branch.equals(pillar.getEarthBranch().getOpposite());
            const conflicts: HourConflict[] = [];
            if (bases.some(p => clashes(p.getYear()))) conflicts.push('岁破');
            if (bases.some(p => clashes(p.getMonth()))) conflicts.push('月破');
            if (clashes(cycle)) conflicts.push('日破');
            // 时干克日干且阴阳相同。己、庚日一天内会遇到两次。
            if (h.getHeavenStem().equals(cycle.getHeavenStem().next(6))) conflicts.push('五不遇时');
            return new AlmanacHourFortune(hour, candidates.includes(branch.getName()), conflicts);
        });
    }

    getConflicts(): HourConflict[] {
        return this.conflicts.slice();
    }

    getGrade(): number {
        return this.conflicts.length ? 2 : this.candidate ? 0 : 1;
    }
}
