/* Draws the Android launcher icons and the splash picture from the app logo.
   Source picture: logo-icon-512.png at the repo root.
   Run with: npm run icons   (after `npx cap add android`) */

'use strict';

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'logo-icon-512.png');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const BG = { r: 245, g: 247, b: 251, alpha: 1 }; /* #f5f7fb */

/* legacy icon sizes, by screen density */
const DENSITY = [
  ['mdpi', 48],
  ['hdpi', 72],
  ['xhdpi', 96],
  ['xxhdpi', 144],
  ['xxxhdpi', 192]
];

function logoSquare(size, pad) {
  const inner = Math.round(size * (1 - pad * 2));
  return sharp(SRC)
    .resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
    .then(function (buf) {
      return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: buf, gravity: 'center' }])
        .png()
        .toBuffer();
    });
}

function roundMask(size) {
  const r = size / 2;
  return Buffer.from(
    '<svg width="' + size + '" height="' + size + '"><circle cx="' + r + '" cy="' + r + '" r="' + r + '" fill="#fff"/></svg>'
  );
}

async function writeSquare(file, size, pad) {
  const art = await logoSquare(size, pad);
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toFile(file);
}

async function writeRound(file, size) {
  const art = await logoSquare(size, 0.12);
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: art, gravity: 'center' }])
    .png()
    .toBuffer()
    .then(function (buf) {
      return sharp(buf)
        .composite([{ input: roundMask(size), blend: 'dest-in' }])
        .png()
        .toFile(file);
    });
}

async function main() {
  if (!fs.existsSync(SRC)) throw new Error('Missing logo-icon-512.png');
  if (!fs.existsSync(RES)) throw new Error('Missing android/app/src/main/res — run `npx cap add android` first');

  const made = [];

  for (const [density, size] of DENSITY) {
    const dir = path.join(RES, 'mipmap-' + density);
    fs.mkdirSync(dir, { recursive: true });

    await writeSquare(path.join(dir, 'ic_launcher.png'), size, 0.08);
    made.push('mipmap-' + density + '/ic_launcher.png');

    await writeRound(path.join(dir, 'ic_launcher_round.png'), size);
    made.push('mipmap-' + density + '/ic_launcher_round.png');

    /* adaptive icon foreground: 108dp box, the logo fills the safe middle */
    const fg = Math.round((size / 48) * 108);
    const art = await logoSquare(fg, 0.28);
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), art);
    made.push('mipmap-' + density + '/ic_launcher_foreground.png');
  }

  /* splash pictures already in the template, redrawn at their own size */
  const drawables = fs.readdirSync(RES).filter(function (d) { return d.indexOf('drawable') === 0; });
  for (const d of drawables) {
    const file = path.join(RES, d, 'splash.png');
    if (!fs.existsSync(file)) continue;
    const meta = await sharp(file).metadata();
    const w = meta.width || 480;
    const h = meta.height || 800;
    const mark = Math.round(Math.min(w, h) * 0.28);
    const art = await logoSquare(mark, 0);
    await sharp({ create: { width: w, height: h, channels: 4, background: BG } })
      .composite([{ input: art, gravity: 'center' }])
      .png()
      .toFile(file);
    made.push(d + '/splash.png');
  }

  /* the adaptive icon background colour */
  const values = path.join(RES, 'values');
  fs.mkdirSync(values, { recursive: true });
  fs.writeFileSync(
    path.join(values, 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F5F7FB</color>\n</resources>\n'
  );
  made.push('values/ic_launcher_background.xml');

  console.log('Icons written:\n  ' + made.join('\n  '));
}

main().catch(function (err) {
  console.error(String(err && err.message ? err.message : err));
  process.exit(1);
});
