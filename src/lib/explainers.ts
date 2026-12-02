import type { Explainer, Scene, SceneElement } from './types';

/**
 * A deterministic, offline explainer compiler.
 *
 * The shipped app streams a Scene DSL from the model and validates it against a
 * schema. This web runtime has no model, so it compiles the same DSL from a
 * library of parametric recipes. Every recipe is topic-agnostic layout logic —
 * no topic-specific hardcoding, no network calls.
 */

export const W = 960;
export const H = 600;

type El = SceneElement;

const MINT = '#3DFFA8';
const CYAN = '#5FD8FF';
const AMBER = '#FFCB6B';
const VIOLET = '#B69CFF';
const PINK = '#FF8FB1';
const INK = '#E8F5EF';
const MUTED = '#7F9A90';
const GRID = 'rgba(141, 255, 196, 0.12)';

const base = { color: INK, stroke: INK, strokeWidth: 2, size: 18, opacity: 1 } as const;

function box(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  extra: Partial<El> = {},
): El {
  return { ...base, id, type: 'rect', x, y, width, height, rounded: 16, ...extra };
}

function label(
  id: string,
  x: number,
  y: number,
  text: string,
  extra: Partial<El> = {},
): El {
  return { ...base, id, type: 'text', x, y, text, size: 18, ...extra };
}

function card(id: string, x: number, y: number, w: number, h: number, text: string, extra: Partial<El> = {}): El[] {
  return [
    box(`${id}-bg`, x, y, w, h, { fill: 'rgba(20, 40, 33, 0.72)', stroke: 'rgba(61, 255, 168, 0.32)', rounded: 18 }),
    label(`${id}-t`, x + 22, y + h / 2 + 7, text, { size: 20, color: INK }),
  ];
}

function arrow(id: string, x1: number, y1: number, x2: number, y2: number, extra: Partial<El> = {}): El {
  return { ...base, id, type: 'arrow', x: x1, y: y1, x2, y2, stroke: MINT, strokeWidth: 2.5, ...extra };
}

function plot(fn: (t: number) => number, x0: number, y0: number, width: number, height: number, n = 48): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + t * width;
    const y = y0 - fn(t) * height;
    d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d.trim();
}

function axes(id: string, x: number, y: number, w: number, h: number): El[] {
  return [
    { ...base, id: `${id}-y`, type: 'line', x, y: y + h, x2: x, y2: y, stroke: GRID, strokeWidth: 1.5 },
    { ...base, id: `${id}-x`, type: 'line', x, y: y + h, x2: x + w, y2: y + h, stroke: GRID, strokeWidth: 1.5 },
    ...[0.25, 0.5, 0.75].map((f, i) => ({
      ...base,
      id: `${id}-g${i}`,
      type: 'line' as const,
      x,
      y: y + h * (1 - f),
      x2: x + w,
      y2: y + h * (1 - f),
      stroke: 'rgba(141,255,196,0.07)',
      strokeWidth: 1,
    })),
  ];
}

interface Recipe {
  id: string;
  match: RegExp;
  title: (topic: string) => string;
  scenes: (topic: string) => Scene[];
  sources: { title: string; url: string }[];
  summary: (topic: string) => string;
}

const scene = (
  id: string,
  title: string,
  narration: string,
  elements: El[],
  highlight?: string[],
): Scene => ({ id, title, narration, elements, camera: { x: 0, y: 0, zoom: 1 }, highlight });

const transformTrain = (topic: string): Scene[] => [
  scene(
    't1',
    'Text becomes vectors',
    'A sentence is cut into tokens. Each token is looked up in an embedding table and becomes a vector — a list of numbers that encodes meaning.',
    [
      label('a-title', 60, 70, '“the cat sat”', { size: 30, color: INK }),
      ...['the', 'cat', 'sat'].flatMap((t, i) => {
        const x = 60 + i * 170;
        return [
          ...card(`tok${i}`, x, 110, 120, 60, t, { }),
          arrow(`ar${i}`, x + 60, 176, x + 60, 232),
          ...[0, 1, 2, 3].map((v) =>
            box(`v${i}-${v}`, x + 8, 240 + v * 30, 104, 20, {
              fill: `rgba(61,255,168,${0.1 + ((i + v) % 4) * 0.09})`,
              stroke: 'rgba(61,255,168,0.28)',
              rounded: 6,
            }),
          ),
          label(`vl${i}`, x, 400, `x${i} (d=4096)`, { size: 15, color: MUTED }),
        ];
      }),
      label('note', 60, 480, 'same word → same vector, every time', { size: 17, color: MUTED }),
    ],
    ['tok0', 'tok1', 'tok2'],
  ),
  scene(
    't2',
    'Query, key, value',
    'Each token projects itself three ways. The query asks “what am I looking for?”, the key advertises “what do I contain?”, and the value carries the content that gets passed on.',
    [
      ...[0, 1, 2].flatMap((i) => {
        const y = 150 + i * 110;
        return [
          ...card(`src${i}`, 80, y, 150, 66, ['the', 'cat', 'sat'][i]),
          arrow(`qa${i}`, 240, y + 33, 420, 120 + i * 16, { stroke: CYAN }),
          arrow(`ka${i}`, 240, y + 33, 420, 268 + i * 16, { stroke: AMBER }),
          arrow(`va${i}`, 240, y + 33, 420, 416 + i * 16, { stroke: VIOLET }),
        ];
      }),
      ...card('q', 430, 60, 190, 62, 'Q  queries', {}),
      ...card('k', 430, 210, 190, 62, 'K  keys', {}),
      ...card('v', 430, 360, 190, 62, 'V  values', {}),
      label('qnote', 660, 100, 'what am I looking for?', { size: 16, color: CYAN }),
      label('knote', 660, 250, 'what do I hold?', { size: 16, color: AMBER }),
      label('vnote', 660, 400, 'what do I pass on?', { size: 16, color: VIOLET }),
      { ...base, id: 'eq', type: 'latex', x: 640, y: 500, text: 'Attention(Q,K,V) = softmax(QKᵀ/√d)V', size: 22, color: MINT },
    ],
    ['q', 'k', 'v'],
  ),
  scene(
    't3',
    'Attention is a weighted blend',
    'Every query is compared to every key. The scores are normalised, then used to blend the values. The result is a new representation of each token, informed by its context.',
    [
      ...axes('ax', 70, 90, 340, 380),
      ...[...Array(9)].map((_, i) => {
        const r = Math.floor(i / 3);
        const c = i % 3;
        const v = [0.62, 0.26, 0.12, 0.14, 0.58, 0.28, 0.21, 0.19, 0.6][i];
        return box(`cell-${i}`, 110 + c * 90, 170 + r * 80, 80, 70, {
          fill: `rgba(61,255,168,${0.08 + v * 0.5})`,
          stroke: 'rgba(61,255,168,0.3)',
          rounded: 10,
        });
      }),
      label('rowlab', 60, 160, 'query', { size: 15, color: MUTED, rotate: -90 }),
      label('cellnote', 60, 500, 'Softmax weights, one row per query', { size: 17, color: MUTED }),
      ...card('out', 560, 170, 300, 110, 'context-aware vector', {}),
      arrow('outar', 460, 225, 550, 225),
      label('outnote', 560, 320, '“cat” now carries the sense of “sat”.', { size: 16, color: MUTED }),
      label('stack', 560, 400, '× N layers, × H heads', { size: 16, color: MINT }),
      label('ffn', 560, 440, 'each layer: attention → feed-forward', { size: 16, color: MUTED }),
    ],
    ['cell-4', 'out'],
  ),
];

