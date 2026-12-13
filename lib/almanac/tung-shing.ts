import type {DayAlmanac} from './day-almanac';
import {SolarDay} from '../calendar/core';
import {CnLunarRules} from './cnlunar';
import records from '../../docs/mastersung.json';

export type TungShingMethod = 'tyme' | 'cnlunar' | 'folk' | 'weighted' | 'mastersung';

export interface TungShingReading {
    method: TungShingMethod;
    recommends: string[];
    avoids: string[];
    clash: string;
    luckyHours: string[];
    directions: {joy: string, wealth: string, fortune?: string, noble?: string, yang?: string, yin?: string};
    goodGods?: string[];
    badGods?: string[];
    grade?: string;
    caution?: string;
    reason: string;
    note?: string;
    /** 逐日资料原载的农历及日干支。与基础历法不同的字段另行提示。 */
    sourceLunar?: string;
    discrepancies?: string[];
}

/** 宋韶光公开日页的逐日字段。空方位与空宜忌保持原意。 */
export interface MasterSungRecord {
    date: string;
    lunar: string;
    grade: string;
    clash: string;
    recommends: string[];
    avoids: string[];
    caution: string;
    luckyHours: string[];
    joy: string;
    wealth: string;
    noble: string;
    note: string;
}

function dateKey(day: SolarDay): string {
    return [day.getYear(), day.getMonth(), day.getDay()].map(v => v < 10 ? '0' + v : String(v)).join('-');
}

const text = (s: unknown): s is string => typeof s === 'string' && !/[<>]/.test(s) && !Array.from(s).some(c => c.charCodeAt(0) < 32) && s.length <= 128;
const list = (v: unknown) => Array.isArray(v) && v.length <= 128 && v.every(x => text(x) && x.length > 0);
const compass = /^(?:正?[东西南北]|[东西][南北]|-)?$/;

// 旧日页有繁简混排和「巿」异体。仅转换展示和匹配使用的词，不改动导入记录。
const variants: Record<string, string> = {
    巿:'市', 飾:'饰', 動:'动', 開:'开', 會:'会', 掃:'扫', 髮:'发', 魚:'鱼', 獵:'猎', 學:'学',
    訂:'订', 結:'结', 網:'网', 約:'约', 納:'纳', 財:'财', 醞:'酝', 釀:'酿', 種:'种', 倉:'仓',
    門:'门', 針:'针', 蓋:'盖', 補:'补', 產:'产', 築:'筑', 歲:'岁', 離:'离', 絕:'绝', 籣:'兰',
};
const simplified = (v: string) => Array.from(v, c => variants[c] || c).join('');

/** 独立的本地数据源，不联网，不影响其他调用方。 */
export class MasterSungCalendar {
    private readonly rows = new Map<string, MasterSungRecord>();
    private static builtin?: MasterSungCalendar;

    /** 只在首次查阅时建立索引。自定义导入不会替换内置表。 */
    static getBuiltin(): MasterSungCalendar {
        return this.builtin ??= new MasterSungCalendar(records);
    }

