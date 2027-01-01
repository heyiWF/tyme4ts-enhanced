<p align="center">
  <img src="./docs/wiki-icon.svg" alt="Tyme Enhanced Wiki 图标" width="120">
</p>

# Tyme Enhanced · 开源多历法、节日与通胜引擎

[![License](https://img.shields.io/badge/license-MIT-4EB1BA.svg?style=flat-square)](./LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?style=flat-square)
[![CI](https://github.com/heyiWF/tyme4ts-enhanced/actions/workflows/ci.yml/badge.svg)](https://github.com/heyiWF/tyme4ts-enhanced/actions/workflows/ci.yml)

把多种历法、八类节日、多地区法定节假日与传统通胜，统一为可计算、可复现、可考证的 TypeScript API。

它不只是老黄历：既能查宜忌、神煞与择日，也能做历法转换、节日聚合、节假日推算和 ICS 日历交换。

零运行时依赖，提供 CJS、ESM 与 TypeScript 声明，适合日历应用、节日聚合、通胜展示和跨语言移植。

[在线 Wiki](https://heyiWF.github.io/tyme4ts-enhanced/) · [更多与友情链接](https://heyiWF.github.io/tyme4ts-enhanced/#tab-about) · [开发文档与 141 个字段用法示例](https://heyiWF.github.io/tyme4ts-enhanced/#tab-fields) · [官方资料与接入状态](./docs/SOURCES.md) · [逐项核验报告](./docs/DATA-REVIEW.md) · [历史审查报告](./docs/AUDIT.md) · [移植指南](./docs/PORTING.md) · [变更记录](./CHANGELOG.md)

当前仓库版本 **1.16.0**。节假日规则接口支持 78 个地区代码。仓库有 170 份年度或州级数据文件，其中 18 个地区代码有已核验数据，共 **151 份年度表、2,495 条日期记录**。另有 19 份待核验文件，可由调用方手动导入。日本、台湾机关办公日历、香港天文台对照、美国 OPM、全国科普月和全民阅读活动周均已接入。

历法转换、民俗纪念日与法定放假是不同的数据层。算法可推算日期，但临时移日、行业适用范围、观月结果仍以当地公告为准。各项核验范围见资料目录。

新增节日序号：`Festivals.of(SolarDay.fromYmd(2026, 11, 9)).getNames(true)` 可输出「第35个全国消防日」。条目、`SolarFestival` 和地区日历的 `Holiday` 支持 `getOrdinal()`、`getOrdinalName()`、`getOrdinalInfo()`；保留原有名称接口。已逐项核验的序列及范围见 [节日序号核验表](./docs/FESTIVAL-ORDINALS.md)，现覆盖122个独立计数口径（62个国际、37个中国大陆及23个其他国家公共假日），包括2026年第13个中国烈士纪念日、五年一次的世界统计日、浮动星期和秋分规则。世界防治结核病日区分中国官方宣传与国际活动序列，查询结果保留计数范围。无法确定传统起点或完整次数的节日返回 `null`，不把周年或放假天数当作届数。

---

## 通胜版本与 Wiki 工具

同一日期可以按调用选择版本。未指定时沿用 Tyme 的月支、日干支周期表。原来的 `getSixtyCycleDay()`、`getDutyAdvice()` 和 `getHourFortunes()` 保持原有语义。

```ts
import {DayAlmanac, MasterSungCalendar, type MasterSungRecord} from 'tyme4ts-enhanced';

const day = DayAlmanac.fromYmd(2026, 12, 12);
for (const method of ['tyme', 'cnlunar', 'folk', 'weighted'] as const) {
  const r = day.getTungShing(method);
  console.log(r.method, r.recommends, r.avoids, r.luckyHours, r.directions);
}

const sung = day.getTungShing('mastersung'); // 内置实录，未收录的日期返回 null
console.log(sung?.grade, sung?.recommends, sung?.discrepancies);

function lookup(rows: MasterSungRecord[]) {
  const pages = new MasterSungCalendar(rows);
  return day.getTungShing(pages); // 缺少当日时返回 null
}
```

| 版本 | 宜忌与分歧处理 | 其他字段 |
| --- | --- | --- |
| `tyme` | 月支 × 日干支查表 | Tyme 神煞、日干方位，黄道兼贵人、日禄或六合计吉 |
| `cnlunar` | 移植 [cnlunar-js 0.2.0](https://github.com/zither/cnlunar-js/tree/5fec95450d4f56b418419bb554067b98acfd2ba9) 的神煞、用事等第和铺注规则，含岁神。底层历法和节气统一由 Tyme 提供，农历年起岁神，节月定建除，土王用事按四立前 18 日 | 换用对应神煞、阴阳贵人方及六十日时辰表。已在东八区逐日比对 2026–2027 的宜、忌、吉神、凶神及前十二时辰吉时。其他年份可能因底层历法或不同移植版本而有差异 |
| `folk` | 项目建除规则叠加值神、月六合、彭祖百忌、月破、岁破、四离和四绝，同名冲突从忌 | 共用 Tyme 神煞、方位和时辰 |
| `weighted` | 项目港式近似。建除 ±3、干支禁忌 −2.8、值神 ±2.5、凶煞 −1.6、吉神 +1.2、吉时佐证 +1，同项只取一次吉时。阈值 ±2.4 | 共用 Tyme 神煞、方位和时辰。权重来自调研报告，事项映射由本项目制定，不代表宋韶光或其他出版物 |
| `mastersung` 或 `MasterSungCalendar` | [宋韶光每日通胜](https://www.mastersung.com/almanac/)的内置实录或自定义逐日资料，按 ISO 公历日期精确匹配 | 保留原页日评、冲肖、吉时、方位、特别提示。原载农历见 `sourceLunar`，农历、日干支或冲肖差异见 `discrepancies`。无记录返回 `null`，空栏表示未列。神煞和逐时附注另标 Tyme 来源 |

[内置实录](./docs/mastersung.json)共 8,429 天，覆盖 2005-01-01 至 2028-01-31。仅缺 2015-04-15 和 2015-04-25。57 天的农历日期、岁次、日干支或冲肖与 Tyme 有差异，保留原值并单独提示。记录按日期排序，每行一天。资料来源为宋韶光官网，相关权利归原权利人，项目 MIT 许可适用于程序代码。

Wiki 与 npm 包共用这份 JSON。构建时将其原样复制到 `dist/lib/`，CommonJS 和 ESM 均可直接按日期查询。单独部署 `tyme.mjs` 时请把 `mastersung.json` 放在同一目录并以 `application/json` 提供。ESM 环境需要支持 JSON 导入属性。可用 `python -m http.server 8000 --bind 127.0.0.1 --directory docs` 启动[本地 Wiki](http://127.0.0.1:8000/)。在黄历中可临时导入相同结构的自定义逐日表，随时恢复内置数据。

维护时可在仓库根目录运行 `node scripts/mastersung.mjs 2028-02-01..2028-02-29` 补录已公开的日期。可分多段，按参数顺序串行读取，跳过已有记录。需安装 curl。官网跳转到明文 HTTP，仅取公开日页，不发送登录凭据。请求间隔至少 2.5 秒，无响应时等待后有限重试，遇 HTTP 429 等非 200 响应即停止。连续两天空白就结束该段。更新后请核对来源与差异。

使用 `node scripts/verify-mastersung.mjs 2026-01-01 2028-01-31` 离线核对指定日期区间。无参数时从首条查到末条。遇到缺日、重复日期、无效字段以及农历、日干支或冲肖差异会返回非零状态。岁次按正月初一或立春换年均视为可接受。报告中的 `gaps` 可直接用作补录区间。原始字段保留在内置逐日表中，核对过程不改写内容。

Wiki 保留七个栏目。黄历页可切换版本、对照推算、筛选吉日、对比三天、在浏览器保存常用筛选与候选日期及查看逐时明细。历法页提供独立月历、全年总览、双向换算和农历生日。节日页按农历年列出神诞与初一十五，导出页按公历年筛选。“更多”里可按年查犯太岁、摄太岁和还太岁，直接沿用吉日筛选。用事与太岁档期参考[通胜香港的口径](https://tungshing.hk/sources)，仅作民俗参考。

## 一、能力总览

| 分类 | 能力 | 依据 |
| --- | --- | --- |
| 历法 | 公历、农历（含闰月）、藏历、回历、希伯来历、印度阴阳历（tithi）、**乌姆库拉历**、**土耳其 Diyanet 历**、**波斯历（伊朗历）**、**Saka 历**、**孟加拉 Bangla 历**、**埃塞俄比亚历**、**韩国阴历**、**缅甸历**、**尼泊尔 Bikram Sambat**、**不丹历**、**蒙古历**、**泰国阴历**、**越南农历**、儒略日、星座、月相、七十二候 | 寿星天文历、molad、KACST、Diyanet、德黑兰春分、KASI、Panchanga、Chulasakarat、UTC+7 定朔定气 |
| 干支 | 年月日时四柱、纳音、十神、藏干、人元司令、胎元、命宫、大运流年 | 子平术通行规则 |
| 神煞 | 吉神宜趋、凶神宜忌、建除十二神、二十八宿、黄黑道十二神、六曜、小六壬、彭祖百忌 | 《协纪辨方书》体系 |
| 择日 | 宜忌、日冲煞、旬空、月破岁破、天赦日、四离四绝、月将、年命禄贵合、贵人时、时辰吉凶 | 协纪辨方书 + 通书 |
| 通胜栏目 | 诸葛武侯出行、生肖号码、九宫飞星、方位五神、胎神、神诞、吉数推演 | 《玉匣记》及港台通胜 |
| 节日 | 八类单日节日：法定、传统、民俗、纪念、国际、宗教、节气、外历。同神异写自动归并，多日活动单独查询 | 6tail/lunar-typescript、维基文库、政府公告 |
| 民俗数据 | 民俗节日、神诞、周公解梦（988 条）、风水常识、出生取名、生肖流月运程 | 通行历书、维基文库公有领域本 |
| 节假日 | **78 个地区代码**（52 个国家或地区入口、26 个子地区）；14 种规则类型，包括多历法月日、西方与东正教复活节、节气和逐年表，另有三种自动补假模式 | 政府公告、祝日法与银行假日表 |
| 互操作 | ICS 订阅解析（年度循环事件转 tyme `Event`）与节假日 ICS 导出 | iCalendar RFC 5545 |

---

## 二、快速开始

```bash
npm i tyme4ts-enhanced
```

```ts
import {DayAlmanac} from 'tyme4ts-enhanced';

const a = DayAlmanac.fromYmd(2025, 4, 3);

a.getLunarDay().toString();            // 农历乙巳年三月初六
a.getDuty().getName();                 // 闭
a.getClash().toString();               // 冲猴(丙申)煞北
a.getWuHouDay().getName();             // 青龙头
a.getDeityFestival()!.getName();       // 眼光娘娘等圣诞
a.getCombineZodiacNumbers().toString();// 猪 07 19 31 43
a.getMonthGeneral().getName();         // 河魁
a.getLifeRelation(1983).toString();    // 癸命劫财，互禄，六合

a.getFestivals().getNames();           // ['寒食节', '眼光娘娘圣诞', '雷斋日']
a.getFestivals().getByCategory(2);     // 民俗类条目
DayAlmanac.fromYmd(2025, 9, 23).getFestivalNames(true); // 含「犹太新年第1日」
```

原有的 `SolarDay` / `LunarDay` / `SixtyCycleDay` / `EightChar` 等 API 全部保留，`DayAlmanac` 只是通胜场景的聚合入口。

---

## 三、API 对应关系

以下为 2025 年 4 月 3 日（农历三月初六）的通胜字段示例。

| 通胜栏目 | API | 本例输出 |
| --- | --- | --- |
| 公历、星期、农历、大小月 | `SolarDay`、`LunarDay`、`getLunarMonthSize()` | 2025-04-03 星期四 · 三月初六 · 三月大 |
| 节气、明日节气 | `SolarTerm`、`SolarDay.getTermDay()` | 春分（3/20）· 明日清明 |
| 伊斯兰历 | `getHijriDay()`、`HijriMonth.getEnglishName()` | 1446 Shawwal |
| 年号 | `Era.of()`、`Era.getBuddhistYear()` | 令和 7 · 佛历 2568 |
| 风水短文 | `getFengShuiTip()` | 逐日轮换的常识条目 |
| 神明诞辰 | `getDeityFestival()` | 眼光娘娘等圣诞 |
| 宜、忌 | `SixtyCycleDay.getRecommends()` / `getAvoids()` | 冠笄、立券、交易… |
| 天干地支五行、纳音 | `SixtyCycle` | 壬（水）寅（木）· 金箔金 |
| 廿八宿 | `getTwentyEightStar()` | 角 · 蛟 · 吉 |
| 十二神（建除） | `getDuty()` + `getDutyAdvice()` | 闭日 |
| 吉星（吉神宜趋） | `getGods()` | 王日、五富、普护、五合… |
| 今日八字 | `getHours()[0].getEightChar()` | 乙巳 己卯 壬寅 庚子 |
| 时辰吉凶 | `getHourFortunes()` | 十二时辰 + 黄道黑道 + 贵/禄/合 |
| 纸历推演 | `getHourFortunes('fengshui')` | 用正午的年、月柱，返回吉 / 中 / 凶和 `getConflicts()` |
| 吉时推演 | `getHourFortunes('mastersung-estimate')` | 按宋韶光实录归纳，交节日兼查首时和当日年、月柱 |
| 日禄、择日须知 | `getLifeRelation(出生年)` | 癸命劫财，互禄，六合 |
| 胎神 | `getFetusDay()` | 仓库炉 房内南 |
| 吉祥方位 | `getJoyDirection()`、`getWealthDirection()`、`getFortuneDirection()`、`getYangDirection()`、`getYinDirection()` | 喜神正南 · 财神正南 · 福神东南 |
| 贵人时 | `getNobleHours()` | 卯时、巳时 |
| 九星、煞方 | `getNineStar()`、`getClash().getDirection()` | 九紫 · 煞北 |
| 三合、六合生肖 | `getTriangleZodiacNumbers()`、`getCombineZodiacNumbers()` | 马、狗 · 猪 |
| 冲煞 | `getClash()` | 冲猴(丙申)煞北 |
| 今日吉数 | `getDailyNumbers()` | 河图数推演（非原版） |
| 生肖号码 | `ZodiacNumbers` | 猪 07 19 31 43 |
| 周公解梦 | `getDreamOracle()` | 逐日一则 |
| 出生取名 | `Naming.analyze()` / `Naming.suggest()` | 八字喜用 + 双字名 |
| 生肖运程 | `getZodiacFortunes()` | 十二生肖流月判词 |
| 九宫飞星 | `getDayNineStarChart()` | 3×3 洛书盘 |
| 潮汐 | — | 需测站调和常数，不在本库范围 |

### 十二时辰的独立推演

```ts
import {DayAlmanac} from 'tyme4ts-enhanced';

const d = DayAlmanac.fromYmd(2027, 1, 5);
const hours = d.getHourFortunes('fengshui');
hours.map(h => h.getName()).join(''); // 凶吉凶中吉吉凶吉吉吉中中
hours[6].getConflicts(); // ['月破']
d.getHourFortunes('mastersung-estimate').filter(h => h.getGrade() === 0);
d.getTungShing('mastersung')?.luckyHours; // 仍按逐日实录
```

时辰从前一日 23 时起。两种推演都依六十日候选表，遇岁破、月破、日破或五不遇时判凶，余时按是否入选判吉或中。`getLuck()` 仍表示黄黑道。第二参数可选 `noon`（正午）、`start-hour`（首时）、`solar-day`（当日）或 `both-months`（首时兼当日）。默认的 `getHourFortunes()` 及通胜各版本不变。

《风生水起》2027 年正月初一未印时辰表，余下 364 张表的 4,368 格中有 4,359 格与推演一致。7 月 29 日、8 月 21 日和 10 月 19 日有差异。宋韶光实录只列吉时，推演中的中、凶为本库分类。两种推演均可跨年使用，其他年份的纸历未逐页核验。详见[移植指南](docs/PORTING.md#通胜时辰推演)。

---

## 四、择日与命理

```ts
import {DayAlmanac} from 'tyme4ts-enhanced';

const a = DayAlmanac.fromYmd(2025, 4, 3);

// 九宫飞星：入中之星 + 顺逆飞布
a.getDayNineStarChart().toString();
// 八白 四绿 六白
// 七赤 九紫 二黑
// 三碧 五黄 一白

// 年命择日：十神、互禄、进禄、贵人、六合、三合
a.getLifeRelation(1983).toString();   // 癸命劫财，互禄，六合
a.getLifeRelation(1984).toString();   // 甲命偏印，进禄

// 黄道兼贵、禄或合为吉，其余黄道为中，黑道为凶
a.getHourFortunes().map((h) => h.toString());
// 庚子中 辛丑中 壬寅凶 癸卯凶贵 … 辛亥凶禄合
```

---

## 五、节假日：规则 + 逐年数据

法定节假日的调休安排依赖逐年公布的官方数据，因此设计为「规则引擎 + 数据导入」两层：

```ts
import {HolidayCalendar, SolarDay} from 'tyme4ts-enhanced';

const cn = HolidayCalendar.create('CN');   // 已内置 2001–2027 年公告数据
cn.getHoliday(SolarDay.fromYmd(2025, 10, 6))!.getName();  // 国庆中秋
cn.getHoliday(SolarDay.fromYmd(2025, 1, 26))!.isWork();   // true（补班）

// 示例数据。可按公告导入节假日及补班
cn.importJson(JSON.stringify({
  region: 'CN',
  days: [
    {date: '2028-01-01', name: '元旦'},
    {date: '2028-01-08', name: '示例补班', work: true},
  ],
}));
```

### 优先使用已核验年度表

`OfficialHolidayCalendar` 无需自行读取 JSON，严格限定地区、年份和适用范围。未收录的年度会报错，不回退到推算。

```ts
import {OfficialHolidayCalendar, SolarDay} from 'tyme4ts-enhanced';

const jp = OfficialHolidayCalendar.create('JP', 2020);
jp.getHoliday(SolarDay.fromYmd(2020, 7, 23))!.getName(); // 海の日（奥运移日）
jp.getScope(); // 适用范围
jp.getSource(); // 官方来源
OfficialHolidayCalendar.getAvailableYears('JP'); // 1955…2027

const tw = OfficialHolidayCalendar.create('TW', 2025);
tw.getDays().length;     // 118：政府机关全年休息日，包含普通周末
tw.getDays(true).length; // 119：另含 2 月 8 日补班
const us = OfficialHolidayCalendar.create('US', 2027);
us.getHoliday(SolarDay.fromYmd(2027, 12, 31)); // 2028 元旦的提前放假日
```

日本为国民祝日与休日，台湾为**政府机关办公日历**，美国为 **OPM 常规周一至周五联邦雇员安排**；不能据此判断各行业或全部地方雇员的休假。接口支持范围及待核验清单见[核验报告](./docs/DATA-REVIEW.md)。

### 多日活动

```ts
import {FestivalPeriods, SolarDay} from 'tyme4ts-enhanced';

FestivalPeriods.getYear(2026); // 阅读活动周 4/20–26、全国科普月 9/1–30
const periods = FestivalPeriods.getDay(SolarDay.fromYmd(2026, 9, 15));
periods[0].getDayCount(); // 30，包含起止日
periods[0].getSource();  // 科普法原文
// 同样可以从当天的 Festivals 实例调用 getPeriods()
```

科普月自 2025 年起；阅读活动周仅收录明确公布的 2026 年，其他年度不猜测。“活动”独立于原有八类单日节日与放假表，可用 `FestivalPeriod.toEntry()` 转为 `FestivalCategory.ACTIVITY` 条目。

### 独立实例与完整公告

`of(region)` 返回可变的共享实例；页面统一初始化可以使用它。应用中的用户配置、请求或测试应使用 `create(region)` / `fromJson(json)`，避免导入互相污染。

```ts
import {readFileSync} from 'node:fs';
import {HolidayCalendar} from 'tyme4ts-enhanced';

const gb = HolidayCalendar.create('GB-SCT');
gb.importJson(readFileSync('data/holidays/GB-SCT-2026.json', 'utf8'));
// 文件带有 year: 2026, mode: 'replace'：只返回本年度公告中的实际银行放假日。
```

| 导入模式 | 行为 | 适合 |
| --- | --- | --- |
| `merge`（默认） | 同日公告覆盖规则，其他规则和自动补假继续保留 | 增补节日、调休、州级排除 |
| `replace` | 清除指定年的旧导入及排除，只使用完整公告；该年不再推算或补假 | GOV.UK 等完整年度表 |

`replace` 必须提供 1–9999 的整数 `year` 和 `days` 数组，`days` 与 `exclude` 中的日期须属于该年。所有输入先校验再写入，失败不会留下部分数据。若提供 `region`，替换模式要求与实例地区匹配，增补模式也接受实例的母地区。日期须为 `YYYY-MM-DD`，可选的 `work` 须为布尔值。完整替换后再增补不会重新启用该年的规则。

英国数据保留官方英文节日名、OGL 许可和快照 SHA-256；`NZ` 的 Matariki 日期按法律附表内置到 2052 年。更多来源和离线再生成方法见 [SOURCES.md](./docs/SOURCES.md)。

支持 78 个地区代码：

- 亚洲：`CN` `HK` `MO` `TW` `JP` `KR` `VN` `SG` `MY` `TH` `IN` `PH` `ID` `IR` `LK`
- 欧洲：`GB` `DE` `FR` `IT` `ES` `NL` `RU` `PL` `SE` `NO` `DK` `FI` `IS` `IE` `PT` `CH` `AT` `BE` `CZ` `HU` `GR` `CY` `RO` `UA` `TR`
- 美洲：`US` `CA` `BR` `MX`
- 大洋洲与非洲：`AU` `NZ` `ZA` `EG` `NG` `KE`
- 西亚：`SA` `AE`
- 子地区：`US-CA` `US-NY` `US-TX` `DE-BY` `GB-SCT` `GB-NIR` `AU-NSW` `CA-ON` `ES-CT`
- 中国省级：`CN-GX` 广西（三月三，农历推算）、`CN-XJ` 新疆（肉孜节、古尔邦节）、`CN-NX` 宁夏（开斋节、古尔邦节）；后两者 2025–2027 年公告数据已内置
- 马来西亚子地区（13 州及 1 个联邦直辖区入口）：`MY-JHR` `MY-KDH` `MY-KTN` `MY-MLK` `MY-NSN` `MY-PHG` `MY-PNG` `MY-PRK` `MY-PLS` `MY-SBH` `MY-SWK` `MY-SGR` `MY-TRG` `MY-KUL`

马来西亚州级日历在联邦假日之上叠加州苏丹或州元首诞辰、州庆、丰收节与达雅节等。这些日期分四类实现：固定月日（如柔佛 3 月 23 日）、某月第几个星期几（如槟城州元首诞辰为七月第二个周六、霹雳苏丹诞辰为十一月第一个周五、彭亨为七月最后一个周五）、以及「某日后的第一个周日」（吉打苏丹诞辰为 6 月 18 日后的第一个周日）。已故苏丹忌日等无固定公式者用 `HolidayRule.table()` 逐年列表，表外年份返回 `null`，不臆造。吉打、吉兰丹、登嘉楼的周末为周五周六，因此不作周日顺延。

伊斯兰节日按算术历推算，观月国家可能相差一日，可用 `importJson` 覆盖；土耳其改用 Diyanet 历（见第六节），沙特、阿联酋改用乌姆库拉历。

规则类型共 14 种：公历月日、农历月日、某月第几个星期几、某月某日后的第一个星期几、复活节偏移、东正教复活节偏移、节气日、「节气后第几个某干日」（春社、秋社）、希伯来历、伊斯兰算术历、乌姆库拉历、Diyanet 历、波斯历、逐年表（`table`）。自动补假分三种：美国周六前移、周日后移；英国、加拿大、澳大利亚、新西兰遇周末顺延至下一个工作日；南非、新加坡等地区遇周日顺延。日本使用独立逻辑计算振替休日与国民の休日。

各地区均带 `getNote()` 说明覆盖范围，例如美国仅列联邦假日、德国仅列全德统一假日，州省与宗教节日可用 `importJson` 追加。

年度 JSON 位于 [`data/holidays/`](./data/holidays/)。每份表包含 `verification`、`scope` 和来源；151 份已核验表使用完整替换。马来西亚、泰国的 19 份旧文件仍待核验，不能作为已认证的完整放假安排。逐日清单可查 [`data/quality-review.json`](./data/quality-review.json)。

```ts
import {readFileSync} from 'node:fs';
import {HolidayCalendar} from 'tyme4ts-enhanced';

HolidayCalendar.create('SG').importJson(readFileSync('data/holidays/SG-2026.json', 'utf8'));
```

马来西亚旧文件是「联邦 + 州」两层，以下仅演示导入机制。它们尚未逐项核验，含行业、州适用范围与补假问题，不建议直接用于生产放假安排：

```ts
const jhr = HolidayCalendar.create('MY-JHR');
jhr.importJson(readFileSync('data/holidays/MY-2026.json', 'utf8'));   // 联邦
jhr.importJson(readFileSync('data/holidays/MY-JHR.json', 'utf8'));     // 州级增补 + 排除
jhr.getExcludedCount();   // 3
```

印尼 2026 年完整替换表包含官方 17 日全国假日，不含 8 日共同休假（cuti bersama）；`replace` 自动停用该年度的推算与补假，避免多列旧规则日期：

```ts
const id = HolidayCalendar.create('ID');
id.importJson(readFileSync('data/holidays/ID-2026.json', 'utf8'));
id.getDays(2026).length;   // 17，与 SKB 三部长联合决定一致
```

也可以直接用 API 扣减，适用于任何地区：

```ts
HolidayCalendar.create('TH').excludeDays(['2024-05-22']);   // API 演示：排除指定日期，不代表真实取消公告
```

```ts
HolidayCalendar.of('JP').getHoliday(SolarDay.fromYmd(2025, 2, 24))!.getName(); // 振替休日
HolidayCalendar.of('VN').getHoliday(SolarDay.fromYmd(2025, 4, 7))!.getName();  // 雄王忌日
```

---

## 六、回历的三种口径：算术历、乌姆库拉历与 Diyanet 历

回历有三套互不相同的算法，本项目都提供：

| 类 | 口径 | 适用 | 误差 |
| --- | --- | --- | --- |
| `HijriDay` | 30 年 11 闰的算术历（Kuwaiti algorithm） | 埃及、尼日利亚、肯尼亚等观月国家的近似值 | 与观月结果可差 1–2 日 |
| `UmmAlQuraDay` | 沙特 KACST 逐月月首表，1356–1500 年（1937–2077） | 乌姆库拉民用历日期换算 | 按内置月首表换算，不替代当年观月与放假公告 |
| `DiyanetDay` | 合朔后第一个「安卡拉日没时月亮在地平线之上」的傍晚，其次日为月首 | 土耳其官方口径 | 2015–2027 年 26 个官方节日里 24 个吻合 |

```ts
UmmAlQuraDay.fromSolarDay(SolarDay.fromYmd(2025, 3, 30)).toString();  // 1446年闪瓦鲁月1日
UmmAlQuraDay.fromYmd(1446, 12, 10).getSolarDay().toString();          // 2025年6月6日
UmmAlQuraDay.getRange();       // [1356, 1500]
UmmAlQuraDay.inRange(day);     // 表外年份返回 false，避免静默给出错误结果

DiyanetDay.fromSolarDay(SolarDay.fromYmd(2025, 3, 30)).toString();    // 1446年闪瓦鲁月1日
DiyanetDay.fromYmd(1447, 12, 10).getSolarDay().toString();             // 2026年5月27日
```

乌姆库拉月首表取自 [moment-hijri 3.0.0](https://github.com/xsoh/moment-hijri/releases/tag/v3.0.0)。新版修正 1446 年和 1485 年的各一处月首。日期核对记录：1446 年开斋节 2025-03-30、宰牲节 2025-06-06、1447 年开斋节 2026-03-20、宰牲节 2026-05-27 与沙特官方公告逐日一致。原表在 1364 年舍尔邦月有一处 28 日的笔误（1945 年），已如实保留并由测试锁定，未擅自改动累计值。

Diyanet 核对记录：2015–2027 年开斋节、古尔邦节共 26 个官方日期，24 个可由判据算出；2016 年开斋节（公布 7 月 5 日，算出 7 月 6 日）与 2016 年古尔邦节（公布 9 月 12 日，算出 9 月 11 日）差一日，差异固定在 `test/DiyanetTest.ts` 中。月首按「第 29 日傍晚能否见月」逐月递推并夹到 29 或 30 日，不会出现 31 日的月份；月首链自 1440 年穆哈兰姆月缓存，首次查 2025 年约 12 ms。

---

## 七、波斯历：以德黑兰正午定年首

伊朗与阿富汗的官方历法不是回历，而是波斯历（Solar Hijri）。它没有固定的闰年公式，年首由天文判定：

- 取当年春分（北半球昼夜等长）的精确时刻；
- 换算为德黑兰地方时（UTC+3:30，52.5°E 子午线）；
- **春分在正午之前**，当日即 1 月 1 日（诺鲁孜）；**在正午之后**，次日为新年。

因此相邻两个年首相差 366 日即为闰年，闰年落在哪一年由天文决定，不是「四年一闰」。本库直接调用春分精算，不套用 33 年 8 闰的近似公式——两者在 1404 年（2025）正好差一天，而伊朗官方采用天文结果。

```ts
PersianDay.getNowruz(1405).toString();                              // 2026年3月21日
PersianDay.fromYmd(1405, 1, 1).getSolarDay().toString();             // 2026年3月21日
PersianDay.fromSolarDay(SolarDay.fromYmd(2026, 10, 29)).toString();  // 1405年阿班月7日
PersianDay.isLeapYear(1408);                                        // true
```

月长固定：前六个月 31 日，七至十一月 30 日，十二月平年 29 日、闰年 30 日。已用伊朗官方公布的 1401–1411 年诺鲁孜日期（2022–2032）逐条核对，11 个年首全部吻合。

伊朗地区 `IR` 内置 10 条波斯历假日规则（诺鲁孜四日、伊斯兰共和国日、自然日、霍梅尼逝世日、十五日起义纪念日、伊斯兰革命纪念日、石油国有化日）。阿舒拉、开斋节等宗教节日可按伊朗逐年公告用 `importJson` 追加。

---

## 八、国家历法：南亚、东亚、东南亚与非洲

以下十个历法类采用各地的民事或传统历法，均为零运行时依赖。

| 类 | 国家 / 口径 | 支持范围 | 关键规则 |
| --- | --- | --- | --- |
| `SakaDay` | 印度国定 Saka 民事历 | 全公历区间 | 公历年减 78；平年 3 月 22 日、闰年 3 月 21 日岁首；与 `IndianDay` 的印度阴阳历并存 |
| `BanglaDay` | 孟加拉国修订版 Bangla 历 | 1426 BS 起 | 前六个月 31 日，法尔贡 29/30 日，年首 4 月 14 日；不混用印度西孟加拉邦版本 |
| `EthiopianDay` | 埃塞俄比亚 Amete Mihret 历 | 全区间 | 13 月制；`year % 4 === 3` 为闰年，Pagume 6 日 |
| `KoreanLunarDay` | 韩国 KASI 阴历 | 公历 1900-01-01 至 2050-12-31 | 年份数据表，处理闰月与朔日边界；公历起点落在阴历 1899 年 |
| `MyanmarDay` | 缅甸传统历 | 算法全区间 | Tagu 岁首，watat 闰月、big watat 闰日；行政民事仍用公历 |
| `BikramSambatDay` | 尼泊尔官方 Panchanga | 1975–2084 BS | 月长逐年查表；2084 暂定；支持 `importJson()` 续年 |
| `BhutaneseDay` | 不丹 Kālacakra 历 | 1900–2100 | 闰月跟在同名月之后，重复日以闰日标记 |
| `MongolianDay` | 蒙古 Phugpa 变体 | 1900–2100 | 蒙古纪元常数，年首与闰月可能不同于西藏、不丹 |
| `ThaiLunarDay` | 泰国 Chulasakarat 阴历 | 1250–1470 CS | 月 5 岁首、月 8 闰月，保留年末后 5/6 月的原始月位 |
| `VietnameseLunarDay` | 越南农历 | 1800–2199 | UTC+7 定朔定气，十一月含冬至，首个无中气月置闰 |

```ts
SakaDay.fromYmd(1947, 1, 1).getSolarDay();                 // 2025年3月22日
BanglaDay.fromSolarDay(SolarDay.fromYmd(2020, 2, 21));     // 1426年法尔贡月8日
KoreanLunarDay.fromYmd(2017, 5, 1, true);                  // 2017年闰五月初一
BhutaneseDay.fromSolarDay(SolarDay.fromYmd(2026, 2, 18));  // 第十七饶迥火马年神变月初一
VietnameseLunarDay.fromSolarDay(SolarDay.fromYmd(2007, 2, 17)); // 越南农历2007年正月初一
```

泰国年末的后 5/6 月用 `lateMonth=true`，闰月用 `leapMonth=true`；不丹与蒙古历的重复日用 `leapDay=true` 表示两日中的第一日。

尼泊尔 Bikram Sambat 的新年度表可以不改代码直接追加。导入会校验每年 12 个月、总长 365/366 日，并拒绝不连续年份：

```ts
BikramSambatDay.importJson(JSON.stringify({
  years: [{
    year: 2085,
    months: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    verified: true,
  }],
}));
```

韩国、缅甸、不丹、蒙古、泰国与越南历的算法分别移植自 `korean-lunar-calendar`、`mmcal`、`bhutanese-calendar`、`@hnw/date-tibetan`、`pythaidate` 与 `vn-skills`（均为 MIT）；越南历使用独立实现的 Meeus 公式，不复制带非商业限制的 `amlich` 代码。

斯里兰卡以 `LK` 地区接入。`HolidayCalendar` 提供规则推算，2025–2027 年公众假日（含 Poya）均已核验，可用 `OfficialHolidayCalendar.create('LK', year)` 读取年度表。适用范围见[核验报告](./docs/DATA-REVIEW.md)。

---

## 九、节日体系：八类单日节日与统一去重

```ts
import {Festivals, DayAlmanac, HebrewDay, IndianDay, Tithi} from 'tyme4ts-enhanced';

const f = DayAlmanac.fromYmd(2025, 4, 3).getFestivals();
f.getEntries().map((e) => [Festivals.getCategoryName(e.getCategory()), e.getName(), e.getSource()]);
// [['民俗','寒食节','folk'], ['宗教','眼光娘娘圣诞','taoist、yuxiaji'], ['宗教','雷斋日','foto']]

// 需要先按地区筛选时，可读取去重前的条目。getRegions() 返回适用地区代码，* 表示国际通用。
Festivals.getSourceEntries(f.getSolarDay(), true).map(e => [e.getName(), e.getRegions()]);

Festivals.getStat();
// {anniversary:141, folk:29, buddhist:219, buddhistOther:30, guanyin:22, yangGong:13, taoist:96, deity:126}
```

| 来源 | 类 | 规模 | 说明 |
| --- | --- | --- | --- |
| 公历纪念日与国际日 | `AnniversaryFestival` | 141 个日期键 | 上游表有 137 键，查询另补国家宪法日、全国学生营养日、台湾光复纪念日、全国高血压日等。已核验的计数口径见节日序号表 |
| 农历民俗 | `FolkFestival` | 29 键 | 含寒食、春社秋社、中国农民丰收节 |
| 佛历 | `BuddhistFestival` | 219 键 / 358 条 + 30 纪念日 | 因果犯忌带宜忌原文，另有观音斋 22 日、杨公忌 13 日、十斋/六斋/朔望判定 |
| 道历 | `TaoistFestival` | 96 键 / 119 条 | 诸神圣诞带斋日备注，另有三元、五腊、八节、八会、戊日判定 |
| 神诞 | `DeityFestival` | 126 键 | 《玉匣记》125 键，另收[地方神诞表](https://www.newrank.org/?p=18426)十一月廿七普庵祖师诞。七月廿一条保留，可用 `getSource()` 区分来源 |
| 希伯来 | `HebrewFestival` | 14 个节日及纪念日 | 10 个固定月日节日、普珥节，以及独立日、阵亡将士纪念日、大屠杀纪念日 |
| 印度 | `IndianFestival` | 2024–2027 年逐日表 | 日期取自 timeanddate 的印度节假日表 |
| 伊斯兰 | `IslamicFestival` | 17 条规则 | 开斋、古尔邦、阿舒拉、塔苏阿、圣纪（逊尼 12 日 / 什叶 17 日）、登霄、白拉特、盖德尔等 |
| 节气 | `SolarTermDay` | 24 | 与「清明」等传统节日自动去重 |

同名条目按「法定 > 传统 > 民俗 > 宗教 > 节气 > 纪念 > 国际」保留一条，出处合并到 `getSource()`；「眼光娘娘圣诞」与「眼光娘娘等圣诞」这类同神异写按归一化名称合并。

希伯来、印度、伊斯兰三类外历节日默认不并入，需 `getFestivals(true)` 才出现，避免中文通胜场景被无关条目淹没。伊斯兰节日按算术回历推算，与观月可能差一日；**法定节假日请用 `HolidayCalendar`**——沙特、阿联酋用乌姆库拉历，土耳其用 Diyanet 历，埃及等国按年公告，三者口径不同，不要混用。

```ts
IslamicFestival.of(SolarDay.fromYmd(2025, 6, 7)).getNames();   // ['古尔邦节']
IslamicFestival.of(SolarDay.fromYmd(2025, 7, 6)).getNames();   // ['阿舒拉日']
```

```ts
// 五历对照
const d = SolarDay.fromYmd(2025, 9, 23);
HebrewDay.fromSolarDay(d).toString();        // 5786年提斯利月1日
IndianDay.fromSolarDay(SolarDay.fromYmd(2025, 10, 20)).getMonthName(); // 頞湿缚庾阇月
Tithi.getTithi(SolarDay.fromYmd(2025, 3, 14), 6);                      // 15（Holi）
```

印度历的 tithi 默认按 IST 06:00 判定。`IndianFestival` 直接查逐年日期表，涵盖湿婆节、万寿节及排灯节等节日。

---

### 规则覆盖率审计

```bash
npm run build && npm run audit:holidays
```

旧审计脚本用于比较规则日期与文件条目，结果不代表官方核验准确率。逐项认证状态和当前数量以 [核验报告](./docs/DATA-REVIEW.md) 与机器清单为准。

`HolidayCalendar.getRuleDays(year)` 返回仅由规则推算的假日，可与 `getDays(year)` 对照，判断某个节日是「算出来的」还是「公告来的」。

---

## 十、ICS 日历导出与订阅转换

在 [Wiki 日历导出页](https://heyiWF.github.io/tyme4ts-enhanced/#tab-export) 选择地区和年份，即可勾选当地收录的事件。中国大陆可分别导出法定节假日、调休上班日、二十四节气、农历节日和道历等。多选地区时，共有事件合并并列出适用地区。预览按类型统计，支持翻页查看全部事件，下载与预览使用同一份结果。

导出页提供 79 个地区选项，包含 `HolidayCalendar` 的 78 个地区和用于导出希伯来历节日的 `IL`（以色列）。

选择「只导出节日当天」可生成法定节日正日，省去连休和补班。选择「中国大陆假期 · 逐日」可查看「春节 假期」第几天和「春节 补班」第几天。选择「中国大陆假期 · 整段」可将春节等连续假期导出为一个全天事件，跨年假期保留完整起止日期。假期方案的补班逐日列出，默认北京时间 09:00–18:00，可设提前提醒，填 0 表示上班时提醒。

其他大陆方案可叠加每日倒计时、农历干支、建除宜忌与二十四节气。假期天数和倒计时以库内收录的放假安排为据；只有节日规则的年份仍可导出节日日期。「与周末连休」的天数按库内连续放假日计算。下载后的 .ics 可直接导入日历，或放到静态地址作为订阅源。

```ts
import {IcsCalendar, EventManager, HolidayCalendar} from 'tyme4ts-enhanced';

const c = IcsCalendar.parse(icsText);

c.getEvents();        // 已解析的日期级事件
c.toTymeEvents();     // 年度循环事件 → tyme Event（可直接注册）
c.getOneOffDays();    // 单次事件：tyme 的循环事件模型无法表达，单独返回日期
c.getUnsupported();  // 所有无法转为 tyme Event 的事件，含单次事件

// 反向：把某年节假日导出为 ICS
const ics = HolidayCalendar.of('CN').toIcs(2025);

// 注册后即可用 Event.fromSolarDay 反查
c.toTymeEvents().forEach((e) => EventManager.update(e.getName(), e));
```

`FREQ=YEARLY` 可按 `DTSTART` 的月日生成年度事件。显式指定 `BYMONTHDAY` 或带序号的 `BYDAY` 时，须同时给出一个 `BYMONTH`，规则在首年须命中 `DTSTART`。可用的 `INTERVAL` 为 1。没有 RRULE 的事件可用 `getOneOffDays()` 读取起始日。

---

## 十一、准确性：以公开黄历逐项校验

默认 Tyme 版的样例测试以 2025-04-03（乙巳年三月初六，壬寅日）为基准，与多家公开发布的黄历逐项对照，全部一致：

| 项目 | 本库结果 | 公开黄历 |
| --- | --- | --- |
| 干支 | 乙巳 己卯 壬寅 | 同 |
| 建除 / 值神 | 闭 / 青龙（黄道） | 同 |
| 二十八宿 | 角（蛟，吉） | 同 |
| 冲煞 | 冲猴(丙申)煞北 | 同 |
| 胎神 | 仓库炉 房内南 | 同 |
| 九星 | 九紫 | 同 |
| 喜神 / 财神 / 福神 | 正南 / 正南 / 东南 | 同 |
| 阳贵 / 阴贵 | 正东 / 东南 | 同 |
| 宜 / 忌 | 冠笄 立券 交易 修造 动土 安机械 入殓 安葬 破土 / 嫁娶 祈福 出火 入宅 | 同 |
| 旬空 | 辰巳 | 同 |
| 节气时刻 | 立春 2/3 22:10:28、春分 3/20 17:01:29、清明 4/4 20:48:36 | 分秒吻合 |

**已修正的上游问题**：庚日阳贵神应为丑（东北）、阴贵神应为未（西南），tyme4ts 原表作南/东北，与《甲戊庚牛羊》及多家黄历不符，本库已改正。

**已知边界**：

1. 回历为算术历，与观月历可能相差一日；
2. `SolarTerm.getSolarDay()` 沿用 6tail 各语言版本的粗算日期。1900–2100 年间它与精算日期只有 5 处跨日（1912 小雪、1913 秋分、1917 大雪、1927 白露、1928 夏至），清单见 `test/SolarTermPrecisionTest.ts`。用 `SolarTerm.getJulianDay().getSolarTime()` 获取交节时刻，`SolarTime.getTerm()` 从交节当秒起返回新节气，即使粗算日期与精算日期不同；
3. 宜忌、神煞各流派互有出入，本库采用《协纪辨方书》体系；
4. 「今日吉数」「时辰吉凶三级」「生肖运程判词」无公开算法，本库给出**可复算的推演值**并在文档中标明，不与原版数值混同。

---

## 十二、年份范围

| 能力 | 范围 |
| --- | --- |
| 公历 | 年参数 1–9999。1582-10-04 及以前按儒略历，1582-10-15 起按格里高利历，中间十天无效 |
| 农历 | `LunarYear` 接受 -1 至 9999，具体日期转换还受公历端范围约束 |
| 节气 | 精度随年代衰减；1900–2100 年有回归检查，粗算与精算存在已知跨日差异，不能等同逐日官方认证 |
| 藏历 / 回历 | 藏历逐日表从饶迥年 1950 年十二月至 2050 年末。算术回历以 622-07-16（儒略历）为纪元，也可反推纪元前的日期 |
| Saka / Bangla / 埃塞俄比亚 | 见模块测试 / 1426 BS 起 / 见模块测试 |
| 韩国 / 不丹 / 蒙古 | 1900–2050 / 1900–2100 / 1900–2100 |
| 尼泊尔 Bikram Sambat | 1975–2084 BS（可用 `importJson()` 续年） |
| 泰国阴历 / 越南农历 / 缅甸历 | 1250–1470 CS / 1800–2199 / 见模块测试 |
| 节假日 | 已核验年度表：日本 1955–2027、台湾机关 2025–2027、美国 OPM 2011–2030、英国 2019–2029 等；完整范围及待核验文件见 DATA-REVIEW.md |

---

## 十三、移植到其他语言

`data/conformance.json` 给出 **252 个日期 × 26 个字段**的固定输出（1900–2100，含基准日、闰月、闰年、世纪交界样本）。移植版读入该文件逐条比对即可验收，不必读 TypeScript 源码：

```bash
npm run build && npm run gen:conformance   # 重新生成向量
```

向量同时被 `test/ConformanceTest.ts` 反向校验，任何改动若改变了历史输出，测试立即失败。

详见 [docs/PORTING.md](./docs/PORTING.md)。

移植时应保留历法核心的整数索引与浮点取整规则，以及导入数据、集合去重和文本解析的语义。`docs/PORTING.md` 给出：

- 数据表编码格式（Event 九字符编码、神煞表、宜忌表、解梦表）；
- 每个算法的分步伪代码（朔望、节气、建除、二十八宿、九宫、武侯、生肖号码、月将、年命）；
- 以本库测试用例作为跨语言基准的断言清单。

---

## 十四、与 tyme4ts 的关系

- 保留 `SolarDay`、`LunarDay`、`SixtyCycleDay`、`EightChar` 等上游基础 API，并修正部分计算与边界行为；
- 新增二十余个类：`DayAlmanac`、`WuHouDay`、`Clash`、`LifeRelation`、`HourFortune`、`NineStarChart`、`Palace`、`ZodiacNumbers`、`MonthGeneral`、`DeityFestival`、`DreamOracle`、`FengShuiTip`、`Naming`、`ElementBalance`、`ZodiacFortune`、`HolidayCalendar`、`HolidayRule`、`IcsCalendar`、`Era` 等；
- 修正庚日阳贵表，补充 `EarthBranch` 三合/刑/破、`HeavenStem` 禄/贵人/福神、`Sound` 纳音五行、`HijriMonth` 拉丁月名、`Zodiac` 越南生肖、`LegalHoliday` 全量读取。

---

## 十五、开发

```bash
npm ci            # 使用已提交的 lockfile，开发/CI 使用 Node.js 24 或 26
npm run check     # lint、类型检查、全量测试、构建、上游数据与发布包校验
npm run gen:official # 从已提交官方资料离线再生成表、核验清单与运行时数据
npm run audit:holidays
npm run build     # 生成 CJS / ESM / d.ts
npm run docs      # 同步 Wiki 浏览器包、字段示例和数据清单
```

Wiki 的静态文件在 `docs/`，可直接用 HTTP 服务器预览。修改玻璃控件、图标映射或代码高亮后，依次运行 `npm ci --prefix wiki` 和 `npm run build --prefix wiki` 重新生成界面资源。React 和构建工具仅用于 Wiki，历法库保持零运行时依赖。

界面使用 [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) 的 WebGL2 控件和 [highlight.js](https://github.com/highlightjs/highlight.js) 的语法高亮。[十二生肖](./docs/zodiac.svg)采用字节跳动 [IconPark](https://github.com/bytedance/IconPark) 的生肖线稿，[二十四节气](./docs/solar-terms.svg)按物候和时令从同一图标库中选配。第三方组件、字体与图标的许可见[界面开源许可](./docs/glass-licenses.txt)。

数据勘误请附出处（古籍版本、政府公告或公开黄历截图），本库优先采纳可复核的来源。

## 十六、许可与致谢

历法基础来自 [6tail/tyme4ts](https://github.com/6tail/tyme4ts)（MIT），节气算法引自许剑伟《寿星天文历》，藏历数据引自 [stonelf/zangli](https://github.com/stonelf/zangli)，神明诞辰转录自 [nihaixia-app](https://github.com/jangviktor-web/nihaixia-app)（Apache-2.0）整理的《玉匣记》维基文库本，周公解梦取自维基文库公有领域本；公历纪念日、农历民俗、佛历因果犯忌、道历诸神圣诞四张表由 `scripts/gen-festival-data.py` 从 [6tail/lunar-typescript](https://github.com/6tail/lunar-typescript)（MIT）源码解析生成，并由 `npm run verify:festivals` 逐条比对。

国家历法数据与算法另致谢：[korean-lunar-calendar](https://github.com/usingsky/korean_lunar_calendar_js)（MIT）、[mmcal](https://github.com/yan9a/mcal)（MIT）、[django-bikram-sambat](https://github.com/anishbhimgc/django-bikram-sambat)（MIT，尼泊尔 Panchanga 年度表）、[bhutanese-calendar](https://www.npmjs.com/package/bhutanese-calendar)（MIT）、[@hnw/date-tibetan](https://github.com/hnw/date-tibetan)（MIT）、[pythaidate](https://github.com/hmmbug/pythaidate)（MIT）、[vn-skills](https://github.com/beiryu/vn-skills)（MIT）。斯里兰卡节假日数据来自 [Dilshan-H/srilanka-holidays](https://github.com/Dilshan-H/srilanka-holidays)（MIT）与 [HiranthaSandaruwan/sri-lanka-public-holidays](https://github.com/HiranthaSandaruwan/sri-lanka-public-holidays)（CC BY 4.0），文件内保留出处。

本仓库是 [tyme4ts](https://github.com/6tail/tyme4ts) 的衍生作品：上游部分版权归 **6tail** 所有；本仓库的修改与扩展部分（含各国历法模块、斯里兰卡节假日数据及配套测试、文档与站点）版权归 **heyiWF** 所有。两部分代码以 MIT 许可发布，完整声明见 [LICENSE](./LICENSE)。第三方数据保留各自许可：英国公告为 OGL v3.0、日本为 PDL 1.0，部分斯里兰卡文件为 CC BY 4.0；HKO 数据及其他官方资料保留出处和适用条款，详见 SOURCES.md。代码的 MIT 许可不覆盖这些数据条款。

ICS 仅提供日期级解析和有限年度循环转换；`COUNT`、`UNTIL`、多值规则、`EXDATE` 等无法无损表达的事件保留在 `getUnsupported()`，不会悄悄转为永久循环。`getOneOffDays()` 只包含没有 RRULE 的起始日，时区和复杂循环需由调用方处理。

---

## 十七、友情链接

> 以下列出本项目直接使用的上游资料、同类开源项目和中国节假日订阅实现，便于核对数据、比较算法或自行扩展。许可以各仓库为准；链接不构成本项目对其数据适用范围或未来变更的认证。在线版见 [Wiki 关于页](https://heyiWF.github.io/tyme4ts-enhanced/#tab-about)；官方公告、天文台与政府年度表见 [docs/SOURCES.md](./docs/SOURCES.md)。

### 🤝 友情社区
- [LINUXDO](https://linux.do)

### 历法与通胜基础

- [6tail/tyme4ts](https://github.com/6tail/tyme4ts) — Tyme 的 TypeScript 实现，支持公历、农历、藏历、回历、节气、干支、生肖、月相与法定假日；本库的历法基础。
- [6tail/lunar-typescript](https://github.com/6tail/lunar-typescript) — 农历、老黄历、佛历、道历、节日、宜忌、神煞、彭祖百忌等数据与算法；本库四张节日表由此解析生成。
- [6tail/lunar-java](https://github.com/6tail/lunar-java) · [lunar-python](https://github.com/6tail/lunar-python) · [lunar-go](https://github.com/6tail/lunar-go) · [lunar-php](https://github.com/6tail/lunar-php) · [lunar-csharp](https://github.com/6tail/lunar-csharp) — Lunar 系列的多语言实现，便于逐字段对照老黄历输出。
- [6tail/tyme4j](https://github.com/6tail/tyme4j) · [tyme4py](https://github.com/6tail/tyme4py) · [tyme4go](https://github.com/6tail/tyme4go) · [tyme4php](https://github.com/6tail/tyme4php) · [tyme4rs](https://github.com/6tail/tyme4rs) · [tyme4swift](https://github.com/6tail/tyme4swift) — Tyme 的 Java / Python / Go / PHP / Rust / Swift 移植，可用于跨语言验收与算法对照。

### 中国节假日与订阅日历

- [lanceliao/china-holiday-calender](https://github.com/lanceliao/china-holiday-calender) — 中国法定节假日、调休、补班 ICS 订阅与节假日 API；对应 [shuyz.com 的「中国节假日补班日历订阅」](https://www.shuyz.com/posts/china-holiday-calender)。
- [YangH9/ChinaCalendar](https://github.com/YangH9/ChinaCalendar) — 中国节日、纪念日、调休、二十四节气、天干地支农历的 ICS 订阅；对应 [yangh9.github.io/ChinaCalendar](https://yangh9.github.io/ChinaCalendar)。
- [LKI/chinese-calendar](https://github.com/LKI/chinese-calendar) — 判断某日是否为中国法定节假日/工作日，可用于交叉核对调休安排。

### 其他历法算法与数据

- [stonelf/zangli](https://github.com/stonelf/zangli) — 藏历与公历转换；本库藏历数据来源。
- [hnw/date-tibetan](https://github.com/hnw/date-tibetan) — 藏历（Phugpa）、蒙古历与不丹历计算；本库相关模块的参考实现。
- [yan9a/mcal](https://github.com/yan9a/mcal) — 缅甸历计算；本库缅甸历参考实现。
- [usingsky/korean_lunar_calendar_js](https://github.com/usingsky/korean_lunar_calendar_js) — 韩国阴历与公历转换。
- [anishbhimgc/django-bikram-sambat](https://github.com/anishbhimgc/django-bikram-sambat) — 尼泊尔 Bikram Sambat 日期与年度月长表。
- [hmmbug/pythaidate](https://github.com/hmmbug/pythaidate) — 泰国阴历（Chulasakarat）日期转换。
- [beiryu/vn-skills](https://github.com/beiryu/vn-skills) — 越南本地化日期与农历工具。
- [Dilshan-H/srilanka-holidays](https://github.com/Dilshan-H/srilanka-holidays) — 斯里兰卡官方节假日 JSON/CSV/ICS 与 API。
- [HiranthaSandaruwan/sri-lanka-public-holidays](https://github.com/HiranthaSandaruwan/sri-lanka-public-holidays) — 斯里兰卡公共、银行与 mercantile 假日及 Poya 日（CC BY 4.0）。
- [jangviktor-web/nihaixia-app](https://github.com/jangviktor-web/nihaixia-app) — 《玉匣记》神明诞辰资料的整理来源（Apache-2.0），本库神诞表据此转录。
