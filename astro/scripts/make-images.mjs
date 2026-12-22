// Makes the favicon, app icons and Open Graph image in public/.
//
// Run after changing the icon mark, the chart art or the share text:
//   npm run images
// The output files are committed; the build copies public/ as is.

import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const out = (name) => new URL(`public/${name}`, root);
const fonts = new URL('node_modules/@fontsource/', root).pathname;

const BLUE = '#1d6fae';   // the button blue: white on it is 5.3:1
const INK = '#14212e';
const WASH = '#f4f8fb';

/**
 * The icon: a simplified logo mark (propeller and arcs) in white on blue.
 * The logo's "IFR PILOT" banner is left out: it cannot be read at 16px.
 *
 * rounded: rounded corners (browser tab, home screen); square for maskable.
 * scale: size of the mark; maskable icons keep it in the middle 80%.
 */
function iconSvg({ rounded = true, scale = 1 } = {}) {
  const t = `translate(32 32) scale(${scale}) translate(-32 -32)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="${BLUE}"/>
  <g transform="${t}" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3.5">
    <path d="M51.94 22.70 A22 22 0 0 1 22.70 51.94"/>
    <path d="M12.06 41.30 A22 22 0 0 1 41.30 12.06"/>
    <path d="M44.69 26.08 A14 14 0 0 1 26.08 44.69"/>
    <path d="M19.31 37.92 A14 14 0 0 1 37.92 19.31"/>
  </g>
  <g transform="${t}">
    <rect x="7" y="27.5" width="50" height="9" rx="3" fill="#fff" transform="rotate(-45 32 32)"/>
    <circle cx="32" cy="32" r="6" fill="${BLUE}" stroke="#fff" stroke-width="3"/>
  </g>
</svg>
`;
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * (size / 64) }).resize(size, size).png().toBuffer();

/**
 * A .ico file holding PNG images, the format browsers have read since IE Vista.
 */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(0, 0);             // reserved
  header.writeUInt16LE(1, 2);             // type: icon
  header.writeUInt16LE(images.length, 4); // count
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size, entry);       // width
    header.writeUInt8(size, entry + 1);   // height
    header.writeUInt16LE(1, entry + 4);   // color planes
    header.writeUInt16LE(32, entry + 6);  // bits per pixel
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

/**
 * Unpacks a WOFF 1 font into a TTF file, which sharp's text renderer reads.
 * WOFF 1 is a TTF with each table compressed by zlib.
 */
async function woffToTtf(file) {
  const woff = await readFile(`${fonts}${file}`);
  const count = woff.readUInt16BE(12);
  const tables = [];
  for (let i = 0; i < count; i++) {
    const at = 44 + 20 * i;
    const [offset, compLength, origLength] = [woff.readUInt32BE(at + 4), woff.readUInt32BE(at + 8), woff.readUInt32BE(at + 12)];
    const raw = woff.subarray(offset, offset + compLength);
    tables.push({
      tag: woff.subarray(at, at + 4),
      checksum: woff.readUInt32BE(at + 16),
      data: compLength < origLength ? inflateSync(raw) : raw,
    });
  }
  const header = Buffer.alloc(12 + 16 * count);
  header.writeUInt32BE(woff.readUInt32BE(4), 0); // sfnt version
  header.writeUInt16BE(count, 4);
  const log2 = Math.floor(Math.log2(count));
  header.writeUInt16BE(16 * 2 ** log2, 6);       // searchRange
  header.writeUInt16BE(log2, 8);                 // entrySelector
  header.writeUInt16BE(16 * count - 16 * 2 ** log2, 10); // rangeShift
  let offset = header.length;
  const bodies = [];
  tables.forEach(({ tag, checksum, data }, i) => {
    const at = 12 + 16 * i;
    tag.copy(header, at);
    header.writeUInt32BE(checksum, at + 4);
    header.writeUInt32BE(offset, at + 8);
    header.writeUInt32BE(data.length, at + 12);
    const padded = Buffer.alloc((data.length + 3) & ~3);
    data.copy(padded);
    bodies.push(padded);
    offset += padded.length;
  });
  const path = join(tmpdir(), basename(file).replace(/\.woff$/, '.ttf'));
  await writeFile(path, Buffer.concat([header, ...bodies]));
  return path;
}

/**
 * One line of text as an image, in a self-hosted font.
 */
async function text(content, { font, file, size, color, width }) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${content}</span>`,
      font: `${font} ${size}`,
      fontfile: await woffToTtf(file),
      width,
      dpi: 72,
      rgba: true,
    },
  }).png().toBuffer();
}

// ---- Icons ----

const icon = iconSvg();
await writeFile(out('favicon.svg'), icon);
await writeFile(out('favicon.ico'), ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(icon, size) })))));
await writeFile(out('apple-touch-icon.png'), await png(iconSvg({ rounded: false, scale: 0.85 }), 180));
await writeFile(out('icon-192.png'), await png(icon, 192));
await writeFile(out('icon-512.png'), await png(icon, 512));
await writeFile(out('icon-maskable-512.png'), await png(iconSvg({ rounded: false, scale: 0.7 }), 512));

// ---- Open Graph image (1200 x 630) ----

// The hero's chart drawing, taken from the component so the two stay alike.
const chartSource = await readFile(new URL('src/components/ChartArt.astro', root), 'utf8');
const chart = chartSource.slice(chartSource.indexOf('<svg'), chartSource.lastIndexOf('</svg>') + 6)
  .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="620" height="443" ')
  .replace(/<!--.*?-->/g, '');

const logo = await sharp(new URL('src/assets/logo-black.png', root).pathname).resize({ height: 150 }).png().toBuffer();

const layers = [
  { input: await sharp(Buffer.from(chart)).png().toBuffer(), left: 640, top: 94 },
  { input: logo, left: 72, top: 64 },
  { input: await text('Instrument', { font: 'Barlow Condensed, Bold', file: 'barlow-condensed/files/barlow-condensed-latin-700-normal.woff', size: 96, color: INK }), left: 72, top: 250 },
  { input: await text('checkride review', { font: 'Barlow Condensed, Bold', file: 'barlow-condensed/files/barlow-condensed-latin-700-normal.woff', size: 96, color: INK }), left: 72, top: 345 },
  { input: await text('Checkride questions with cited answers', { font: 'IBM Plex Mono Medium,', file: 'ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff', size: 23, color: '#1d5f91' }), left: 74, top: 486 },
  { input: await text('ifrpilot.net', { font: 'IBM Plex Mono Medium,', file: 'ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff', size: 23, color: '#4a5d70' }), left: 74, top: 536 },
];

await sharp({ create: { width: 1200, height: 630, channels: 4, background: WASH } })
  .composite(layers)
  .flatten({ background: WASH })
  .png({ compressionLevel: 9, palette: true })
  .toFile(out('og.png').pathname);

console.log('Wrote favicon.svg, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png and og.png to public/');