    constructor(records: MasterSungRecord[]) {
        if (!Array.isArray(records)) throw new TypeError('通胜数据应为逐日记录数组');
        for (const row of records) {
            if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
                ![row.date, row.lunar, row.grade, row.clash, row.caution, row.joy, row.wealth, row.noble, row.note].every(text) ||
                ![row.recommends, row.avoids, row.luckyHours].every(list) ||
                !/^[鼠牛虎兔龙蛇马羊猴鸡狗猪]$/.test(row.clash) ||
                !row.luckyHours.every(h => /^[子丑寅卯辰巳午未申酉戌亥]$/.test(h)) ||
                ![row.joy, row.wealth, row.noble].every(v => compass.test(v))) {
                throw new TypeError('宋韶光通胜字段无效');
            }
            const [y, m, d] = row.date.split('-').map(Number);
            if (this.rows.has(row.date) || dateKey(SolarDay.fromYmd(y, m, d)) !== row.date) {
                throw new RangeError('重复或无效的日期 ' + row.date);
            }
            this.rows.set(row.date, {...row, recommends: row.recommends.slice(), avoids: row.avoids.slice(), luckyHours: row.luckyHours.slice()});
        }
    }

    getDates(): string[] {
        return Array.from(this.rows.keys()).sort();
    }

    get(day: SolarDay): TungShingReading | null {
        const r = this.rows.get(dateKey(day));
        if (!r) return null;
        // 春节页有时把喜神、贵神写在新年特别说明里。仅认明确标出的方向。
        const direction = (name: string, title: string) => name && name !== '-' ? name :
            new RegExp(title + '(?:方位)?[：:]?([东西][南北]|正?[东西南北])').exec(r.note)?.[1] || '';
        const sc = day.getSixtyCycleDay(), cycle = sc.getSixtyCycle();
        const clash = cycle.getEarthBranch().getOpposite().getZodiac().getName();
        const discrepancies: string[] = [];
        const full = /^(.{2})年(.+月.+)日(.{2})日$/.exec(r.lunar);
        if (full) {
            const lunar = day.getLunarDay(), month = lunar.getLunarMonth();
            const year = month.getLunarYear().getSixtyCycle().getName(), date = month.getName() + lunar.getName();
            // Around New Year, a year stem can follow either Spring Festival or Beginning of Spring.
            if (full[1] !== year && full[1] !== sc.getYear().getName()) discrepancies.push('官网载' + full[1] + '年，Tyme 农历为' + year + '年');
            if (full[2] !== date) discrepancies.push('官网载' + full[2] + '，Tyme 为' + date);
        }
        if (!r.lunar.endsWith(cycle.getName() + '日')) discrepancies.push('官网载“' + r.lunar + '”，Tyme 为' + cycle.getName() + '日');
        if (clash !== r.clash) discrepancies.push('官网冲' + r.clash + '，Tyme 冲' + clash);
        return {method: 'mastersung', recommends: r.recommends.map(simplified), avoids: r.avoids.map(simplified),
            sourceLunar:r.lunar, discrepancies, clash:r.clash, grade:r.grade === '-' ? '' : r.grade,
            caution:simplified(r.caution), note:simplified(r.note), luckyHours:r.luckyHours.slice(),
            directions: {joy: direction(r.joy, '喜神'), wealth: direction(r.wealth, '财神'), noble: direction(r.noble, '贵神')},
            reason: '宋韶光官网逐日记录，空栏为原页未列。'};
    }
}

export type TungShingSource = TungShingMethod | MasterSungCalendar;

// 民间建除法和港式加权法共用基础用事。修正项为项目规则，并非某一出版物的原始算法。
function candidates(a: DayAlmanac) {
    const advice = a.getDutyAdvice(), sc = a.getSixtyCycleDay(), cycle = sc.getSixtyCycle();
    const stem = cycle.getHeavenStem().getIndex(), branch = cycle.getEarthBranch();
    const good = sc.getTwelveStar().getEcliptic().getLuck().getIndex() === 0;
    const taboo = ['开仓', '栽种', '修灶', '剃头', '受田', '破券', '经络', '酝酿', '开渠', '词讼'][stem];
    const avoid = ['问卜', '冠带', '祭祀', '穿井', '词讼', '出行', '苫盖', '服药', '安床', '宴会', '吃犬', '嫁娶'][branch.getIndex()];
    const combine = branch.getCombine().equals(sc.getMonth().getEarthBranch());
    const warnings = [a.isMonthBreak() && '月破', a.isYearBreak() && '岁破', a.isFourSeverance() && '四绝', a.isFourDeparture() && '四离'].filter(Boolean);
    return {yi: advice.getRecommends().split('、'), ji: advice.getAvoids().split('、'), good, taboo, avoid, combine,
        caution: warnings.length ? warnings.join('、') + '，大事勿用' : ''};
}

function folk(a: DayAlmanac) {
    const {yi, ji, good, taboo, avoid, combine, caution} = candidates(a);
    if (good) yi.push('出行', '会友');
    else ji.push('开市', '嫁娶');
    if (combine) yi.push('嫁娶', '交易');
    ji.push(taboo, avoid);
    if (caution) ji.push('嫁娶', '开市', '入宅', '动土', '出行');
    const avoids = Array.from(new Set(ji));
    return {recommends: Array.from(new Set(yi)).filter(x => !avoids.includes(x)), avoids, caution,
        reason: '建除为主，黄黑道、月六合、彭祖百忌及破日、离绝日修正。冲突从忌。'};
}

