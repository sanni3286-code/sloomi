// Erzeugt Logo und App-Icons im Kopf-trifft-Welt-Look (Hauptlogo „Neu 1“, 02.12.2026).
// Aufruf: node scripts/generate-ktw-assets.cjs
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const pub = path.join(__dirname, '..', 'public');
const logoSvg = fs.readFileSync(path.join(__dirname, '..', 'design', 'ktw-logo.svg'));

const BEIGE = '#E6DCD0';
const SAGE = '#D2E0D5';
const OVERLAP = '#DCE0D2';
const CREAM = '#FAF9F7';

// Zwei sich überschneidende Kreise, zentriert in einem quadratischen Feld.
// scale = Anteil der Fläche, den das Motiv einnimmt (Maskable braucht Sicherheitsrand).
function circlesSvg(size, scale, background) {
  const r = 38;
  const w = 54 + 2 * r; // Breite des Motivs (Abstand der Mittelpunkte 54)
  const f = (size * scale) / w;
  const cy = size / 2;
  const cx1 = size / 2 - 27 * f;
  const cx2 = size / 2 + 27 * f;
  const R = r * f;
  const bg = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${bg}` +
      `<defs><clipPath id="a"><circle cx="${cx1}" cy="${cy}" r="${R}"/></clipPath></defs>` +
      `<circle cx="${cx1}" cy="${cy}" r="${R}" fill="${BEIGE}"/>` +
      `<circle cx="${cx2}" cy="${cy}" r="${R}" fill="${SAGE}"/>` +
      `<circle cx="${cx2}" cy="${cy}" r="${R}" fill="${OVERLAP}" clip-path="url(#a)"/></svg>`,
  );
}

async function png(svg, file) {
  await sharp(svg).png({ compressionLevel: 9 }).toFile(path.join(pub, file));
  console.log(`${file} erzeugt`);
}

async function run() {
  await sharp(logoSvg, { density: 300 }).resize({ width: 900 }).png({ compressionLevel: 9 }).toFile(path.join(pub, 'logo.png'));
  console.log('logo.png erzeugt');
  await png(circlesSvg(192, 0.84, CREAM), 'pwa-192.png');
  await png(circlesSvg(512, 0.84, CREAM), 'pwa-512.png');
  await png(circlesSvg(512, 0.62, CREAM), 'pwa-maskable-512.png');
  await png(circlesSvg(180, 0.8, CREAM), 'apple-touch-icon.png');
  await png(circlesSvg(64, 0.96, null), 'favicon.png');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