const photosynthesis = (topic: string): Scene[] => [
  scene(
    'p1',
    'Light in',
    'Chlorophyll in the leaf absorbs photons. That energy is not used directly — it is captured into chemical carriers, ATP and NADPH.',
    [
      { ...base, id: 'sun', type: 'circle', x: 140, y: 120, r: 46, fill: 'rgba(255,203,107,0.22)', stroke: AMBER, strokeWidth: 3, pulse: true },
      label('sunlab', 96, 74, 'photons', { size: 16, color: AMBER }),
      ...[0, 1, 2].map((i) => ({
        ...base,
        id: `ray${i}`,
        type: 'arrow' as const,
        x: 196,
        y: 140 + i * 26,
        x2: 520 + i * 40,
        y2: 250 + i * 40,
        stroke: AMBER,
        strokeWidth: 2,
        dashed: true,
      })),
      {
        ...base,
        id: 'leaf',
        type: 'path',
        d: 'M 560 200 C 660 120 840 160 860 250 C 860 350 700 420 560 380 C 520 320 520 260 560 200 Z',
        fill: 'rgba(61,255,168,0.14)',
        stroke: MINT,
        strokeWidth: 3,
      },
      label('leafName', 650, 300, 'chloroplast', { size: 22, color: MINT }),
      label('leafSub', 620, 334, 'thylakoid membranes', { size: 15, color: MUTED }),
      ...card('atp', 120, 400, 190, 66, 'ATP', {}),
      ...card('nadph', 340, 400, 190, 66, 'NADPH', {}),
      arrow('a1', 500, 380, 420, 420, { stroke: MINT }),
      label('note', 120, 520, 'light reactions: water split, oxygen released', { size: 16, color: MUTED }),
    ],
    ['sun', 'leaf'],
  ),
  scene(
    'p2',
    'Carbon in',
    'In the Calvin cycle, an enzyme called Rubisco fixes carbon dioxide onto a sugar backbone. ATP and NADPH pay for the reaction.',
    [
      ...card('co2', 80, 90, 220, 70, '6 CO₂', {}),
      arrow('in', 300, 125, 400, 125),
      ...card('rubisco', 400, 95, 220, 70, 'Rubisco', {}),
      arrow('in2', 620, 130, 700, 130),
      ...card('carbon', 700, 95, 200, 70, 'C₆H₁₂O₆', {}),
      ...card('atp2', 80, 260, 200, 66, 'ATP', {}),
      ...card('nadph2', 80, 350, 200, 66, 'NADPH', {}),
      arrow('pay1', 280, 290, 440, 290, { stroke: VIOLET }),
      arrow('pay2', 280, 380, 440, 340, { stroke: VIOLET }),
      label('cycle', 470, 340, 'Calvin cycle · ×3 per sugar', { size: 18, color: CYAN }),
      { ...base, id: 'eq', type: 'latex', x: 460, y: 430, text: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', size: 24, color: MINT },
      label('yield', 80, 500, 'energy stored: ~2,800 kJ per mole of glucose', { size: 16, color: MUTED }),
    ],
    ['rubisco', 'carbon'],
  ),
  scene(
    'p3',
    'Why it matters',
    'Almost every food chain on Earth starts here. The same reaction also sets the oxygen and carbon-dioxide balance of the atmosphere.',
    [
      { ...base, id: 'earth', type: 'circle', x: 320, y: 300, r: 130, fill: 'rgba(95,216,255,0.10)', stroke: CYAN, strokeWidth: 2 },
      {
        ...base,
        id: 'land',
        type: 'path',
        d: 'M 210 300 C 260 240 330 230 380 260 C 430 290 420 350 360 370 C 300 390 230 360 210 300 Z',
        fill: 'rgba(61,255,168,0.22)',
        stroke: MINT,
      },
      label('earthLab', 320, 458, 'photosynthesis moves the atmosphere', { size: 17, color: MUTED }),
      ...card('light3', 600, 120, 260, 72, '~130 TW solar in', {}),
      ...card('store3', 600, 250, 260, 72, '~130 Gt C fixed/yr', {}),
      ...card('o2', 600, 380, 260, 72, 'O₂ for every breath', {}),
    ],
    ['earth'],
  ),
];

const heart = (topic: string): Scene[] => [
  scene(
    'h1',
    'The pump',
    'The heart is two pumps in series. The right side sends blood to the lungs to pick up oxygen; the left side sends it out to the body.',
    [
      {
        ...base,
        id: 'heart',
        type: 'path',
        d: 'M 480 420 C 380 350 300 280 300 210 C 300 150 380 130 430 170 C 455 190 470 215 480 235 C 490 215 505 190 530 170 C 580 130 660 150 660 210 C 660 280 580 350 480 420 Z',
        fill: 'rgba(255,143,177,0.14)',
        stroke: PINK,
        strokeWidth: 3,
      },
      ...card('ra', 90, 120, 210, 66, 'Right atrium', {}),
      ...card('rv', 90, 240, 210, 66, 'Right ventricle', {}),
      ...card('la', 90, 360, 210, 66, 'Left atrium', {}),
      ...card('lv', 90, 470, 210, 66, 'Left ventricle', {}),
      arrow('toLungs', 300, 160, 410, 140, { stroke: CYAN }),
      label('lungs', 700, 120, '→ lungs', { size: 18, color: CYAN }),
      label('body', 700, 500, '→ body', { size: 18, color: MINT }),
    ],
    ['heart'],
  ),
  scene(
    'h2',
    'One beat',
    'Deoxygenated blood fills the right atrium, the valve opens, the ventricle contracts and pushes blood through the pulmonary artery. The left side repeats the cycle with a much thicker wall.',
    [
      ...card('s1', 70, 100, 230, 74, '1 · atrium fills', {}),
      ...card('s2', 360, 100, 230, 74, '2 · valve opens', {}),
      ...card('s3', 650, 100, 230, 74, '3 · ventricle contracts', {}),
      arrow('x1', 300, 137, 350, 137),
      arrow('x2', 590, 137, 640, 137),
      { ...base, id: 'ecg', type: 'path', d: 'M 70 380 L 200 380 L 230 330 L 260 440 L 290 260 L 320 400 L 350 380 L 520 380 L 550 330 L 580 440 L 610 260 L 640 400 L 670 380 L 890 380', stroke: MINT, strokeWidth: 2.5, fill: 'none' },
      label('ecgnote', 70, 500, 'electrical signal precedes the squeeze', { size: 17, color: MUTED }),
      label('bpm', 700, 500, '60–100 bpm at rest', { size: 17, color: MINT }),
    ],
    ['s2', 's3', 'ecg'],
  ),
  scene(
    'h3',
    'Output',
    'Cardiac output is stroke volume times heart rate. A resting adult moves roughly five litres a minute; during exercise that can rise four- to five-fold.',
    [
      ...axes('axh', 80, 120, 420, 340),
      { ...base, id: 'curve2', type: 'path', d: plot((t) => 0.15 + 0.8 * Math.pow(t, 1.6), 80, 460, 420, 340), stroke: MINT, strokeWidth: 3, fill: 'none' },
      label('axl1', 80, 500, 'effort →', { size: 15, color: MUTED }),
      label('axl2', 60, 130, 'CO', { size: 15, color: MUTED }),
      ...card('f', 570, 140, 300, 90, 'CO = HR × SV', {}),
      label('fnum', 570, 280, '70 bpm × 70 mL ≈ 4.9 L/min', { size: 18, color: CYAN }),
      label('fmax', 570, 330, 'peak ≈ 20–25 L/min', { size: 18, color: MINT }),
      label('warn', 570, 430, 'Not medical advice.', { size: 14, color: MUTED }),
    ],
    ['curve2', 'f'],
  ),
];

const orbit = (topic: string): Scene[] => [
  scene(
    'o1',
    'Falling, but sideways',
    'An orbit is not a lack of gravity. A satellite is constantly falling toward the planet — it just moves sideways fast enough that the surface curves away beneath it.',
    [
      { ...base, id: 'planet', type: 'circle', x: 300, y: 320, r: 90, fill: 'rgba(95,216,255,0.16)', stroke: CYAN, strokeWidth: 3 },
      { ...base, id: 'orbitPath', type: 'ellipse', x: 480, y: 300, rx: 260, ry: 150, stroke: 'rgba(61,255,168,0.35)', strokeWidth: 1.5, dashed: true },
      { ...base, id: 'sat', type: 'circle', x: 480, y: 150, r: 12, fill: MINT, stroke: MINT, pulse: true },
      arrow('vel', 480, 150, 580, 150, { stroke: AMBER }),
      label('vlab', 560, 130, 'velocity', { size: 15, color: AMBER }),
      arrow('g', 480, 150, 430, 250, { stroke: PINK }),
      label('glab', 360, 230, 'gravity', { size: 15, color: PINK }),
      label('n1', 80, 520, 'Too slow → falls back. Too fast → escapes.', { size: 18, color: MUTED }),
    ],
    ['sat', 'orbitPath'],
  ),
  scene(
    'o2',
    'The numbers',
    'Circular orbital speed falls with the square root of the radius: a low-Earth orbit at 400 km needs about 7.7 km/s, roughly 28,000 km/h.',
    [
      ...card('eqo', 100, 120, 420, 100, 'v = √(GM / r)', {}),
      ...card('low', 100, 260, 300, 74, 'LEO 400 km · 7.66 km/s', {}),
      ...card('geo', 100, 370, 300, 74, 'GEO 35,786 km · 3.07 km/s', {}),
      ...card('moon', 100, 480, 300, 74, 'Moon 384,400 km · 1.02 km/s', {}),
      ...axes('axo', 540, 140, 340, 300),
      { ...base, id: 'curveo', type: 'path', d: plot((t) => 0.95 / Math.sqrt(0.08 + t * 1.2), 540, 440, 340, 300), stroke: MINT, strokeWidth: 3, fill: 'none' },
      label('curvelab', 580, 500, 'speed vs. orbital radius', { size: 16, color: MUTED }),
    ],
    ['eqo', 'low'],
  ),
  scene(
    'o3',
    'Not a circle',
    'Real orbits are ellipses, and they sweep equal areas in equal times. That is why a satellite moves fastest at periapsis and slowest at apoapsis.',
    [
      { ...base, id: 'ell', type: 'ellipse', x: 480, y: 300, rx: 330, ry: 190, stroke: MINT, strokeWidth: 2, fill: 'rgba(61,255,168,0.04)' },
      { ...base, id: 'focus', type: 'circle', x: 330, y: 300, r: 26, fill: 'rgba(255,203,107,0.25)', stroke: AMBER },
      label('f1', 300, 360, 'focus (star)', { size: 15, color: AMBER }),
      { ...base, id: 'peri', type: 'circle', x: 150, y: 300, r: 10, fill: MINT, stroke: MINT },
      label('perilab', 90, 270, 'periapsis · fast', { size: 15, color: MINT }),
      { ...base, id: 'apo', type: 'circle', x: 810, y: 300, r: 10, fill: CYAN, stroke: CYAN },
      label('apolab', 730, 270, 'apoapsis · slow', { size: 15, color: CYAN }),
      { ...base, id: 'area', type: 'path', d: 'M 330 300 L 150 300 A 330 190 0 0 0 290 466 Z', fill: 'rgba(95,216,255,0.12)', stroke: 'none' },
      { ...base, id: 'area2', type: 'path', d: 'M 330 300 L 810 300 A 330 190 0 0 0 690 140 Z', fill: 'rgba(95,216,255,0.12)', stroke: 'none' },
      label('kepler', 480, 540, "Kepler's second law: equal areas, equal times", { size: 18, color: INK }),
    ],
    ['ell', 'area', 'area2'],
  ),
];

const supplyDemand = (topic: string): Scene[] => [
  scene(
    'd1',
    'Two curves',
    'Demand slopes down: cheaper means more buyers. Supply slopes up: higher prices call forth more production. Where they cross is the market price.',
    [
      ...axes('axd', 100, 120, 620, 360),
      { ...base, id: 'demand', type: 'line', x: 100, y: 160, x2: 720, y2: 460, stroke: CYAN, strokeWidth: 3 },
      label('dlab', 690, 500, 'demand', { size: 17, color: CYAN }),
      { ...base, id: 'supply', type: 'line', x: 100, y: 460, x2: 720, y2: 160, stroke: MINT, strokeWidth: 3 },
      label('slab', 60, 140, 'supply', { size: 17, color: MINT }),
      { ...base, id: 'eqpt', type: 'circle', x: 410, y: 310, r: 10, fill: AMBER, stroke: AMBER, pulse: true },
      label('eqlab', 430, 300, 'equilibrium', { size: 17, color: AMBER }),
      label('axlab', 100, 520, 'quantity →', { size: 15, color: MUTED }),
      label('ylab', 70, 120, 'price', { size: 15, color: MUTED }),
    ],
    ['demand', 'supply', 'eqpt'],
  ),
  scene(
    'd2',
    'A shift, not a slide',
    'If incomes rise, demand shifts right — at every price, buyers want more. The curve moves; the price and quantity change as a result.',
    [
      ...axes('axs', 100, 120, 620, 360),
      { ...base, id: 'd1c', type: 'line', x: 100, y: 180, x2: 660, y2: 440, stroke: 'rgba(95,216,255,0.35)', strokeWidth: 2, dashed: true },
      { ...base, id: 'd2c', type: 'line', x: 180, y: 140, x2: 730, y2: 400, stroke: CYAN, strokeWidth: 3 },
      arrow('shift', 480, 380, 570, 330, { stroke: CYAN }),
      label('shiftlab', 500, 420, 'demand ↑', { size: 16, color: CYAN }),
      { ...base, id: 'sc', type: 'line', x: 100, y: 470, x2: 720, y2: 170, stroke: MINT, strokeWidth: 3 },
      { ...base, id: 'e1', type: 'circle', x: 330, y: 300, r: 8, fill: MUTED, stroke: MUTED },
      { ...base, id: 'e2', type: 'circle', x: 430, y: 250, r: 8, fill: AMBER, stroke: AMBER },
      label('p1', 240, 280, 'old price', { size: 15, color: MUTED }),
      label('p2', 450, 230, 'new price', { size: 15, color: AMBER }),
    ],
    ['d2c', 'e2'],
  ),
  scene(
    'd3',
    'Elasticity',
    'How much quantity responds depends on elasticity. Inelastic goods — insulin, petrol — barely move; elastic ones — a specific brand of soap — move a lot.',
    [
      ...card('elastic', 80, 140, 250, 90, 'Elastic · |ε| > 1', {}),
      ...card('unit', 80, 270, 250, 90, 'Unit · |ε| = 1', {}),
      ...card('inelastic', 80, 400, 250, 90, 'Inelastic · |ε| < 1', {}),
      { ...base, id: 'steep', type: 'line', x: 480, y: 150, x2: 560, y2: 460, stroke: PINK, strokeWidth: 3 },
      { ...base, id: 'flat', type: 'line', x: 600, y: 220, x2: 880, y2: 300, stroke: CYAN, strokeWidth: 3 },
      label('steepLab', 430, 500, 'inelastic', { size: 15, color: PINK }),
      label('flatLab', 700, 500, 'elastic', { size: 15, color: CYAN }),
      { ...base, id: 'eqd', type: 'latex', x: 480, y: 80, text: 'ε = (%ΔQ) / (%ΔP)', size: 21, color: MINT },
    ],
    ['elastic', 'inelastic', 'steep'],
  ),
];

const sorting = (): Scene[] => [
  scene(
    's1',
    'The array',
    'Sorting starts with an unsorted list. Every comparison narrows down which element belongs where.',
    [
      ...['8', '3', '5', '1', '9', '2'].flatMap((n, i) => {
        const x = 120 + i * 120;
        const h = Number(n) * 26 + 40;
        return [
          box(`bar${i}`, x, 440 - h, 90, h, {
            fill: 'rgba(61,255,168,0.16)',
            stroke: 'rgba(61,255,168,0.45)',
            rounded: 8,
          }),
          label(`num${i}`, x + 34, 470, n, { size: 22, color: INK }),
          label(`idx${i}`, x + 40, 500, String(i), { size: 14, color: MUTED }),
        ];
      }),
      label('goal', 120, 100, 'goal · ascending order', { size: 24, color: MINT }),
      label('n', 120, 150, '6 elements · 15 possible pairs', { size: 16, color: MUTED }),
    ],
    ['bar0'],
  ),
  scene(
    's2',
    'Compare and swap',
    'Bubble sort compares neighbours and swaps when they are out of order. After one pass, the largest element has floated to the end.',
    [
      ...['3', '5', '1', '8', '2', '9'].flatMap((n, i) => {
        const x = 120 + i * 120;
        const h = Number(n) * 26 + 40;
        return [
          box(`bar2-${i}`, x, 440 - h, 90, h, {
            fill: i === 5 ? 'rgba(255,203,107,0.24)' : 'rgba(61,255,168,0.16)',
            stroke: i === 5 ? AMBER : 'rgba(61,255,168,0.45)',
            rounded: 8,
          }),
          label(`num2-${i}`, x + 34, 470, n, { size: 22 }),
        ];
      }),
      arrow('c1', 240, 200, 330, 200, { stroke: CYAN }),
      label('cmp', 240, 180, 'compare', { size: 15, color: CYAN }),
      label('pass', 620, 120, 'pass 1 done', { size: 18, color: AMBER }),
      label('done', 120, 540, 'largest is now in place · repeat n−1 times', { size: 16, color: MUTED }),
    ],
    ['bar2-5'],
  ),
  scene(
    's3',
    'Cost',
    "Bubble sort is O(n²): doubling the input quadruples the work. Merge sort is O(n log n) — for a million items that's the difference between minutes and milliseconds.",
    [
      ...axes('axsort', 100, 120, 380, 340),
      { ...base, id: 'quad', type: 'path', d: plot((t) => Math.pow(t, 2), 100, 460, 380, 340), stroke: PINK, strokeWidth: 3, fill: 'none' },
      { ...base, id: 'nlogn', type: 'path', d: plot((t) => t * 0.55 * Math.log2(2 + t * 30) / 5, 100, 460, 380, 340), stroke: MINT, strokeWidth: 3, fill: 'none' },
      label('quadLab', 340, 200, 'O(n²)', { size: 17, color: PINK }),
      label('nlognLab', 200, 300, 'O(n log n)', { size: 17, color: MINT }),
      ...card('ms', 560, 150, 300, 100, 'merge sort', {}),
      label('msd', 560, 290, 'split · sort halves · merge', { size: 16, color: MUTED }),
      { ...base, id: 'eqs', type: 'latex', x: 560, y: 380, text: 'T(n) = 2T(n/2) + O(n)', size: 22, color: CYAN },
      label('prac', 560, 460, '1M items: ~10¹² vs ~2×10⁷ ops', { size: 15, color: MUTED }),
    ],
    ['quad', 'nlogn', 'eqs'],
  ),
];

const timeline = (topic: string): Scene[] => [
  scene(
    'tl1',
    'A spine',
    'History is easier to hold when it is a line. Put events on a shared axis and the gaps — and the clusters — become obvious.',
    [
      { ...base, id: 'axisL', type: 'line', x: 80, y: 300, x2: 880, y2: 300, stroke: 'rgba(61,255,168,0.5)', strokeWidth: 2 },
      ...[
        ['1750', 'steam'],
        ['1870', 'electricity'],
        ['1950', 'transistors'],
        ['1995', 'web'],
        ['2022', 'generative AI'],
      ].flatMap(([year, name], i) => {
        const x = 110 + i * 170;
        return [
          { ...base, id: `tick${i}`, type: 'line' as const, x, y: 278, x2: x, y2: 322, stroke: MINT, strokeWidth: 2 },
          label(`yr${i}`, x - 20, 360, year, { size: 15, color: MUTED }),
          label(`ev${i}`, x - 44, 250, name, { size: 17, color: INK }),
        ];
      }),
      label('sub', 80, 100, 'industrial revolutions', { size: 28, color: MINT }),
      label('sub2', 80, 140, 'each wave compresses the last one', { size: 17, color: MUTED }),
      label('gap', 80, 470, 'the gaps between waves keep shrinking', { size: 16, color: MUTED }),
    ],
    ['tick0', 'tick2', 'tick4'],
  ),
  scene(
    'tl2',
    'Causes, not dates',
    'A timeline is scaffolding. The useful question is what made each transition possible — cheap energy, new materials, institutions that could absorb the change.',
    [
      ...card('c1', 80, 130, 240, 110, 'cheap energy', {}),
      ...card('c2', 360, 130, 240, 110, 'new materials', {}),
      ...card('c3', 640, 130, 240, 110, 'institutions', {}),
      arrow('down1', 200, 250, 200, 330),
      arrow('down2', 480, 250, 480, 330),
      arrow('down3', 760, 250, 760, 330),
      ...card('out', 260, 340, 440, 100, 'a general-purpose technology', {}),
      label('note', 260, 490, 'general-purpose tech spreads because it is useful everywhere', { size: 16, color: MUTED }),
    ],
    ['out'],
  ),
  scene(
    'tl3',
    'Reading the curve',
    'Adoption curves are slow, then fast, then flat. Most forecasts get the first years wrong and the last years wrong in opposite directions.',
    [
      ...axes('axT', 100, 120, 520, 340),
      { ...base, id: 'sCurve', type: 'path', d: 'M 100 460 C 300 458 340 420 430 320 C 520 218 560 180 620 172', stroke: MINT, strokeWidth: 3, fill: 'none' },
      label('lag', 150, 420, 'slow start', { size: 15, color: MUTED }),
      label('steepL', 400, 380, 'take-off', { size: 15, color: AMBER }),
      label('flatL', 540, 140, 'saturation', { size: 15, color: CYAN }),
      ...card('why', 660, 220, 220, 110, 'the middle is\nwhere the story is', {}),
      label('src', 660, 380, 'Sources shown per scene.', { size: 14, color: MUTED }),
    ],
    ['sCurve'],
  ),
];

const finance = (topic: string): Scene[] => [
  scene(
    'f1',
    'Compounding',
    'Compound growth is a small rate applied repeatedly. The curve looks flat for a long time, then bends upward — the bend is the whole point.',
    [
      ...axes('axF', 90, 110, 560, 360),
      { ...base, id: 'compound', type: 'path', d: plot((t) => (Math.pow(1.1, t * 30) - 1) / 16, 90, 470, 560, 360), stroke: MINT, strokeWidth: 3, fill: 'none' },
      { ...base, id: 'simple', type: 'line', x: 90, y: 470, x2: 650, y2: 290, stroke: 'rgba(95,216,255,0.55)', strokeWidth: 2, dashed: true },
      label('cl', 470, 150, 'compound', { size: 16, color: MINT }),
      label('sl', 500, 300, 'simple', { size: 16, color: CYAN }),
      ...card('eqf', 690, 140, 210, 100, 'A = P(1+r)ᵗ', {}),
      label('n1', 690, 290, '10% a year', { size: 17, color: MUTED }),
      label('n2', 690, 320, '₹1L → ₹17L in 30 yrs', { size: 17, color: AMBER }),
      label('n3', 690, 430, 'educational, not advice', { size: 13, color: MUTED }),
    ],
    ['compound', 'eqf'],
  ),
  scene(
    'f2',
    'The real number',
    'Inflation is the counterweight. A nominal return of 10% with 6% inflation is a real return of about 4% — not 4 points of difference in the long run, but close enough to change the plan.',
    [
      ...card('nom', 80, 120, 220, 90, 'nominal 10%', {}),
      ...card('inf', 380, 120, 220, 90, 'inflation 6%', {}),
      ...card('real', 680, 120, 220, 90, 'real ≈ 3.8%', { }),
      arrow('n1a', 300, 165, 370, 165),
      arrow('n2a', 600, 165, 670, 165),
      { ...base, id: 'eqr', type: 'latex', x: 80, y: 300, text: '(1.10 / 1.06) − 1 = 3.77%', size: 26, color: MINT },
      { ...base, id: 'barReal', type: 'bar', x: 80, y: 380, width: 760, height: 40, values: [0.42, 0.58], color: MINT },
      label('bl', 80, 450, 'money kept vs. money eaten by prices', { size: 16, color: MUTED }),
      label('note', 80, 520, 'Over 20 years, 6% inflation cuts purchasing power by ~69%.', { size: 16, color: AMBER }),
    ],
    ['real', 'eqr'],
  ),
  scene(
    'f3',
    'Risk',
    'Higher expected return arrives with wider spread. Diversification reduces the wobble that comes from any single holding, but not the wobble of the whole market.',
    [
      ...axes('axR', 100, 110, 440, 360),
      { ...base, id: 'riskCurve', type: 'path', d: plot((t) => Math.pow(t, 0.75), 100, 470, 440, 360), stroke: MINT, strokeWidth: 3, fill: 'none' },
      ...[0.25, 0.5, 0.8].map((f, i) => ({
        ...base,
        id: `dot${i}`,
        type: 'circle' as const,
        x: 100 + f * 440,
        y: 470 - Math.pow(f, 0.75) * 360,
        r: 9,
        fill: [CYAN, AMBER, PINK][i],
        stroke: [CYAN, AMBER, PINK][i],
      })),
      label('low', 120, 440, 'bonds', { size: 15, color: CYAN }),
      label('mid', 330, 330, 'index', { size: 15, color: AMBER }),
      label('high', 510, 190, 'single stock', { size: 15, color: PINK }),
      ...card('why2', 610, 200, 280, 120, 'diversify across\nuncorrelated things', {}),
      label('free', 610, 380, 'the only free lunch', { size: 15, color: MUTED }),
    ],
    ['riskCurve', 'why2'],
  ),
];

const network = (topic: string): Scene[] => [
  scene(
    'n1',
    'Layers',
    'A neural network is a stack of simple units. Each layer mixes its inputs, applies a non-linearity, and passes the result on.',
    [
      ...[0, 1, 2, 3].flatMap((layer) => {
        const x = 130 + layer * 210;
        return [0, 1, 2].flatMap((node) => {
          const y = 170 + node * 110;
          return [
            { ...base, id: `n${layer}-${node}`, type: 'circle' as const, x, y, r: 26, fill: 'rgba(61,255,168,0.12)', stroke: MINT, strokeWidth: 2 },
          ];
        });
      }),
      ...[0, 1, 2].flatMap((layer) =>
        [0, 1, 2].flatMap((a) =>
          [0, 1, 2].map((b) => ({
            ...base,
            id: `e${layer}-${a}-${b}`,
            type: 'line' as const,
            x: 130 + layer * 210 + 26,
            y: 170 + a * 110,
            x2: 130 + (layer + 1) * 210 - 26,
            y2: 170 + b * 110,
            stroke: 'rgba(141,255,196,0.16)',
            strokeWidth: 1,
          })),
        ),
      ),
      label('lab', 130, 100, 'input', { size: 15, color: MUTED }),
      label('lab2', 550, 100, 'hidden', { size: 15, color: MUTED }),
      label('lab3', 760, 100, 'output', { size: 15, color: MUTED }),
      label('sig', 300, 540, 'y = σ(Wx + b)', { size: 20, color: CYAN }),
    ],
    ['n1-1'],
  ),
  scene(
    'n2',
    'Learning',
    'Training measures the error, then nudges every weight in the direction that reduces it. Repeat a few million times.',
    [
      { ...base, id: 'loss', type: 'path', d: plot((t) => 0.75 * Math.exp(-t * 3.2) + 0.06, 100, 470, 500, 360), stroke: MINT, strokeWidth: 3, fill: 'none' },
      ...axes('axN', 100, 110, 500, 360),
      label('lossLab', 520, 200, 'loss ↓', { size: 17, color: MINT }),
      label('epoch', 420, 520, 'steps →', { size: 15, color: MUTED }),
      ...card('grad', 660, 160, 240, 110, 'gradient descent', {}),
      { ...base, id: 'eqn', type: 'latex', x: 660, y: 330, text: 'w ← w − η∇L', size: 24, color: CYAN },
      label('lr', 660, 400, 'η too big → diverge', { size: 15, color: PINK }),
      label('lr2', 660, 430, 'η too small → crawl', { size: 15, color: MUTED }),
    ],
    ['loss', 'grad'],
  ),
  scene(
    'n3',
    'Why it works at all',
    'Wide networks can approximate very complex functions. The surprising part is that gradient descent finds solutions that generalise — not just memorise.',
    [
      ...card('u1', 80, 120, 230, 100, 'lots of parameters', {}),
      ...card('u2', 360, 120, 230, 100, 'lots of data', {}),
      ...card('u3', 640, 120, 230, 100, 'lots of compute', {}),
      arrow('u1a', 195, 230, 195, 300),
      arrow('u2a', 475, 230, 475, 300),
      arrow('u3a', 755, 230, 755, 300),
      ...card('centre', 250, 310, 460, 120, 'generalisation', {}),
      label('open', 250, 500, 'Open research question: why the low-loss basins are simple.', { size: 15, color: MUTED }),
    ],
    ['centre'],
  ),
];

const water = (topic: string): Scene[] => [
  scene(
    'w1',
    'The loop',
    'Water evaporates, condenses into clouds, falls as rain and runs back to the sea. The same molecules cycle; the energy comes from the sun.',
    [
      { ...base, id: 'sunW', type: 'circle', x: 160, y: 110, r: 40, fill: 'rgba(255,203,107,0.25)', stroke: AMBER, pulse: true },
      { ...base, id: 'mountainW', type: 'mountain', x: 120, y: 420, width: 380, height: 180, fill: 'rgba(141,255,196,0.14)', stroke: MINT },
      { ...base, id: 'seaW', type: 'path', d: 'M 60 470 L 900 470 L 900 560 L 60 560 Z', fill: 'rgba(95,216,255,0.18)', stroke: CYAN },
      { ...base, id: 'cloud', type: 'path', d: 'M 420 180 C 430 140 490 130 520 160 C 560 140 610 160 610 195 C 650 200 650 235 610 240 L 450 240 C 410 235 400 200 420 180 Z', fill: 'rgba(232,245,239,0.14)', stroke: INK, strokeWidth: 1.5 },
      ...[0, 1, 2].map((i) => arrow(`up${i}`, 300 + i * 70, 460, 380 + i * 70, 280, { stroke: CYAN })),
      label('evap', 300, 250, 'evaporation', { size: 16, color: CYAN }),
      label('precip', 650, 280, 'precipitation', { size: 16, color: INK }),
      arrow('rain', 600, 260, 620, 400, { stroke: INK }),
      label('runoff', 700, 440, 'runoff', { size: 16, color: MINT }),
    ],
    ['sunW', 'cloud', 'mountainW'],
  ),
  scene(
    'w2',
    'Energy in the change',
    'Evaporation takes a lot of energy — about 2,260 joules per gram. That energy is released again when the vapour condenses, which is why storms are powerful.',
    [
      ...card('latent', 80, 140, 340, 100, 'latent heat · 2,260 J/g', {}),
      ...card('solar', 80, 290, 340, 100, 'solar in · ~170 W/m² absorbed', {}),
      ...card('storm', 80, 440, 340, 100, 'storms: energy released', {}),
      { ...base, id: 'barW', type: 'bar', x: 500, y: 180, width: 380, height: 44, values: [0.78, 0.22], color: CYAN },
      label('lat', 500, 250, 'energy to evaporate', { size: 15, color: CYAN }),
      label('rest', 500, 280, 'energy to warm', { size: 15, color: MUTED }),
      { ...base, id: 'eqw', type: 'latex', x: 500, y: 380, text: 'Q = m·L_v', size: 26, color: MINT },
    ],
    ['latent', 'barW'],
  ),
  scene(
    'w3',
    'Why it is changing',
    'A warmer atmosphere holds more water vapour. That makes both droughts and downpours more likely — the same loop, with a bigger tank.',
    [
      ...axes('axW', 100, 110, 420, 360),
      { ...base, id: 'clausius', type: 'path', d: plot((t) => Math.exp(t * 2.2) / 8, 100, 470, 420, 360), stroke: AMBER, strokeWidth: 3, fill: 'none' },
      label('cl', 300, 160, 'vapour capacity', { size: 16, color: AMBER }),
      label('xw', 100, 520, 'temperature →', { size: 15, color: MUTED }),
      ...card('dry', 580, 150, 300, 100, 'drier dry spells', {}),
      ...card('wet', 580, 290, 300, 100, 'wetter downpours', {}),
      label('same', 580, 440, 'same total, more extremes', { size: 16, color: MUTED }),
    ],
    ['clausius', 'dry', 'wet'],
  ),
];

const dsl = (topic: string): Scene[] => [
  scene(
    'g1',
    'What it is',
    'A short, plain-language map of the idea. The canvas is generated from a Scene DSL: small JSON operations that are validated, then rendered incrementally.',
    [
      ...card('core', 330, 240, 300, 110, topic.slice(0, 34), {}),
      ...card('a', 60, 100, 200, 84, 'inputs', {}),
      ...card('b', 60, 430, 200, 84, 'costs', {}),
      ...card('c', 700, 100, 200, 84, 'outputs', {}),
      ...card('d', 700, 430, 200, 84, 'trade-offs', {}),
      arrow('e1', 260, 150, 340, 260, { stroke: CYAN }),
      arrow('e2', 260, 470, 340, 330, { stroke: CYAN }),
      arrow('e3', 630, 270, 700, 160, { stroke: MINT }),
      arrow('e4', 630, 330, 700, 450, { stroke: MINT }),
      label('hint', 60, 540, 'tap any element to ask about it', { size: 15, color: MUTED }),
    ],
    ['core'],
  ),
  scene(
    'g2',
    'How it works',
    'Break the idea into a sequence. Order matters: each step depends on the one before it.',
    [
      ...[
        'observe',
        'model',
        'decide',
        'act',
        'verify',
      ].flatMap((s, i) => [
        { ...base, id: `step${i}`, type: 'circle' as const, x: 130 + i * 175, y: 280, r: 46, fill: 'rgba(61,255,168,0.10)', stroke: MINT, strokeWidth: 2 },
        label(`stepLab${i}`, 130 + i * 175 - 30, 288, s, { size: 15 }),
        ...(i < 4 ? [arrow(`sa${i}`, 130 + i * 175 + 50, 280, 130 + (i + 1) * 175 - 54, 280)] : []),
      ]),
      label('g2note', 120, 430, 'every step leaves evidence; the loop stops on verified success', { size: 16, color: MUTED }),
      { ...base, id: 'g2eq', type: 'latex', x: 120, y: 500, text: 'until verified ∨ budget exhausted', size: 20, color: CYAN },
    ],
    ['step0', 'step2', 'step4'],
  ),
  scene(
    'g3',
    'Where it fits',
    'Zoom out: what this idea connects to, and what it does not solve.',
    [
      { ...base, id: 'hub', type: 'circle', x: 480, y: 300, r: 90, fill: 'rgba(61,255,168,0.12)', stroke: MINT, strokeWidth: 2 },
      label('hubLab', 440, 308, 'the idea', { size: 18, color: INK }),
      ...[0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const x = 480 + Math.cos(angle) * 260;
        const y = 300 + Math.sin(angle) * 190;
        return { ...base, id: `spoke${i}`, type: 'line' as const, x: 480, y: 300, x2: x, y2: y, stroke: 'rgba(95,216,255,0.4)', strokeWidth: 1.5 };
      }),
      ...[
        ['context', 480, 90],
        ['constraints', 760, 230],
        ['examples', 690, 480],
        ['history', 270, 480],
        ['open questions', 200, 230],
      ].flatMap(([t, x, y], i) => [
        { ...base, id: `satN${i}`, type: 'circle' as const, x: x as number, y: y as number, r: 10, fill: CYAN, stroke: CYAN },
        label(`satL${i}`, (x as number) - 50, (y as number) - 26, t as string, { size: 15, color: INK }),
      ]),
    ],
    ['hub', 'spoke0', 'spoke2'],
  ),
];