function weighted(a: DayAlmanac) {
    const {yi, ji, good, taboo, avoid, combine, caution} = candidates(a);
    const scores = new Map<string, number>();
    const vote = (items: string[], weight: number) => {
        for (const item of items) scores.set(item, (scores.get(item) || 0) + weight);
    };
    vote(yi, 30);
    vote(ji, -30);
    vote([taboo, avoid], -28);
    vote(['开市', '出行', '嫁娶', '交易'], good ? 25 : -25);
    if (combine) vote(['嫁娶', '交易'], 12);
    const sc = a.getSixtyCycleDay();
    for (const god of sc.getGods()) {
        const name = god.getName();
        if (['三合', '天喜', '天愿', '六合'].includes(name)) vote(['嫁娶', '会友', '纳采'], 12);
        if (['月德', '天德', '天赦', '天恩'].includes(name)) vote(['祈福', '祭祀', '出行'], 12);
        if (['劫煞', '灾煞', '月破', '月害', '月刑'].includes(name)) vote(['嫁娶', '开市', '出行', '动土'], -16);
    }
    // 每项最多计一次吉时佐证，避免多个时辰重复计分。
    const support = new Set<string>();
    for (const hour of a.getLuckyHours()) for (const item of hour.getRecommends()) support.add(item.getName());
    vote(Array.from(support), 10);
    const recommends: string[] = [], avoids: string[] = [];
    scores.forEach((score, name) => {
        if (score >= 24) recommends.push(name);
        if (score <= -24) avoids.push(name);
    });
    return {recommends, avoids, caution,
        reason: '本项目港式近似。建除、日干支禁忌、值神、凶煞、吉神、吉时加权，达到 ±2.4 才列出。'};
}

export function readTungShing(a: DayAlmanac, source: TungShingSource): TungShingReading | null {
    if (source === 'mastersung') return MasterSungCalendar.getBuiltin().get(a.getSolarDay());
    if (source instanceof MasterSungCalendar) return source.get(a.getSolarDay());
    const sc = a.getSixtyCycleDay(), stem = sc.getSixtyCycle().getHeavenStem();
    const directions = {joy: stem.getJoyDirection().getName(), wealth: stem.getWealthDirection().getName(),
        fortune: stem.getFortuneDirection().getName(), yang: stem.getYangDirection().getName(), yin: stem.getYinDirection().getName()};
    const clash = a.getClash().getZodiac().getName();
    if (source === 'cnlunar') {
        const rules = new CnLunarRules(a);
        directions.yang = ['西南','西南','西','西北','东北','北','南','东北','东','东南'][stem.getIndex()];
        directions.yin = ['东北','北','西北','西','西南','西南','东北','南','东南','东'][stem.getIndex()];
        return {method: source, recommends: rules.goodThing, avoids: rules.badThing, clash, directions,
            goodGods: rules.goodGodName, badGods: rules.badGodName, luckyHours: rules.luckyHours,
            reason: '协纪规则 · ' + rules.thingLevelName + (rules.todayLevelName === '无' ? '' : '。' + rules.todayLevelName)};
    }
    const gods = sc.getGods();
    const base = {method: source, directions, clash,
        goodGods: gods.filter(g => g.getLuck().getIndex() === 0).map(g => g.getName()),
        badGods: gods.filter(g => g.getLuck().getIndex() !== 0).map(g => g.getName()),
        luckyHours: a.getHourFortunes().filter(h => h.getGrade() === 0).map(h => h.getHour().getSixtyCycle().getEarthBranch().getName())};
    if (source === 'folk') return {...base, ...folk(a)};
    if (source === 'weighted') return {...base, ...weighted(a)};
    if (source !== 'tyme') throw new RangeError('未知通胜算法');
    return {...base, recommends: sc.getRecommends().map(t => t.getName()), avoids: sc.getAvoids().map(t => t.getName()),
        reason: 'Tyme 以节月地支与日干支查周期表。'};
}
