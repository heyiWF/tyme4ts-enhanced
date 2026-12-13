// Each zodiac seal is a line drawing on a 40-unit square.
const beasts = [
  'M10 21C0 17 3 4 13 8Q16 9 17 14Q20 12 23 14C25 3 39 7 36 16Q35 20 30 21Q29 27 20 34Q11 28 10 21ZM5 26L14 28M35 26L26 28M19 31H21',
  'M12 14Q4 14 3 4Q1 20 10 20L13 30Q20 37 27 30L30 20Q39 20 37 4Q36 14 28 14Q20 8 12 14ZM12 29Q20 22 28 29M17 29V30M23 29V30',
  'M9 16Q2 5 14 10L20 9L26 10Q38 5 31 16C40 40 0 40 9 16ZM16 13H24M17 17H23M20 11V19M8 21L12 23M32 21L28 23M17 27L20 30L23 27',
  'M13 17C-1 -2 17 -4 19 16L22 16C23 -3 41 -2 28 18C45 41 -4 41 13 17ZM18 28L20 30L22 28',
  'M12 15L8 6M10 10L4 9M28 15L32 6M30 10L36 9M12 16L4 15L11 21L9 29Q20 39 31 29L29 21L36 15L28 16Q20 10 12 16ZM12 29Q19 23 28 29M5 32L12 30M35 32L28 30',
  'M12 25C3 15 11 7 20 9C33 6 39 20 27 25Q20 28 14 24Q22 31 27 31Q36 31 35 35Q21 38 8 33Q3 30 12 25ZM20 26V30L17 33M20 30L23 33',
  'M12 16L11 4L17 10Q22 8 24 10L30 4L28 18L26 30Q24 37 16 34L12 16ZM11 12Q4 18 5 29L12 23M14 28L26 28M17 31V32M23 31V32M24 10L19 17',
  'M12 23C-3 26 2 5 14 11Q20 8 26 11C39 4 43 28 28 23L24 31Q20 37 16 31L12 23ZM10 19Q5 14 12 15M30 19Q35 14 28 15M18 28L20 30L22 28',
  'M10 15Q19 1 30 15C40 9 41 27 31 25Q20 43 9 25C0 27 0 10 10 15ZM12 24Q7 12 20 18Q33 12 28 24M16 28Q20 31 24 28',
  'M11 17Q5 11 12 9Q12 3 18 7Q27 0 26 10Q35 10 29 17C37 37 3 37 11 17ZM17 25L20 29L23 25L20 23ZM17 32Q20 39 23 32',
  'M11 13Q20 8 29 13Q39 18 36 27L30 22Q28 36 20 34Q11 35 10 22L4 27Q1 17 11 13ZM11 13L10 22M29 13L30 22M17 26L20 29L23 26M20 29V32',
  'M9 18L6 8Q13 6 16 12H24Q27 6 34 8L31 18C40 39 0 39 9 18ZM13 28C13 21 27 21 27 28C27 34 13 34 13 28M18 27V29M22 27V29'
];
const icon = content => `<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;
export const zodiacIcon = i => icon(`<path d="${beasts[i]}"/><path d="M15 21h.2M25 21h.2" stroke-width="2.8"/>`);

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
