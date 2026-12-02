// App-Symbol „Kopf trifft Welt“: zwei Logo-Kreise, in der Überschneidung ein Haken (= auch Uhrzeiger),
// darunter die Wortmarke. Erzeugt alle PWA-Größen. Aufruf: node scripts/generate-app-icon.cjs
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const pub = path.join(__dirname, '..', 'public');
const raw = fs.readFileSync(path.join(__dirname, '..', 'design', 'ktw-logo.svg'), 'utf8');
// Nur die Schrift aus dem Logo (Kreise entfernen)
const wordmark = raw
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')
  .replace(/<g transform="translate\(200 120\) scale\(0.75\) translate\(-200 -120\)">[\s\S]*?<\/g>/, '');

const BG = '#FAF9F7';
const R = 112; // Kreisradius
const D = 134; // Abstand der Mittelpunkte → Überschneidung ca. 90 px breit, Haken berührt die Ränder nicht
const C = 56; // Größe des Hakens

function mark(cy) {
  const c1 = 256 - D / 2, c2 = 256 + D / 2;
  return `<defs><clipPath id="k"><circle cx="${c1}" cy="${cy}" r="${R}"/></clipPath></defs>` +
    `<circle cx="${c1}" cy="${cy}" r="${R}" fill="#E6DCD0"/><circle cx="${c2}" cy="${cy}" r="${R}" fill="#D2E0D5"/>` +
    `<circle cx="${c2}" cy="${cy}" r="${R}" fill="#B9CDBD" clip-path="url(#k)"/>` +
    `<path d="M${256 - C * 0.48} ${cy + C * 0.04} l${C * 0.36} ${C * 0.38} l${C * 0.62} ${-C * 0.8}" fill="none" stroke="#303832" stroke-width="${Math.round(C * 0.25)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** Vollständiges Symbol mit Wortmarke; scale < 1 lässt Rand (für Android „maskable“) */
function iconSvg(scale = 1) {
  const cy = 200;
  const inner = mark(cy) + `<svg x="56" y="${cy + R + 26}" width="400" height="86" viewBox="-25 72 470 96">${wordmark}</svg>`;
  const t = (512 - 512 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${BG}"/><g transform="translate(${t} ${t + 10 * scale}) scale(${scale})">${inner}</g></svg>`;
}
/** Nur Kreise + Haken, für ganz kleine Größen (Browser-Tab) */
function markOnlySvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><g transform="translate(0 56)">${mark(200)}</g></svg>`;
}

async function png(svg, size, file) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(pub, file));
  console.log(`${file} erzeugt`);
}

(async () => {
  fs.writeFileSync(path.join(__dirname, '..', 'design', 'app-icon.svg'), iconSvg());
  await png(iconSvg(), 512, 'pwa-512.png');
  await png(iconSvg(), 192, 'pwa-192.png');
  await png(iconSvg(), 180, 'apple-touch-icon.png');
  await png(iconSvg(0.8), 512, 'pwa-maskable-512.png');
  await png(markOnlySvg(), 64, 'favicon.png');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
