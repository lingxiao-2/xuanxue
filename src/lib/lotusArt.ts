// 莲池壁纸里的荷花：照真荷花画，三层花瓣一层层包着，外层舒展、里层收拢，花瓣根部白、尖上豆沙玫瑰
const f = (n: number) => +n.toFixed(1)
// 花瓣：底部在 (0,0)，朝上，宽 w 高 h；鼓肚子靠上、尖头微翘
const petal = (w: number, h: number) => `M0 0 C${f(-w*.5)} ${f(-h*.14)} ${f(-w*.64)} ${f(-h*.56)} ${f(-w*.34)} ${f(-h*.8)} Q${f(-w*.12)} ${f(-h*.96)} 0 ${f(-h)} Q${f(w*.12)} ${f(-h*.96)} ${f(w*.34)} ${f(-h*.8)} C${f(w*.64)} ${f(-h*.56)} ${f(w*.5)} ${f(-h*.14)} 0 0Z`
const P = (x: number, y: number, r: number, w: number, h: number, sx = 1, sy = 1, fill = 'url(#p)', shade = 'url(#sh)', veins = true) => {
  const d = petal(w, h)
  const v = veins ? `<path d='M0 -4 Q${f(w*.02)} ${f(-h*.5)} 0 ${f(-h*.9)} M${f(-w*.14)} ${f(-h*.12)} Q${f(-w*.24)} ${f(-h*.5)} ${f(-w*.12)} ${f(-h*.82)} M${f(w*.14)} ${f(-h*.12)} Q${f(w*.24)} ${f(-h*.5)} ${f(w*.12)} ${f(-h*.82)}' fill='none' stroke='#C97982' stroke-opacity='.22' stroke-width='.9'/>` : ''
  return `<g transform='translate(${x} ${y}) rotate(${r}) scale(${sx} ${sy})'><path d='${d}' fill='${fill}'/><path d='${d}' fill='${shade}'/>${v}<path d='${d}' fill='none' stroke='#C27480' stroke-opacity='.28' stroke-width='.8'/></g>`
}
const pad = (cx: number, cy: number, rx: number, ry: number, rot: number, op: number) => {
  let veins = ''
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + .3; veins += `M0 0 L${f(Math.cos(a)*rx*.92)} ${f(Math.sin(a)*ry*.92)} ` }
  return `<g transform='translate(${cx} ${cy}) rotate(${rot})' opacity='${op}'><ellipse rx='${rx}' ry='${ry}' fill='url(#lf)'/><path d='${veins}' stroke='#FFFFFF' stroke-opacity='.3' stroke-width='.8'/><path d='M0 0 L${f(rx)} 0' stroke='#7FA592' stroke-opacity='.6' stroke-width='1.4'/></g>`
}
export function lotus(): string {
  const cx = 262, cy = 600 // 花托位置
  const back = [-56, -34, -12, 12, 34, 56].map((r) => P(cx, cy, r, 54, 124, 1, 1, 'url(#pb)')).join('')
  const outer = [[-84, .8], [84, .8], [-70, .9], [70, .9]].map(([r, s]) => P(cx, cy + 6, r, 58, 118, 1, s)).join('')
  const mid = [-28, 0, 28].map((r) => P(cx, cy - 2, r, 56, 108)).join('')
  const pod = `<g transform='translate(${cx} ${cy - 70})'><ellipse rx='22' ry='9' fill='#E9D98F'/><ellipse rx='22' ry='9' fill='url(#pd)'/>${[-12,-5,3,10,-8,0,7].map((x,i)=>`<circle cx='${x}' cy='${i<4?-1:3}' r='1.6' fill='#B7A35A' opacity='.6'/>`).join('')}</g>`
  const inner = [-16, 16].map((r) => P(cx, cy - 4, r, 46, 96)).join('') + P(cx, cy, 0, 40, 84)
  const front = [[-50, 54, 92], [50, 54, 92], [-24, 56, 90], [24, 56, 90], [0, 58, 84]].map(([r, w, h]) => P(cx, cy + 14, r, w, h, 1, .92)).join('')
  const bud = `<path d='M112 800 C114 640 126 520 140 452' stroke='#8FB3A0' stroke-width='3' fill='none' opacity='.8'/>` + P(140, 454, -14, 30, 66) + P(140, 454, 14, 30, 66) + P(140, 456, 0, 34, 74)
  const stem = `<path d='M${cx} ${cy + 12} C${cx - 4} ${cy + 60} ${cx + 6} ${cy + 110} ${cx - 2} 800' stroke='#8FB3A0' stroke-width='4' fill='none' opacity='.85'/>`
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 800' preserveAspectRatio='xMidYMax slice'><defs>`
    + `<linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#F6E2E4'/><stop offset='.55' stop-color='#EDE8E6'/><stop offset='1' stop-color='#D7E8DF'/></linearGradient>`
    + `<linearGradient id='p' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#FFF8F6'/><stop offset='.45' stop-color='#F8DADB'/><stop offset='.8' stop-color='#E7A6AC'/><stop offset='1' stop-color='#D48D95'/></linearGradient>`
    + `<linearGradient id='pb' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#F3D3D4'/><stop offset='.6' stop-color='#E7A6AC'/><stop offset='1' stop-color='#C97982'/></linearGradient>`
    + `<linearGradient id='sh' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#A8576A' stop-opacity='.22'/><stop offset='.45' stop-color='#A8576A' stop-opacity='0'/><stop offset='.7' stop-color='#FFFFFF' stop-opacity='.18'/><stop offset='1' stop-color='#A8576A' stop-opacity='.1'/></linearGradient>`
    + `<radialGradient id='pd' cx='.5' cy='.3' r='.7'><stop offset='0' stop-color='#F4EBC0' stop-opacity='.9'/><stop offset='1' stop-color='#C9B56A' stop-opacity='.5'/></radialGradient>`
    + `<radialGradient id='lf' cx='.5' cy='.5' r='.6'><stop offset='0' stop-color='#B6D6C7'/><stop offset='1' stop-color='#8FB3A0'/></radialGradient>`
    + `<radialGradient id='glow' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#FFFFFF' stop-opacity='.55'/><stop offset='1' stop-color='#FFFFFF' stop-opacity='0'/></radialGradient>`
    + `</defs><rect width='400' height='800' fill='url(#s)'/>`
    + `<ellipse cx='${cx}' cy='${cy - 40}' rx='150' ry='120' fill='url(#glow)'/>`
    + pad(96, 724, 118, 28, -4, .75) + pad(330, 752, 96, 22, 6, .6)
    + stem + bud
    + `<g opacity='.92'>` + back + outer + mid + pod + inner + front + `</g>`
    + pad(210, 780, 140, 26, 3, .7)
    + `</svg>`
}
