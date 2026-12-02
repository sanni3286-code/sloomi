// Zeichnet Ben (Figur aus den Kopf-trifft-Welt-Reels) als SVG-Einzelbilder für die App.
// Nutzt die Figuren-Bibliothek aus pd-remotion. Aufruf: node scripts/draw-ben.mjs
// Ausgabe: public/ben/<pose>[-<variante>].svg — Varianten werden in der App für kleine Animationen getauscht.
import { writeFileSync, mkdirSync } from 'fs';
import { pathToFileURL } from 'url';
const { makeLib } = await import(pathToFileURL('C:/Users/Sandr/pd-remotion/src/lib.js').href);
const L = makeLib();
const { stand, seated, hand, sleeveTube, K, K5 } = L;
// App-Farben: Pullover Salbei (passt zum Fortschrittsring), Möbel Logo-Beige, Decke Logo-Salbei
const HB = '#5E544C', SB = '#94B8A0', PB = '#46504A';
const LOGO_BEIGE = '#E6DCD0', LOGO_SAGE = '#D2E0D5', SAGE_DARK = '#C3D3C7';
const FURN = '#E6DCD0', FURN_DARK = '#D9CCBC', MUG = '#F4EFE5';
L.setHF(HB);
const OUT = new URL('../public/ben/', import.meta.url);
mkdirSync(OUT, { recursive: true });

// Blick nach unten: Pupillen tiefer und etwas flacher (eyes 'n' als Basis).
const lookDown = (svg) => svg
  .split('cy="20" rx="7.5" ry="9"').join('cy="31" rx="7.5" ry="7"')
  .split('cx="-27" cy="16" r="2.4"').join('cx="-27" cy="28" r="2"')
  .split('cx="33" cy="16" r="2.4"').join('cx="33" cy="28" r="2"');

const steam = (v) => v === 0 ? '' : v === 1
  ? '<path d="M-10 -36 q-8 -12 0 -24 M8 -36 q-8 -12 0 -24" fill="none" stroke="#9a958d" stroke-width="5" stroke-linecap="round"/>'
  : '<path d="M-10 -38 q8 -12 0 -26 M8 -38 q8 -12 0 -26" fill="none" stroke="#9a958d" stroke-width="5" stroke-linecap="round"/>';
