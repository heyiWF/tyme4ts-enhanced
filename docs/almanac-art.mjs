// ByteDance IconPark Outline. The sprite and the Wiki share this mapping.
export const zodiacSigns = {
  鼠:'mouse', 牛:'cattle', 虎:'tiger', 兔:'rabbit', 龙:'dragon', 蛇:'snake',
  马:'horse', 羊:'sheep', 猴:'monkey', 鸡:'chicken', 狗:'dog', 猪:'pig'
};
export const zodiacIcon = name => `<svg aria-hidden="true" viewBox="0 0 48 48"><use href="./zodiac.svg#${zodiacSigns[name]}"/></svg>`;

const icon = content => `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;

const motifs = {
  snow: 'M20 6V34M8 13L32 27M8 27L32 13M16 9L20 13L24 9M16 31L20 27L24 31M8 18L13 16L12 11M28 29L27 24L32 22M8 22L13 24L12 29M28 11L27 16L32 18',
  rain: 'M10 21C3 21 4 11 11 12C14 2 27 4 28 13C37 11 37 22 30 21ZM14 25L11 31M22 25L19 31M30 25L27 31',
  sun: 'M13 20A7 7 0 1 0 27 20A7 7 0 1 0 13 20M20 4V9M20 31V36M4 20H9M31 20H36M9 9L12 12M28 28L31 31M9 31L12 28M28 12L31 9',
  seed: 'M20 33V17Q31 18 33 7Q22 6 20 17M20 25Q19 13 7 15Q8 25 20 25M10 33H30',
  grain: 'M11 34L29 9M16 28Q4 26 10 16Q17 21 16 28Q24 22 29 26Q25 32 16 28M22 19Q13 18 17 9Q23 13 22 19Q30 12 34 17Q30 22 22 19M27 12L29 4',
  leaf: 'M8 32L26 15M13 27C5 13 19 10 32 6C30 25 28 31 13 27ZM18 22V17M22 19H26',
  dew: 'M20 5Q17 11 12 19A10 10 0 1 0 28 19Q23 11 20 5ZM15 23Q15 27 20 29',
  frost: 'M5 28H35M11 34H29M20 5V23M12 9L28 19M12 19L28 9M17 6L20 9L23 6M17 22L20 19L23 22'
};
export function termIcon(i) {
  const kind = 'sun frost snow seed rain seed sun rain grain leaf grain grain sun sun sun leaf rain dew leaf dew frost frost snow snow'.split(' ')[i];
  const ticks = Array.from({length:24}, (_,j) => `<path transform="rotate(${15*j} 20 20)" d="M20 .5V${j===i?4:1.8}" opacity="${j===i?1:0.35}"/>`);
  return icon(ticks.join('') + `<path d="${motifs[kind]}"/>`);
}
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
