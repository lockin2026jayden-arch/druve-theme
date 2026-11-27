import type { Live } from '../types'

// Druve palette, as druve.ai draws it: ink, paper, and the indigo signal.
const INK = '#121319'
const INK_DEEP = '#0E0F15'
const PAPER = '#F4F4F7'
const MIST = '#B9BAC6'
const MUTED = '#8B8C9A'
const FAINT = '#5D5F73'
const LINE = '#31334A'
const SIGNAL = '#6366F1'
const SIGNAL_HI = '#A5B4FC'
const SIGNAL_SOFT = '#818CF8'
const SIGNAL_DEEP = '#4338CA'
const SIGNAL_SHADE = '#312E81'
const AMBER = '#F0B452'
const RED = '#F0525F'
const CLAUDE = '#F2875A'
const CLAUDE_HI = '#FFAD85'
const CONFETTI = [SIGNAL, SIGNAL_HI, PAPER, SIGNAL_SOFT]

// A shape with a shaded side face, so it reads as a solid block in space.
function solid(d: string, fill: string, scale = 1): string {
  const t = scale === 1 ? '' : ` scale(${scale})`
  return `<path d="${d}" transform="translate(4 5)${t}" fill="${SIGNAL_SHADE}"/><path d="${d}" transform="translate(2 2.5)${t}" fill="${SIGNAL_DEEP}"/><path d="${d}"${t ? ` transform="${t.trim()}"` : ''} fill="${fill}"/>`
}

const LOGO =
  'M28.59,11.31 Q32.6,0 41.39,8.17 L86.51,50.13 Q95.3,58.3 96.96,70.18 L98.34,80.12 Q100,92 88,92 L12,92 Q0,92 4.01,80.69 L28.59,11.31 Z'
const CARET = 'M47,4 Q50,-0.5 53,4 L53,84 Q53,92 50,92 Q47,92 47,84 Z'

// A 3x5 bitmap face, so every figure in the rail reads as the same pixels as the characters.
const GLYPHS: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001011001111',
  '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010',
  '8': '111101111101111', '9': '111101111001111', '%': '101001010100101', k: '100101110101101',
  m: '000110111101101', '/': '001001010100100', '.': '000000000000010', '-': '000000111000000',
  C: '111100100100111', O: '010101101101010', N: '110101101101101', T: '111010010010010',
  E: '111100110100111', X: '101101010101101', I: '111010010010111', D: '110101101101110',
  L: '100100100100111', W: '101101101111101', R: '110101110101101', K: '101101110101101',
  G: '111100101101111', S: '111100111001111', U: '101101101101111', V: '101101101101010', ' ': '000000000000000',
}

function pixels(text: string, x: number, y: number, px: number): string {
  let d = ''
  let cx = x
  for (const ch of text) {
    const g = GLYPHS[ch] ?? '000000000000000'
    for (let i = 0; i < 15; i++) {
      if (g[i] === '1') d += `M${cx + (i % 3) * px} ${y + Math.floor(i / 3) * px}h${px}v${px}h${-px}z`
    }
    cx += px * 4
  }
  return d
}

function sprite(rows: string[], x: number, y: number, px: number): string {
  let d = ''
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '.') d += `M${x + c * px} ${y + r * px}h${px}v${px}h${-px}z`
    }
  })
  return d
}

// The Druve character: the mark itself in pixels, a narrow apex leaning left,
// a long slope down to the right, a flat foot with softened corners.
const DRUVE_BODY = [
  '....##........',
  '....###.......',
  '...#####......',
  '...######.....',
  '...#######....',
  '..#########...',
  '..##########..',
  '..###########.',
  '.############.',
  '.#############',
  '.#############',
  '..###########.',
]
const DRUVE_SHINE = ['....##', '....#']

// The Claude critter: wide body, side nubs, four legs.
const CLAUDE_BODY = [
  '..##########..',
  '..##########..',
  '##############',
  '##############',
  '..##########..',
  '..##########..',
]
const CLAUDE_LEGS = ['...#.#..#.#...', '...#.#..#.#...']

