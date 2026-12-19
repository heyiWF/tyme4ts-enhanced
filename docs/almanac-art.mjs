// ByteDance IconPark Outline. The sprite and the Wiki share this mapping.
export const zodiacSigns = {
  鼠:'mouse', 牛:'cattle', 虎:'tiger', 兔:'rabbit', 龙:'dragon', 蛇:'snake',
  马:'horse', 羊:'sheep', 猴:'monkey', 鸡:'chicken', 狗:'dog', 猪:'pig'
};
export const zodiacIcon = name => `<svg aria-hidden="true" viewBox="0 0 48 48"><use href="./zodiac.svg#${zodiacSigns[name]}"/></svg>`;

const icon = content => `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;

// Key by name so that the artwork stays aligned with the calendar's term.
export const solarTermSigns = {
  立春:'seedling', 雨水:'light-rain', 惊蛰:'thunderstorm', 春分:'butterfly', 清明:'umbrella', 谷雨:'heavy-rain',
  立夏:'lotus', 小满:'cherry', 芒种:'hold-seeds', 夏至:'sun-one', 小暑:'fan', 大暑:'watermelon',
  立秋:'leaves', 处暑:'sunny', 白露:'water', 秋分:'sunset', 寒露:'fog', 霜降:'snowflake',
  立冬:'cloudy-night', 小雪:'snow', 大雪:'snowman', 冬至:'sunrise', 小寒:'wind', 大寒:'thermometer'
};
export const termIcon = name => `<svg aria-hidden="true" viewBox="0 0 48 48"><use href="./solar-terms.svg#${solarTermSigns[name]}"/></svg>`;

export function mansionIcon(star) {
  const i = star.getIndex();
  return icon(Array.from({length:28}, (_,j) => `<circle transform="rotate(${360*j/28} 20 20)" cx="20" cy="3" r="${j===i?2.6:1.1}" stroke="none" fill="currentColor" opacity="${j===i?1:0.18+0.43*(Math.floor(i/7)===Math.floor(j/7))}"/>`).join('') +
    `<text x="20" y="26" text-anchor="middle" font-size="17" fill="currentColor" stroke="none">${star.getName()}</text>`);
}

const points = ['北','东北','东','东南','南','西南','西','西北'];
const xy = (i,r) => [100 + r * Math.sin(i*Math.PI/4), 100 - r * Math.cos(i*Math.PI/4)];
const positions = [['wealth','财','财神','gold'],['joy','喜','喜神','red'],['fortune','福','福神','green'],['noble','贵','贵神','indigo']];
export function radar(directions) {
  const rings = [32,50,68].map(r => `<polygon points="${points.map((_,i)=>xy(i,r).join(',')).join(' ')}"/>`);
  const axes = points.map((label,i) => {
    const [x,y] = xy(i,68), [tx,ty] = xy(i,89);
    return `<path d="M100 100L${x} ${y}"/><text x="${tx}" y="${ty+4}">${label}</text>`;
  });
  const pins = [], occupied = new Map();
  for (const [key, mark, name, tone] of positions) {
    const value = directions[key];
    if (!value) continue;
    const index = points.indexOf(value.replace('正',''));
    if (index < 0) continue;
    const depth = occupied.get(index) || 0;
    occupied.set(index,depth+1);
    const [x,y] = xy(index,66-22*depth);
    pins.push(`<g style="color:var(--${tone})"><title>${name} · ${value}</title><line x1="100" y1="100" x2="${x}" y2="${y}" stroke="currentColor" stroke-width="2"/><circle cx="${x}" cy="${y}" r="10" fill="currentColor"/><text x="${x}" y="${y+4}" class="pin">${mark}</text></g>`);
  }
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><g stroke="var(--line)" fill="var(--paper)"><circle cx="100" cy="100" r="77"/>${rings.reverse().join('')}${axes.join('')}</g>${pins.join('')}<circle fill="var(--ink-2)" cx="100" cy="100" r="3"/></svg>`;
}
