import {deepStrictEqual, equal, ok, throws} from 'node:assert';
import {createHash} from 'node:crypto';
import {DayAlmanac, MasterSungCalendar, OfficialHolidayCalendar, SolarDay} from '../lib';

describe('通胜版本', () => {
    it('keeps old Tyme calls intact when alternating sources', () => {
        const a = DayAlmanac.fromYmd(2026, 12, 12);
        const original = a.getTungShing();
        deepStrictEqual(original.recommends, a.getSixtyCycleDay().getRecommends().map(t => t.getName()));
        deepStrictEqual(original.avoids, a.getSixtyCycleDay().getAvoids().map(t => t.getName()));
        const cn = a.getTungShing('cnlunar'), folk = a.getTungShing('folk'), weighted = a.getTungShing('weighted');
        ok(cn.goodGods?.includes('天喜'));
        ok(cn.avoids.includes('安床'));
        ok(folk.recommends.includes('开市'));
        ok(weighted.recommends.includes('交易'));
        equal(new Set([original,cn,folk,weighted].map(x => x.recommends.join())).size, 4);
        cn.recommends.length = 0;
        ok(a.getTungShing('cnlunar').recommends.length > 0);
        deepStrictEqual(a.getTungShing(), original);
        throws(() => a.getTungShing('unknown' as 'tyme'), /未知/);
    });

    it('matches two full years of cnlunar-js 0.2.0 daily results', () => {
        // Independent reference: new Lunar(new Date(y, m-1, d, 12)) in Asia/Shanghai.
        // Hash JSON lines: goodThing, badThing, goodGodName, badGodName, first 12 lucky branches.
        const hash = createHash('sha256');
        let day = SolarDay.fromYmd(2026, 1, 1);
        while (day.getYear() < 2028) {
            const r = DayAlmanac.fromSolarDay(day).getTungShing('cnlunar');
            hash.update(JSON.stringify([r.recommends,r.avoids,r.goodGods,r.badGods,r.luckyHours]) + '\n');
            day = day.next(1);
        }
        equal(hash.digest('hex'), '04ed32bec667fb85c674b6997d5ac8518b35f1a530f5540b3759c9e993e0beb6');
    });

    it('uses the cnlunar day-stem tables for both noble directions', () => {
        const a = DayAlmanac.fromYmd(2026,12,12); // 庚申
        const {yang, yin} = a.getTungShing('cnlunar').directions;
        deepStrictEqual([yang, yin], ['南','东北']);
        deepStrictEqual([a.getTungShing().directions.yang, a.getTungShing().directions.yin], ['东北','西南']);
    });

    it('looks up the built-in archive without leaking mutations or custom imports', () => {
        const calendar = MasterSungCalendar.getBuiltin();
        const dates = calendar.getDates();
        equal(dates.length,8429);
        equal(dates[0],'2005-01-01');
        equal(dates[dates.length - 1],'2028-01-31');
        const a = DayAlmanac.fromYmd(2026,12,12);
        const r = a.getTungShing('mastersung');
        ok(r);
        ok(r.recommends.includes('交易'));
        r.recommends.length = 0;
        equal(a.getTungShing(new MasterSungCalendar([])),null);
        ok(a.getTungShing('mastersung')?.recommends.includes('交易'));
        for (const missing of ['2004-12-31','2015-04-15','2015-04-25','2028-02-01']) {
            const [y,m,d] = missing.split('-').map(Number);
            equal(DayAlmanac.fromYmd(y,m,d).getTungShing('mastersung'),null);
        }
    });

    it('exposes the daily fields without inferring the contents of an empty record', () => {
        const sample = {date:'2026-12-12', lunar:'丙午年十一月初四日庚申日', grade:'中吉', clash:'虎', recommends:['交易','开巿'],
            avoids:['动土'], luckyHours:['丑','辰','巳','未','申'], joy:'-', wealth:'正东', noble:'', caution:'', note:''};
        const calendar = new MasterSungCalendar([sample, {...sample,date:'2027-06-01',clash:'蛇',grade:'不吉',
            recommends:[],avoids:[],caution:'日值月破大事勿用'}]);
        sample.recommends.pop();
        const a = DayAlmanac.fromYmd(2026,12,12);
        const r = a.getTungShing(calendar);
        ok(r);
        deepStrictEqual(r.recommends,['交易','开市']);
        equal(r.directions.joy, '');
        equal(r.directions.wealth,'正东');
        deepStrictEqual(r.discrepancies,[]);
        const other = new MasterSungCalendar([{...sample, lunar:'辛酉日', clash:'鼠', recommends:['開巿','動土','會友'], caution:'日值歲破'}]);
        const changed = a.getTungShing(other);
        equal(changed?.sourceLunar,'辛酉日');
        equal(changed?.clash,'鼠');
        equal(changed?.discrepancies?.length,2);
        equal(changed?.caution,'日值岁破');
        deepStrictEqual(changed?.recommends,['开市','动土','会友']);
        const old = new MasterSungCalendar([{...sample, date:'2015-05-04', lunar:'甲申年正月初一日庚辰日', clash:'狗'}]);
        equal(old.get(SolarDay.fromYmd(2015,5,4))?.discrepancies?.length,2);
        const beforeSpring = SolarDay.fromYmd(2028,1,31);
        const cycle = beforeSpring.getSixtyCycleDay().getSixtyCycle();
        const crossover = new MasterSungCalendar([{...sample, date:'2028-01-31',
            lunar:'丁未年正月初六日' + cycle.getName() + '日', clash:cycle.getEarthBranch().getOpposite().getZodiac().getName()}]);
        deepStrictEqual(crossover.get(beforeSpring)?.discrepancies,[]);
        const special = new MasterSungCalendar([{...sample,note:'新春大吉喜神正南贵神正东财神正南'}]);
        deepStrictEqual(a.getTungShing(special)?.directions, {joy:'正南', wealth:'正东', noble:'正东'});
        equal(r.goodGods,undefined);
        r.luckyHours.length = 0;
        equal(a.getTungShing(calendar)?.luckyHours.length,5);
        const bad = DayAlmanac.fromYmd(2027,6,1).getTungShing(calendar);
        equal(bad?.caution,'日值月破大事勿用');
        deepStrictEqual(bad?.recommends,[]);
        equal(DayAlmanac.fromYmd(2026,12,13).getTungShing(calendar), null);
        throws(() => new MasterSungCalendar([sample,sample]), /重复/);
        throws(() => new MasterSungCalendar([{...sample,date:'2025-02-29'}]));
        throws(() => new MasterSungCalendar([{...sample,luckyHours:['甲']}]));
        throws(() => new MasterSungCalendar([{...sample,grade:'<img src=x>'}]));
    });

    it('includes the South African election and observed Day of Goodwill', () => {
        const a = OfficialHolidayCalendar.create('ZA',2026), b = OfficialHolidayCalendar.create('ZA',2027);
        equal(a.getDays().length,14);
        equal(b.getDays().length,14);
        equal(a.getHoliday(SolarDay.fromYmd(2026,11,4))?.getName(),'地方政府选举日');
        equal(b.getHoliday(SolarDay.fromYmd(2027,12,27))?.getName(),'善意节（补假）');
    });

    it('includes 17 Hong Kong general holidays outside Sundays in 2027', () => {
        const cal = OfficialHolidayCalendar.create('HK',2027);
        equal(cal.getDays().length,17);
        equal(cal.getHoliday(SolarDay.fromYmd(2027,2,7)),null);
        equal(cal.getHoliday(SolarDay.fromYmd(2027,2,9))?.getName(),'农历年初四（补假）');
        ok(cal.getHoliday(SolarDay.fromYmd(2027,12,27)));
    });

    it('keeps Macao civil service exemptions outside the public holiday list', () => {
        const mo = OfficialHolidayCalendar.create('MO',2027);
        equal(mo.getDays().length,20);
        equal(mo.getHoliday(SolarDay.fromYmd(2027,2,5)),null);
        equal(mo.getHoliday(SolarDay.fromYmd(2027,2,9)),null);
        equal(mo.getHoliday(SolarDay.fromYmd(2027,12,22))?.getName(),'冬至');
    });

    it('distinguishes Philippine non-working holidays from the special working day', () => {
        const ph = OfficialHolidayCalendar.create('PH',2027);
        equal(ph.getDays().length,18);
        equal(ph.getHoliday(SolarDay.fromYmd(2027,2,6))?.getName(),'农历新年');
        equal(ph.getHoliday(SolarDay.fromYmd(2027,2,25)),null);
        equal(ph.getHoliday(SolarDay.fromYmd(2027,11,2))?.getName(),'追思节');
    });
});