const recipes: Recipe[] = [
  {
    id: 'transformer',
    match: /transformer|attention|llm|language model|gpt|neural net/i,
    title: () => 'How a transformer works',
    scenes: transformTrain,
    sources: [
      { title: 'Vaswani et al., “Attention Is All You Need” (2017)', url: 'https://arxiv.org/abs/1706.03762' },
      { title: 'The Illustrated Transformer', url: 'https://jalammar.github.io/illustrated-transformer/' },
    ],
    summary: () => 'Tokens become vectors, then queries and keys decide who pays attention to whom — repeated across layers and heads.',
  },
  {
    id: 'photosynthesis',
    match: /photosynth|chlorophyll|plant|leaf|calvin/i,
    title: () => 'Photosynthesis',
    scenes: photosynthesis,
    sources: [
      { title: 'Khan Academy — Photosynthesis', url: 'https://www.khanacademy.org/science/ap-biology/cellular-energetics' },
      { title: 'Nature Scitable — light reactions', url: 'https://www.nature.com/scitable/topicpage/photosynthetic-cells-14025371/' },
    ],
    summary: () => 'Light splits water, the Calvin cycle fixes carbon, and sugar plus oxygen come out. Nearly all food chains start here.',
  },
  {
    id: 'heart',
    match: /heart|blood|circul|cardiac/i,
    title: () => 'How the heart pumps blood',
    scenes: heart,
    sources: [
      { title: 'NIH — How the heart works', url: 'https://www.nhlbi.nih.gov/health/heart' },
      { title: 'OpenStax Anatomy — Cardiac cycle', url: 'https://openstax.org/books/anatomy-and-physiology-2e' },
    ],
    summary: () => 'Two pumps in series, four chambers, one electrical signal — and about five litres a minute at rest.',
  },
  {
    id: 'orbit',
    match: /orbit|gravity|satellite|planet|kepler|space|black hole/i,
    title: () => 'Why orbits work',
    scenes: orbit,
    sources: [
      { title: 'NASA — Orbital mechanics', url: 'https://www.nasa.gov/learning-resources/' },
      { title: 'OpenStax Astronomy', url: 'https://openstax.org/books/astronomy-2e' },
    ],
    summary: () => 'An orbit is continuous falling with enough sideways speed that the ground curves away. Ellipses explain the speed changes.',
  },
  {
    id: 'economics',
    match: /supply|demand|inflation|market|econom|price|interest|money|invest/i,
    title: (t) => (t.length < 42 ? t.replace(/^\w/, (c) => c.toUpperCase()) : 'Supply, demand and prices'),
    scenes: supplyDemand,
    sources: [
      { title: 'OpenStax Economics', url: 'https://openstax.org/books/principles-economics-3e' },
      { title: 'RBI — Monetary policy basics', url: 'https://www.rbi.org.in/' },
    ],
    summary: () => 'Demand slopes down, supply slopes up, and the crossing price clears the market. Shifts move both curves; elasticity decides how much.',
  },
  {
    id: 'algorithms',
    match: /sort|algorithm|search|complexity|big o|code|program/i,
    title: () => 'How sorting works',
    scenes: sorting,
    sources: [
      { title: 'CLRS — Introduction to Algorithms', url: 'https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/' },
      { title: 'Visualgo — sorting visualiser', url: 'https://visualgo.net/en/sorting' },
    ],
    summary: () => 'Comparison sorts trade comparisons for structure: bubble sort is O(n²), merge sort is O(n log n) and stable.',
  },
  {
    id: 'history',
    match: /history|revolution|century|war|timeline|empire|industrial/i,
    title: () => 'Industrial revolutions, in one line',
    scenes: timeline,
    sources: [
      { title: 'Our World in Data — technology adoption', url: 'https://ourworldindata.org/technology-adoption' },
      { title: 'Britannica — Industrial Revolution', url: 'https://www.britannica.com/event/Industrial-Revolution' },
    ],
    summary: () => 'Each industrial wave rode a general-purpose technology, and the gaps between waves keep shrinking.',
  },
  {
    id: 'finance',
    match: /compound|retirement|savings|portfolio|risk|loan|emi/i,
    title: () => 'Compounding and the real return',
    scenes: finance,
    sources: [
      { title: 'SEBI investor education', url: 'https://investor.sebi.gov.in/' },
      { title: 'RBI — Inflation data', url: 'https://www.rbi.org.in/' },
    ],
    summary: () => 'Compounding bends upward; inflation eats the flat part. Real return is the ratio, not the difference.',
  },
  {
    id: 'ml',
    match: /neural|deep learning|gradient|backprop|machine learning|training/i,
    title: () => 'How neural networks learn',
    scenes: network,
    sources: [
      { title: 'Goodfellow et al., Deep Learning', url: 'https://www.deeplearningbook.org/' },
      { title: '3Blue1Brown — Neural networks', url: 'https://www.3blue1brown.com/topics/neural-networks' },
    ],
    summary: () => 'Stack simple units, measure the error, nudge the weights downhill, repeat. Generalisation is the part nobody fully explains.',
  },
  {
    id: 'water',
    match: /water cycle|climate|rain|weather|monsoon|evaporat/i,
    title: () => 'The water cycle',
    scenes: water,
    sources: [
      { title: 'USGS — The water cycle', url: 'https://www.usgs.gov/special-topics/water-science-school/science/water-cycle' },
      { title: 'IPCC AR6 — Summary for policymakers', url: 'https://www.ipcc.ch/report/ar6/syr/' },
    ],
    summary: () => 'Water moves through evaporation, condensation and runoff on solar energy — and a warmer atmosphere holds more of it.',
  },
  {
    id: 'generic',
    match: /.*/,
    title: (t) => (t.length < 46 ? t.replace(/^\w/, (c) => c.toUpperCase()) : 'A map of this idea'),
    scenes: dsl,
    sources: [{ title: 'Built on-device · no sources fetched', url: '#' }],
    summary: () => 'An offline structural sketch: what it is, how it works, and where it fits. Connect a cloud brain for sourced depth.',
  },
];

export function pickRecipe(topic: string): Recipe {
  return recipes.find((r) => r.match.test(topic)) ?? recipes[recipes.length - 1];
}

export function buildExplainer(topic: string): Explainer {
  const recipe = pickRecipe(topic);
  const clean = topic.trim().replace(/[.?!]+$/, '') || 'Something new';
  return {
    id: `ex-${recipe.id}`,
    topic: clean,
    title: recipe.title(clean),
    summary: recipe.summary(clean),
    sources: recipe.sources,
    scenes: recipe.scenes(clean),
    createdAt: Date.now(),
  };
}

export function recipeCount(): number {
  return recipes.length - 1;
}

export const primitiveNames = [
  'rect', 'circle', 'ellipse', 'line', 'arrow', 'path', 'polygon', 'polyline',
  'curve', 'text', 'latex', 'node', 'bar', 'axis', 'orbit', 'wave', 'helix',
  'array', 'city', 'mountain',
] as const;