const mug = (x, y, s = 1, v = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M26 -10 q30 0 30 24 q0 24 -30 24" fill="none" stroke="#1b1b1b" stroke-width="7"/><rect x="-30" y="-24" width="60" height="66" rx="10" fill="${MUG}" ${K5}/>${steam(v)}</g>`;

const face = (o) => ({ hair: 'curly', brows: 'none', mouth: 'smile', eyes: 'n', ...o });

// 1 idle: döst auf dem Sofa unter der Decke
function idle() {
  const SX = 300, SC = .5, sy = 560 - 574 * SC, U = v => v * SC;
  let s = `<rect x="${SX - U(300)}" y="${sy + U(160)}" width="${U(600)}" height="${U(240)}" rx="16" fill="${FURN}" ${K}/>`;
  s += `<rect x="${SX - U(330)}" y="${sy + U(372)}" width="${U(660)}" height="${560 - sy - U(372)}" rx="12" fill="${FURN_DARK}" ${K}/>`;
  const blanket = `<path d="M-190 300 C -120 270 120 270 200 300 L 230 560 C 120 590 -120 590 -220 560 Z" fill="${LOGO_SAGE}" ${K}/><path d="M-150 360 h330 M-160 440 h360 M-180 520 h390" stroke="#BFD1C4" stroke-width="10"/><path d="M-100 300 v260 M0 290 v290 M100 300 v270" stroke="#BFD1C4" stroke-width="10"/>`;
  const arms = sleeveTube('M-118 176 C -150 240 -120 290 -50 300', 40, SB) + hand(-46, 300, 60, 1) +
    sleeveTube('M118 176 C 150 240 120 290 50 300', 40, SB) + hand(46, 300, -60, 1);
  const fig = (dy, lean) => s + seated({ x: SX, y: sy, s: SC, shirt: SB, pants: PB, face: face({ eyes: 'closed' }), armsBack: blanket, arms, lean, headDy: dy }) +
    `<rect x="${SX - U(380)}" y="${sy + U(250)}" width="${U(70)}" height="${560 - sy - U(250)}" rx="12" fill="${FURN}" ${K}/><rect x="${SX + U(310)}" y="${sy + U(250)}" width="${U(70)}" height="${560 - sy - U(250)}" rx="12" fill="${FURN}" ${K}/>`;
  // Atmen: Kopf hebt und senkt sich leicht
  return { w: 600, h: 580, frames: { '': fig(6, 8), breath: fig(0, 6), nod: fig(14, 12) } };
}

// 2 planning: Block und Stift, kratzt sich mit dem Stift am Kopf
function planning() {
  const SX = 300, SC = .5, sy = 580 - 600 * SC;
  const chair = `<rect x="${SX - 95}" y="${sy + 40}" width="190" height="150" rx="14" fill="${FURN}" ${K}/><rect x="${SX - 115}" y="${sy + 180}" width="230" height="26" rx="10" fill="${FURN_DARK}" ${K}/><path d="M${SX - 95} ${sy + 206} V580 M${SX + 95} ${sy + 206} V580" stroke="#1b1b1b" stroke-width="8" stroke-linecap="round"/>`;
  const pad = `<g transform="rotate(-8 -70 250)"><rect x="-150" y="190" width="150" height="190" rx="10" fill="#fff" ${K5}/><path d="M-130 240 h110 M-130 280 h110 M-130 320 h80" stroke="#9fb3a5" stroke-width="8" stroke-linecap="round"/></g>`;
  const armL = sleeveTube('M-118 176 C -150 240 -130 300 -80 320', 40, SB) + hand(-76, 322, 60, 1);
  // Stift-Arm: hx/hy = Handposition, Stift zeigt von der Hand zum Kopf
  const penArm = (hx, hy, c1, c2) => sleeveTube(`M118 176 C ${c1} ${c2} ${hx}`.replace(` ${hx}`, ` ${hx + 6} ${hy + 6}`), 40, SB) +
    `<path d="M${hx - 14} ${hy - 14} L ${hx - 44} ${hy - 104}" stroke="#D8B47A" stroke-width="12" stroke-linecap="round"/><path d="M${hx - 44} ${hy - 104} l-4 -14" stroke="#1b1b1b" stroke-width="6" stroke-linecap="round"/>` +
    hand(hx, hy, -150, 1);
  const A = penArm(84, 74, '180 200', '150 120');
  const B = penArm(96, 50, '186 190', '166 96');
  const C = penArm(90, 62, '183 195', '158 108');
  const base = (arm, f) => chair + seated({ x: SX, y: sy, s: SC, shirt: SB, pants: PB, face: face({ eyes: 'n', mouth: 'flat', brows: 'lift', ...f }), arms: pad + armL + arm, lean: 6 });
  return { w: 600, h: 600, frames: { '': base(A), scratch1: base(B), scratch2: base(C), blink: base(A, { eyes: 'closed' }), think: base(A, { eyes: 'up', mouth: 'hm' }), idea: base(A, { eyes: 'happy', mouth: 'smile', brows: 'none' }) } };
}

// 2 planning (neu): steht, hält die Liste vor sich und schreibt; zwischendurch überlegen und am Kopf kratzen
function planningStand() {
  const SC = .6, X = 300, Y = 120;
  const PEN = '#D8B47A';
  // Klemmbrett von HINTEN gesehen: Ben hält es schräg zu sich, die beschriebene Seite zeigt zu ihm.
  // Oben schaut die Metallklemme über die Kante, am Rand blitzt das Papier hervor.
  const board = `<path d="M-92 236 L 76 230 L 88 372 L -100 380 Z" fill="${FURN_DARK}" ${K5}/>` +
    `<path d="M-88 236 L 72 230" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` +
    `<rect x="-30" y="218" width="54" height="18" rx="5" fill="#B9B4AC" ${K5}/>`;
  const armL = sleeveTube('M-118 176 C -160 260 -150 340 -100 372', 40, SB) + hand(-92, 374, 40, 1);
  // Stift-Hand: Stift liegt in der Hand, Spitze zeigt in Richtung pen-Winkel
  const penHand = (hx, hy, ang, c) => {
    const r = ang * Math.PI / 180, tx = hx + Math.cos(r) * 70, ty = hy + Math.sin(r) * 70, bx = hx - Math.cos(r) * 20, by = hy - Math.sin(r) * 20;
    return sleeveTube(`M118 176 C ${c} ${hx + 8} ${hy + 10}`, 40, SB) +
      `<path d="M${bx} ${by} L ${tx} ${ty}" stroke="${PEN}" stroke-width="11" stroke-linecap="round"/><path d="M${tx} ${ty} l${Math.cos(r) * 12} ${Math.sin(r) * 12}" stroke="#1b1b1b" stroke-width="6" stroke-linecap="round"/>` +
      hand(hx, hy, -120, 1);
  };
  // Schreiben: Hand über der Oberkante, Stift zeigt nach unten hinter das Brett (auf Bens Seite)
  const W1 = penHand(24, 214, 100, '176 236 70 230');
  const W2 = penHand(46, 210, 96, '178 232 92 226');
  const W3 = penHand(34, 218, 104, '176 238 80 234');
  const CHIN = penHand(40, 120, 250, '190 230 120 170');     // Stift am Kinn, überlegt
  const HEAD = penHand(118, 30, 225, '210 170 170 70');      // kratzt seitlich am Kopf, Hand bleibt neben dem Kopf sichtbar
  const HEAD2 = penHand(122, 14, 230, '212 160 176 56');
  // beim Schreiben liegt der Stift-Arm HINTER dem Brett (Spitze verschwindet), sonst davor
  const fig = (arm, f = {}, o = {}) => stand(X, Y, SC, SB, PB, face({ eyes: 'n', mouth: 'smile', ...f }), (o.behind ? arm + board : board + arm) + armL, { headDy: o.headDy || 0, tilt: o.tilt || 0 });
  const down = (svg) => lookDown(svg);
  return {
    w: 600, h: 560,
    frames: {
      '': down(fig(W1, {}, { headDy: 8, tilt: -4, behind: true })),
      write1: down(fig(W2, {}, { headDy: 8, tilt: -4, behind: true })),
      write2: down(fig(W3, {}, { headDy: 8, tilt: -4, behind: true })),
      blink: fig(W1, { eyes: 'closed' }, { headDy: 8, tilt: -4, behind: true }),
      think: fig(CHIN, { eyes: 'up', mouth: 'hm', brows: 'lift' }, { tilt: 4 }),
      scratch1: fig(HEAD, { eyes: 'up', mouth: 'flat', brows: 'lift' }, { tilt: 6 }),
      scratch2: fig(HEAD2, { eyes: 'up', mouth: 'flat', brows: 'lift' }, { tilt: 6 }),
      idea: fig(CHIN, { eyes: 'happy', mouth: 'grin' }, { tilt: 0 }),
    },
  };
}

// 3 running: schaut über den Timer-Kreis, Arme auf dem Rand
function running() {
  const SX = 300, SC = .62, sy = 75;
  // Körper liegt HINTER dem Timer-Ring, die Arme werden als eigene Ebene (running-arms.svg) DAVOR gelegt.
  // Ring in Figur-Koordinaten (bei 400 px Breite und top -148 in der App): Mitte (0, 556), außen r≈319, innen r≈218.
  const fig = (f, extra = {}) => seated({ x: SX, y: sy, s: SC, shirt: SB, pants: PB, noLegs: true, face: face(f), arms: '', lean: 0, headDy: 40, ...extra });
  const W = 600, H = 420;
  const G = (s) => `<g transform="translate(${SX} ${sy}) scale(${SC})">${s}</g>`;
  const armLeft = sleeveTube('M-118 176 C -150 200 -172 236 -160 252 Q -110 246 -58 246', 46, SB) + hand(-46, 250, -80, 1);
  const armRight = sleeveTube('M118 176 C 150 200 172 236 160 252 Q 110 246 58 246', 46, SB) + hand(46, 250, 80, 1);
  // Kopf aufgestützt: rechter Ellbogen bleibt auf dem Ring, die Hand stützt Kinn/Wange
  const armProp = sleeveTube('M118 176 C 150 200 172 236 160 252 Q 126 196 70 146', 46, SB) + hand(60, 136, -150, 1);
  return {
    w: W, h: H,
    frames: {
      '': fig({}), blink: fig({ eyes: 'closed' }), down: lookDown(fig({}, { headDy: 50, lean: 0 })),
      lean: fig({ eyes: 'n', mouth: 'smile' }, { lean: -16, headDy: 46 }), 'lean-blink': fig({ eyes: 'closed', mouth: 'smile' }, { lean: -16, headDy: 46 }),
      arms: G(armLeft + armRight), 'arms-lean': G(armLeft + armProp),
    },
  };
}

// 4 paused: lehnt sich zurück, Tasse in der Hand, Dampf kräuselt sich
function paused() {
  const SX = 300, SC = .5, sy = 580 - 600 * SC;
  const chair = `<rect x="${SX - 140}" y="${sy + 40}" width="280" height="170" rx="18" fill="${FURN}" ${K}/><rect x="${SX - 160}" y="${sy + 180}" width="320" height="${580 - sy - 220}" rx="14" fill="${FURN_DARK}" ${K}/>`;
  // linker Arm entspannt auf dem Bauch, rechter Arm hält die Tasse: unten (Schoß), halb gehoben, am Mund
  const armL = sleeveTube('M-118 176 C -160 240 -130 290 -60 290', 40, SB) + hand(-54, 290, 60, 1);
  const armDown = (v) => mug(70, 228, 1.4, v) + sleeveTube('M118 176 C 170 240 140 280 90 262', 40, SB) + hand(84, 258, -70, 1);
  const armHalf = (v) => mug(76, 160, 1.4, v) + sleeveTube('M118 176 C 180 230 160 220 104 196', 40, SB) + hand(96, 190, -90, 1);
  const armSip = `<g transform="rotate(-24 40 70)">${mug(40, 70, 1.4, 0)}</g>` + sleeveTube('M118 176 C 190 200 170 130 96 112', 40, SB) + hand(88, 108, -120, 1);
  const fig = (arm, f = {}) => chair + seated({ x: SX, y: sy, s: SC, shirt: SB, pants: PB, face: face({ eyes: 'happy', ...f }), arms: armL + arm, lean: -6 });
  return { w: 600, h: 560, frames: { '': fig(armDown(1)), steam: fig(armDown(2)), lift: fig(armHalf(1), { eyes: 'n' }), sip: fig(armSip, { eyes: 'closed', mouth: 'flat' }) } };
}

// 5 completed: streckt zufrieden die Arme hoch
function completed() {
  const SC = .55, X = 300, Y = 100;
  const up = (sp) => sleeveTube(`M-118 176 C -170 120 ${-190 - sp} 40 ${-180 - sp} -40`, 40, SB) + hand(-180 - sp, -52, 170, 1) +
    sleeveTube(`M118 176 C 170 120 ${190 + sp} 40 ${180 + sp} -40`, 40, SB) + hand(180 + sp, -52, -170, 1);
  const rays = (o) => `<g stroke="#9fb3a5" stroke-width="7" stroke-linecap="round" opacity="${o}"><path d="M150 130 l-22 -18 M140 180 h-26 M450 130 l22 -18 M460 180 h26"/></g>`;
  const fig = (sp, o, f = {}) => stand(X, Y, SC, SB, PB, face({ eyes: 'happy', mouth: 'grin', ...f }), up(sp), {}) + rays(o);
  // Jubeln: Arme wippen nach außen, Strahlen blinken
  return { w: 600, h: 580, frames: { '': fig(0, 1), cheer: fig(-34, .35, { mouth: 'open' }) } };
}

// 6 routine: gießt eine Pflanze (Routinen = kleine, regelmäßige Pflege)
function routine() {
  const SC = .55, X = 230, Y = 112;
  const FLOOR = Y + 672 * SC;
  // Pflanze rechts: Topf + längliche Blätter (keine runde Krone)
  const plant = (lift = 0) => `<g transform="translate(470 ${FLOOR})">` +
    `<path d="M-46 -78 L 46 -78 L 36 0 L -36 0 Z" fill="${FURN_DARK}" ${K5}/><rect x="-52" y="-92" width="104" height="18" rx="6" fill="${FURN}" ${K5}/>` +
    [[-4, -92, -40, -190 - lift], [2, -92, 6, -214 - lift], [6, -92, 50, -180 - lift], [-2, -92, -62, -140], [4, -92, 66, -134]]
      .map(([x0, y0, x1, y1]) => `<path d="M${x0} ${y0} Q ${(x0 + x1) / 2 + (x1 > x0 ? -18 : 18)} ${(y0 + y1) / 2} ${x1} ${y1} Q ${(x0 + x1) / 2 + (x1 > x0 ? 22 : -22)} ${(y0 + y1) / 2 + 6} ${x0} ${y0} Z" fill="${SB}" ${K5}/>`).join('') +
    '</g>';
  // Gießkanne in Bens rechter Hand (Bildkoordinaten), Ausguss zeigt zur Pflanze
  const can = (tilt) => `<g transform="translate(340 ${Y + 150}) rotate(${tilt})">` +
    `<path d="M0 -10 L 92 -44" stroke="#1b1b1b" stroke-width="16" stroke-linecap="round"/><path d="M0 -10 L 92 -44" stroke="${LOGO_SAGE}" stroke-width="9" stroke-linecap="round"/>` +
    `<rect x="-40" y="-30" width="74" height="62" rx="12" fill="${LOGO_SAGE}" ${K5}/><path d="M-34 -30 Q -6 -64 26 -30" fill="none" stroke="#1b1b1b" stroke-width="7" stroke-linecap="round"/></g>`;
  const drops = (o) => `<g fill="#9fc3d6" stroke="#1b1b1b" stroke-width="3">${[[0, 0], [10, 26], [-6, 46]].map(([dx, dy]) => `<path d="M${448 + dx} ${Y + 112 + dy + o} q -7 10 0 14 q 7 -4 0 -14 Z"/>`).join('')}</g>`;
  const armR = sleeveTube('M118 176 C 170 230 190 260 196 270', 40, SB) + hand(200, 276, -100, 1);
  const armL = sleeveTube('M-118 176 C -150 260 -140 330 -120 360', 40, SB) + hand(-118, 370, 20, 1);
  const fig = (f, tilt, d) => plant() + stand(X, Y, SC, SB, PB, face({ eyes: 'n', mouth: 'smile', ...f }), armL + armR, { tilt: 4 }) + can(tilt) + (d === null ? '' : drops(d));
  return {
    w: 600, h: 520,
    frames: { '': fig({}, 14, 0), drops: fig({}, 16, 14), blink: fig({ eyes: 'closed' }, 14, 0), rest: fig({ eyes: 'happy' }, -6, null) },
  };
}

// 7 bust: Brustbild für die Sprechblase (Heute-Seite) — sprechen, blinzeln
function bust() {
  const SX = 150, SC = .62, sy = 62;
  const arms = sleeveTube('M-118 176 C -140 230 -146 300 -140 380', 42, SB) + sleeveTube('M118 176 C 140 230 146 300 140 380', 42, SB);
  const fig = (f) => seated({ x: SX, y: sy, s: SC, shirt: SB, pants: PB, noLegs: true, face: face(f), arms, lean: 0, headDy: 40 });
  return {
    w: 300, h: 224,
    frames: {
      '': fig({}), blink: fig({ eyes: 'closed' }),
      talk: fig({ mouth: 'open' }), talk2: fig({ mouth: 'oh' }), happy: fig({ eyes: 'happy', mouth: 'grin' }),
    },
  };
}

for (const [name, fn] of Object.entries({ idle, planning: planningStand, running, paused, completed, routine, bust })) {
  const { w, h, frames } = fn();
  for (const [v, body] of Object.entries(frames)) {
    const file = v ? `${name}-${v}.svg` : `${name}.svg`;
    writeFileSync(new URL(file, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
    console.log(file);
  }
}