export function compactTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}m`
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return String(n)
}

function phase(now: number, ms: number): string {
  return `-${Math.round(now % ms)}ms`
}


function rng(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

// The bar, in the scene's own 1600 x 1000 units: in the conversation pane's left margin,
// clear of the app's sidebar, which covers the scene's left edge.
const BAR_X = 362
const BAR_W = 34
const BAR_TOP = 112
const BAR_FLOOR = 560
const BAR_SPAN = BAR_FLOOR - BAR_TOP - 4

function surfaceY(level: number): number {
  return BAR_FLOOR - (Math.max(0, Math.min(100, level)) / 100) * BAR_SPAN
}

function wave(amp: number, from: number, to: number, depth: number): string {
  let d = `M${from} 0`
  for (let i = 0; from + i * 35 < to; i++) d += ` q17.5 ${i % 2 === 0 ? -amp : amp} 35 0`
  return `${d} V${depth} H${from} Z`
}

export function scene(live: Live, now: number): string {
  const loop = (name: string, ms: number, offset = 0, ease = 'linear') =>
    `animation:${name} ${ms}ms ${ease} infinite;animation-delay:-${Math.round((now + offset) % ms)}ms`

  const pct = live.percent
  const level = pct === null ? 0 : Math.max(0, Math.min(100, pct))
  const glance = now - live.glanceAt < 1600
  const busy = live.isBusy

  // The juice rises from where it was to where it is, and keeps its place across redraws.
  const toY = surfaceY(level)
  const fromY = surfaceY(live.fillFrom ?? level)
  const riseMs = 2400
  const sinceRise = live.fillAt === undefined ? riseMs : now - live.fillAt
  const isRising = sinceRise < riseMs && fromY !== toY
  const riseStyle = isRising
    ? `animation:rise ${riseMs}ms cubic-bezier(.22,1,.36,1) both;animation-delay:-${Math.round(sinceRise)}ms`
    : ''
  const depth = BAR_FLOOR - toY + 20

  const waveMs = busy ? 1300 : 3200
  const bubbleRand = rng(11)
  let bubbles = ''
  for (let i = 0; i < (busy ? 7 : 4); i++) {
    const x = BAR_X + 6 + bubbleRand() * (BAR_W - 12)
    const r = 1 + bubbleRand() * 1.8
    const ms = (busy ? 1600 : 3400) + bubbleRand() * 2200
    bubbles += `<circle cx="${x.toFixed(1)}" cy="${depth - 8}" r="${r.toFixed(1)}" fill="#fff" fill-opacity=".55" style="--h:${-(depth - 4)}px;${loop('bubble', Math.round(ms), i * 977, 'ease-in')}"/>`
  }

  // Ticks on the glass at each quarter.
  let ticks = ''
  for (const q of [25, 50, 75, 100]) {
    const y = surfaceY(q)
    ticks += `<rect x="${BAR_X + BAR_W + 6}" y="${y - 0.5}" width="7" height="1.5" fill="${MIST}" fill-opacity=".6"/>`
    ticks += `<path d="${pixels(String(q), BAR_X + BAR_W + 18, y - 4, 2)}" fill="${FAINT}"/>`
  }

  const big = pct === null ? '--%' : `${Math.round(level)}%`
  const tokens =
    live.tokens === null ? `0/${compactTokens(live.window)}` : `${compactTokens(live.tokens)}/${compactTokens(live.window)}`

  // Background furniture, placed by a fixed seed so it never jumps between redraws.
  const rand = rng(29)
  let confetti = ''
  for (let i = 0; i < 70; i++) {
    const x = rand() * 1600
    const y = rand() * 1000
    const s = [4, 4, 6, 8][Math.floor(rand() * 4)] ?? 4
    const c = CONFETTI[Math.floor(rand() * CONFETTI.length)] ?? SIGNAL
    if ((x > 540 && x < 1380) || (x > 340 && x < 520 && y < 780)) continue
    confetti += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${s}" height="${s}" fill="${c}" style="${loop('tw', 2600 + Math.floor(rand() * 5200), i * 431, 'ease-in-out')}"/>`
  }

  const PLUS = 'M14 0h8v14h14v8H22v14h-8V22H0v-8h14z'
  const shapes = [
    solid(LOGO, SIGNAL, 0.5),
    `<rect width="34" height="34" fill="none" stroke="${PAPER}" stroke-opacity=".45" stroke-width="2"/>`,
    solid(PLUS, SIGNAL),
    `<circle cx="18" cy="18" r="17" fill="none" stroke="${MIST}" stroke-opacity=".4" stroke-width="2" stroke-dasharray="6 5"/>`,
    `<path d="M0 34L19 0L38 34Z" fill="none" stroke="${SIGNAL_SOFT}" stroke-width="2.5"/>`,
    solid(LOGO, SIGNAL_SOFT, 0.36),
    `<path d="${sprite(['#.#', '.#.', '#.#'], 0, 0, 8)}" fill="${PAPER}" fill-opacity=".5"/>`,
    solid('M6 0H38A6 6 0 0 1 38 12H6A6 6 0 0 1 6 0Z', SIGNAL),
    `<circle cx="10" cy="10" r="10" fill="${PAPER}" fill-opacity=".35"/>`,
    `<path d="${LOGO}" transform="scale(.42)" fill="none" stroke="${SIGNAL_HI}" stroke-width="3"/>`,
    solid('M13 0L26 13L13 26L0 13Z', SIGNAL),
    `<path d="${PLUS}" fill="none" stroke="${PAPER}" stroke-opacity=".4" stroke-width="2"/>`,
  ]
  const lanes = [1420, 1490, 1530, 1400, 1460, 1510, 1430, 1500, 1540, 1450, 1480, 1410]
  let floaters = ''
  shapes.forEach((shape, i) => {
    const ms = 38000 + ((i * 7919) % 26000)
    floaters += `<g transform="translate(${lanes[i]} 1080)"><g style="${loop('float', ms, i * 5333)}" class="spinbox">${shape}</g></g>`
  })

  let floorLines = ''
  for (let x = -1600; x <= 3200; x += 140) floorLines += `<path d="M800 760L${x} 1000"/>`
  for (let k = 1; k <= 9; k++) floorLines += `<path d="M0 ${(760 + 240 * (k / 9) ** 2).toFixed(1)}H1600"/>`

  const charY = 706
  const DX = BAR_X - 4
  const CX = BAR_X + 74
  const DY = charY - 8
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMid slice">
<style>
@keyframes drift{0%{transform:translate(0,0)}50%{transform:translate(70px,-40px)}100%{transform:translate(0,0)}}
@keyframes scan{from{transform:translateY(0)}to{transform:translateY(1400px)}}
@keyframes tw{0%,100%{opacity:.1}50%{opacity:.6}}
@keyframes float{from{transform:translateY(0) rotate(0deg)}to{transform:translateY(-1300px) rotate(360deg)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes rush{from{transform:translateY(0);opacity:0}15%{opacity:.45}to{transform:translateY(240px);opacity:0}}
@keyframes breathe{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes hover{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes wave{from{transform:translateX(0)}to{transform:translateX(-70px)}}
@keyframes bubble{0%{transform:translateY(0);opacity:0}15%{opacity:1}90%{opacity:.8}100%{transform:translateY(var(--h));opacity:0}}
@keyframes rise{from{transform:translateY(${fromY.toFixed(1)}px)}to{transform:translateY(${toY.toFixed(1)}px)}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-11px)}70%{transform:translateY(0)}82%{transform:translateY(-2px)}}
@keyframes blink{0%,93%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.1)}}
@keyframes glance{0%{transform:translateX(0)}18%,70%{transform:translateX(5px)}100%{transform:translateX(0)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}
@keyframes ice{0%,100%{transform:translateY(0) rotate(0deg)}50%{transform:translateY(3px) rotate(6deg)}}
.spinbox,.orbit,.ice{transform-box:fill-box;transform-origin:center}
.bob{transform-box:fill-box;${loop('bob', 3400, 0, 'ease-in-out')}}
.bob2{animation-delay:-${Math.round((now + 900) % 3400)}ms}
.busy .bob{${loop('hop', 760, 0, 'cubic-bezier(.3,0,.2,1)')}}
.busy .bob2{animation-delay:-${Math.round((now + 380) % 760)}ms}
.blink{transform-box:fill-box;transform-origin:center;${loop('blink', 5800)}}
.glance{animation:glance 1.5s cubic-bezier(.16,1,.3,1) 1}
.wave{${loop('wave', waveMs)}}
.wave2{${loop('wave', Math.round(waveMs * 1.6), 700)}}
</style>
<defs>
<linearGradient id="base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14162A"/><stop offset=".55" stop-color="#181C3F"/><stop offset="1" stop-color="${INK}"/></linearGradient>
<radialGradient id="bIndigo"><stop offset="0" stop-color="${SIGNAL}" stop-opacity=".2"/><stop offset="1" stop-color="${SIGNAL}" stop-opacity="0"/></radialGradient>
<radialGradient id="bDeep"><stop offset="0" stop-color="${SIGNAL_DEEP}" stop-opacity=".22"/><stop offset="1" stop-color="${SIGNAL_DEEP}" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse"><rect x="15" y="15" width="2" height="2" fill="#3A3D63"/></pattern>
<radialGradient id="fadeG" cx="50%" cy="45%" r="72%"><stop offset="0" stop-color="#fff" stop-opacity=".15"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff"/></radialGradient>
<mask id="fade"><rect width="1600" height="1000" fill="url(#fadeG)"/></mask>
<linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></linearGradient>
<mask id="floorM"><rect y="760" width="1600" height="240" fill="url(#floorG)"/></mask>
<linearGradient id="scanI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SIGNAL}" stop-opacity="0"/><stop offset="1" stop-color="${SIGNAL}" stop-opacity=".08"/></linearGradient>
<linearGradient id="juice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SIGNAL_SOFT}"/><stop offset=".3" stop-color="${SIGNAL}"/><stop offset="1" stop-color="${SIGNAL_DEEP}"/></linearGradient>
<clipPath id="barIn"><rect x="${BAR_X + 3}" y="${BAR_TOP + 3}" width="${BAR_W - 6}" height="${BAR_FLOOR - BAR_TOP - 6}" rx="3"/></clipPath>
</defs>
<rect width="1600" height="1000" fill="url(#base)"/>
<g style="${loop('drift', 37000, 9000, 'ease-in-out')}"><circle cx="1360" cy="200" r="620" fill="url(#bIndigo)"/></g>
<g style="${loop('drift', 43000, 17000, 'ease-in-out')}"><circle cx="200" cy="120" r="560" fill="url(#bDeep)"/></g>
<g style="${loop('drift', 47000, 21000, 'ease-in-out')}"><circle cx="900" cy="1000" r="600" fill="url(#bDeep)"/></g>
<rect width="1600" height="1000" fill="url(#dots)" mask="url(#fade)" opacity=".55"/>
<g mask="url(#floorM)" stroke="${SIGNAL}" stroke-width="1" fill="none" opacity=".4">${floorLines}</g>
<rect y="759" width="1600" height="1.5" fill="${SIGNAL}" opacity=".5"/>
<rect y="760" width="1600" height="1.5" fill="${SIGNAL_HI}" style="${loop('rush', 3400, 0, 'ease-in')}"/>
<g mask="url(#fade)" style="${loop('scan', 18000)}"><rect y="-240" width="1600" height="220" fill="url(#scanI)"/><rect y="-21" width="1600" height="1" fill="${SIGNAL}" opacity=".4"/></g>
${confetti}
<g opacity=".75">${floaters}</g>
<svg width="1600" height="1000" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMin meet">
<g transform="translate(1430 190)">
<g class="orbit" style="${loop('spin', 30000)}"><circle r="100" fill="none" stroke="${MIST}" stroke-opacity=".22" stroke-dasharray="2 10"/><circle cx="100" r="5" fill="${SIGNAL_SOFT}"/><rect x="-105" y="-4" width="8" height="8" fill="${PAPER}" fill-opacity=".8"/></g>
<g class="orbit" style="${loop('spin', 46000, 5000)};animation-direction:reverse"><circle r="140" fill="none" stroke="${SIGNAL}" stroke-opacity=".28"/><circle cy="140" r="4" fill="${PAPER}" fill-opacity=".7"/><circle cy="-140" r="5" fill="${SIGNAL}"/></g>
<g class="orbit" style="${loop('spin', 70000, 2000)}"><circle r="180" fill="none" stroke="${MIST}" stroke-opacity=".12" stroke-dasharray="14 8"/></g>
<g style="${loop('hover', 7000, 0, 'ease-in-out')}"><g transform="translate(-70 -64) scale(1.4)">${solid(LOGO, SIGNAL)}</g></g>
</g>
<path d="${pixels('DRUVE', 1380, 820, 8)}" fill="${PAPER}" opacity=".08"/>
</svg>
<g class="${busy ? 'busy' : ''}">
<rect x="${BAR_X}" y="${BAR_TOP}" width="${BAR_W}" height="${BAR_FLOOR - BAR_TOP}" rx="6" fill="${INK_DEEP}" fill-opacity=".75" stroke="${PAPER}" stroke-opacity=".28" stroke-width="1.5"/>
<g clip-path="url(#barIn)">
<g transform="translate(0 ${toY.toFixed(1)})" style="${riseStyle}">
<path class="wave2" d="${wave(2.5, BAR_X - 80, BAR_X + 120, depth)}" fill="${SIGNAL_SOFT}" fill-opacity=".4" transform="translate(0 -2)"/>
<path class="wave" d="${wave(2, BAR_X - 80, BAR_X + 120, depth)}" fill="url(#juice)"/>
${bubbles}
</g>
<rect x="${BAR_X + 6}" y="${BAR_TOP + 10}" width="3" height="${BAR_FLOOR - BAR_TOP - 20}" fill="#fff" fill-opacity=".1"/>
</g>
${ticks}
<path d="${pixels(big, BAR_X, BAR_FLOOR + 20, 8)}" fill="${PAPER}"/>
<path d="${pixels(tokens, BAR_X, BAR_FLOOR + 68, 3)}" fill="${MIST}"/>
<path d="${pixels('TOKENS', BAR_X, BAR_FLOOR + 92, 2)}" fill="${MUTED}"/>
<rect x="${BAR_X + 60}" y="${BAR_FLOOR + 91}" width="6" height="6" fill="${busy ? SIGNAL_HI : FAINT}" style="${busy ? loop('pulse', 1300, 0, 'ease-in-out') : ''}"/>
<path d="${pixels(busy ? 'WORKING' : 'IDLE', BAR_X + 72, BAR_FLOOR + 92, 2)}" fill="${busy ? SIGNAL_HI : MUTED}"/>

<g class="bob">
<path d="${sprite(DRUVE_BODY, DX, DY, 5)}" fill="${SIGNAL}"/>
<path d="${sprite(DRUVE_SHINE, DX, DY, 5)}" fill="${SIGNAL_HI}" opacity=".55"/>
<g class="${glance ? 'glance' : ''}"><g class="blink"><rect x="${DX + 25}" y="${DY + 30}" width="10" height="10" fill="${INK_DEEP}"/><rect x="${DX + 45}" y="${DY + 30}" width="10" height="10" fill="${INK_DEEP}"/></g></g>
</g>
<g class="bob bob2">
<path d="${sprite(CLAUDE_BODY, CX, charY + 12, 5)}" fill="${CLAUDE}"/>
<path d="${sprite(['..##########'], CX, charY + 12, 5)}" fill="${CLAUDE_HI}" opacity=".6"/>
<path d="${sprite(CLAUDE_LEGS, CX, charY + 42, 5)}" fill="${CLAUDE}"/>
<g class="blink"><rect x="${CX + 20}" y="${charY + 17}" width="5" height="10" fill="${INK_DEEP}"/><rect x="${CX + 45}" y="${charY + 17}" width="5" height="10" fill="${INK_DEEP}"/></g>
</g>
</g>
</svg>`
}
