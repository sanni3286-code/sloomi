// Entwürfe für das App-Symbol (Vorschau, noch nicht eingebaut). Aufruf: node scripts/draw-icon-drafts.mjs <ausgabeordner>
import { writeFileSync } from 'fs';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const sharp = require('sharp');
const { makeLib } = await import(pathToFileURL('C:/Users/Sandr/pd-remotion/src/lib.js').href);
const L = makeLib();
const { hand, sleeveTube, K5, seated, stand } = L;
const HB = '#5E544C', SB = '#94B8A0', PB = '#46504A';
L.setHF(HB);
const OUT = process.argv[2];
const face = (o = {}) => ({ hair: 'curly', brows: 'none', mouth: 'smile', eyes: 'n', ...o });
const svg = (bg, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${bg}"/>${body}</svg>`;

const SET = process.argv[3] || '1';
const drafts2 = {
  '6_winkt': svg('#E6DCD0', `<g transform="translate(-6 120)">${seated({ x: 262, y: 70, s: 0.85, shirt: SB, pants: PB, noLegs: true, face: face({ eyes: 'happy', mouth: 'grin' }), arms: sleeveTube('M118 176 C 190 150 210 60 196 -20', 40, SB) + hand(196, -34, 180, 1), headDy: 6 })}</g>`),
  '7_Kopf-trifft-Welt': svg('#E6DCD0', `<rect x="256" width="256" height="512" fill="#D2E0D5"/><g transform="translate(256 262) scale(1.55)">${L.head(face({ eyes: 'n', mouth: 'smile' }))}</g>`),
  '8_mit-Kaffee': svg('#D2E0D5', `<g transform="translate(-6 120)">${seated({ x: 262, y: 70, s: 0.85, shirt: SB, pants: PB, noLegs: true, face: face({ eyes: 'closed', mouth: 'smile' }), arms: '<g transform="translate(60 250) scale(1.6)"><path d="M26 -10 q30 0 30 24 q0 24 -30 24" fill="none" stroke="#1b1b1b" stroke-width="7"/><rect x="-30" y="-24" width="60" height="66" rx="10" fill="#F4EFE5" stroke="#1b1b1b" stroke-width="5"/><path d="M-10 -36 q-8 -12 0 -24 M8 -36 q-8 -12 0 -24" fill="none" stroke="#9a958d" stroke-width="5" stroke-linecap="round"/></g>' + sleeveTube('M118 176 C 170 240 150 290 96 280', 40, SB) + hand(90, 276, -70, 1), headDy: 6 })}</g>`),
  '9_hinter-den-Kreisen': svg('#FAF9F7', `<g transform="translate(256 150) scale(1.2)">${L.head(face({ eyes: 'n', mouth: 'grin' }))}</g><defs><clipPath id="k"><circle cx="186" cy="400" r="140"/></clipPath></defs><circle cx="186" cy="400" r="140" fill="#E6DCD0"/><circle cx="326" cy="400" r="140" fill="#D2E0D5"/><circle cx="326" cy="400" r="140" fill="#DCE0D2" clip-path="url(#k)"/>` + `<g transform="translate(170 276) scale(1.4)">${hand(0, 0, 0, 1)}</g><g transform="translate(342 276) scale(1.4)">${hand(0, 0, 0, 1)}</g>`),
  '10_Sanduhr': svg('#D2E0D5', '<g transform="translate(256 256)"><path d="M-110 -170 H110 M-110 170 H110" stroke="#303832" stroke-width="22" stroke-linecap="round"/><path d="M-86 -170 C -86 -60 -14 -30 -14 0 C -14 30 -86 60 -86 170 H86 C 86 60 14 30 14 0 C 14 -30 86 -60 86 -170 Z" fill="#FAF9F7" stroke="#303832" stroke-width="14" stroke-linejoin="round"/><path d="M-60 -120 H60 C 50 -70 14 -40 0 -24 C -14 -40 -50 -70 -60 -120 Z" fill="#E6DCD0"/><path d="M0 20 C 10 60 70 110 72 156 H-72 C -70 110 -10 60 0 20 Z" fill="#8CBD9D"/></g>'),
};
const drafts3 = {
  '11_lehnt-auf-Kreis': svg('#D2E0D5', `<g transform="translate(256 196) scale(1.15)">${L.head(face({ eyes: 'happy', mouth: 'smile' }))}</g><circle cx="256" cy="520" r="230" fill="#E6DCD0" stroke="#303832" stroke-width="9"/><g transform="translate(200 300) scale(1.5)">${hand(0, 0, 0, 1)}</g><g transform="translate(312 300) scale(1.5)">${hand(0, 0, 0, 1)}</g>`),
  '12_minimal': svg('#8CBD9D', '<g fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"><circle cx="256" cy="282" r="118"/><path d="M146 236 C 150 140 214 112 256 112 C 300 112 362 140 366 236 C 340 200 300 190 256 196 C 212 190 172 200 146 236 Z" fill="#fff"/><path d="M216 330 Q 256 362 296 330"/></g><circle cx="216" cy="282" r="13" fill="#fff"/><circle cx="296" cy="282" r="13" fill="#fff"/>'),
  '13_Kreise-mit-Haken': svg('#FAF9F7', '<defs><clipPath id="k"><circle cx="196" cy="256" r="150"/></clipPath></defs><circle cx="196" cy="256" r="150" fill="#E6DCD0"/><circle cx="316" cy="256" r="150" fill="#D2E0D5"/><circle cx="316" cy="256" r="150" fill="#B9CDBD" clip-path="url(#k)"/><path d="M218 258 l28 30 l52 -64" fill="none" stroke="#303832" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>'),
  '14_Gedankenblase': svg('#E6DCD0', `<g transform="translate(206 300) scale(1.25)">${L.head(face({ eyes: 'up', mouth: 'smile' }))}</g><circle cx="356" cy="164" r="10" fill="#fff" stroke="#303832" stroke-width="6"/><circle cx="380" cy="132" r="15" fill="#fff" stroke="#303832" stroke-width="6"/><ellipse cx="420" cy="80" rx="70" ry="54" fill="#fff" stroke="#303832" stroke-width="8"/><path d="M394 82 l18 20 l34 -42" fill="none" stroke="#5E8A6C" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`),
  '15_geht-auf': svg('#F4EFE5', `<circle cx="256" cy="300" r="190" fill="#E6DCD0"/><g transform="translate(256 330) scale(1.3)">${L.head(face({ eyes: 'happy', mouth: 'grin' }))}</g><path d="M0 410 C 120 370 392 370 512 410 V512 H0 Z" fill="#94B8A0" stroke="#303832" stroke-width="9"/>`),
};
const drafts1 = {
  // 1 Ben guckt über die untere Kante: Kopf groß, Hände halten sich am Rand fest
  '1_ueber-die-Kante': svg('#D2E0D5',
    `<g transform="translate(256 300) scale(1.45)">${L.head(face({ eyes: 'n', mouth: 'grin' }))}</g>` +
    `<rect x="0" y="452" width="512" height="60" fill="#94B8A0"/><path d="M0 452 H512" stroke="#1b1b1b" stroke-width="8"/>` +
    `<g transform="translate(150 452) scale(1.7)">${hand(0, 0, 0, 1)}</g><g transform="translate(362 452) scale(1.7)">${hand(0, 0, 0, 1)}</g>`),
  // 2 Ben mit Akku (Brustbild + Batterie)
  '2_mit-Akku': svg('#FAF9F7',
    `<g transform="translate(-28 128)">${seated({ x: 236, y: 60, s: 0.95, shirt: SB, pants: PB, noLegs: true, face: face({ eyes: 'happy', mouth: 'grin' }), arms: '', headDy: 6 })}</g>` +
    `<g transform="translate(330 118)"><rect x="0" y="0" width="128" height="66" rx="12" fill="#fff" stroke="#303832" stroke-width="9"/><rect x="128" y="20" width="14" height="26" rx="4" fill="#303832"/>` +
    [0, 1, 2, 3].map((i) => `<rect x="${12 + i * 28}" y="12" width="20" height="42" rx="4" fill="${i < 3 ? '#8CBD9D' : '#E6DCD0'}"/>`).join('') + `</g>`),
  // 3 Ben mit Klemmbrett und Häkchen (wir sehen die Vorderseite der Liste)
  '3_Liste-mit-Haken': svg('#E6DCD0',
    `<g transform="translate(-40 30)">${stand(296, 70, 0.56, SB, PB, face({ eyes: 'happy', mouth: 'grin' }), sleeveTube('M-118 176 C -160 240 -140 300 -96 320', 40, SB) + hand(-88, 322, 40, 1), {})}</g>` +
    `<g transform="translate(250 230) rotate(6)"><rect x="0" y="0" width="190" height="240" rx="16" fill="#fff" stroke="#303832" stroke-width="9"/><rect x="62" y="-14" width="66" height="28" rx="8" fill="#B9B4AC" stroke="#303832" stroke-width="6"/>` +
    [0, 1, 2].map((i) => `<path d="M30 ${64 + i * 58} l14 14 l26 -30" fill="none" stroke="${i < 2 ? '#5E8A6C' : '#D9CCBC'}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 ${66 + i * 58} h70" stroke="#D9CCBC" stroke-width="12" stroke-linecap="round"/>`).join('') + `</g>`),
  // 4 Logo-Zeichen: zwei Kreise, in der Überschneidung ein Uhrzeiger
  '4_Logo-mit-Uhr': svg('#FAF9F7',
    `<defs><clipPath id="k"><circle cx="196" cy="256" r="150"/></clipPath></defs><circle cx="196" cy="256" r="150" fill="#E6DCD0"/><circle cx="316" cy="256" r="150" fill="#D2E0D5"/><circle cx="316" cy="256" r="150" fill="#C9D8C6" clip-path="url(#k)"/>` +
    `<circle cx="256" cy="256" r="12" fill="#303832"/><path d="M256 256 V170" stroke="#303832" stroke-width="16" stroke-linecap="round"/><path d="M256 256 L310 286" stroke="#303832" stroke-width="16" stroke-linecap="round"/>`),
  // 5 Ben in der Sprechblase: Kopf in einer runden Blase, wie er in der App spricht
  '5_Sprechblase': svg('#8CBD9D',
    `<path d="M256 70 C 380 70 450 150 450 250 C 450 350 380 420 256 420 C 225 420 198 416 174 408 L 104 450 L 122 382 C 84 350 62 304 62 250 C 62 150 132 70 256 70 Z" fill="#fff" stroke="#303832" stroke-width="10" stroke-linejoin="round"/>` +
    `<g transform="translate(256 230) scale(1.35)">${L.head(face({ eyes: 'n', mouth: 'grin' }))}</g>`),
};
const drafts = SET === '3' ? drafts3 : SET === '2' ? drafts2 : drafts1;

const tiles = [];
let i = 0;
for (const [name, s] of Object.entries(drafts)) {
  writeFileSync(`${OUT}/${name}.svg`, s);
  const big = await sharp(Buffer.from(s)).resize(200).png().toBuffer();
  const small = await sharp(Buffer.from(s)).resize(56).png().toBuffer();
  tiles.push({ input: big, left: 16 + i * 216, top: 16 }, { input: small, left: 88 + i * 216, top: 232 });
  i++;
}
const labels = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${16 + i * 216}" height="330">${Object.keys(drafts).map((n, j) => `<text x="${116 + j * 216}" y="318" text-anchor="middle" font-family="Arial" font-size="15" fill="#303832">${n.replace(/_/g, ' · ').replace(/-/g, ' ')}</text>`).join('')}</svg>`);
await sharp({ create: { width: 16 + i * 216, height: 330, channels: 3, background: '#ffffff' } }).composite([...tiles, { input: labels, left: 0, top: 0 }]).png().toFile(`${OUT}/Vorschlaege${SET === '1' ? '' : '_' + SET}.png`);
console.log('ok');
