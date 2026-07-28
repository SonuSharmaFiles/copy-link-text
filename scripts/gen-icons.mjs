// Generates the extension icons — a rounded indigo tile with a woven
// chain-link glyph knocked out toward white. Pure Node, tiny built-in PNG
// encoder, no image libraries.
// Run: node scripts/gen-icons.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const OUT = resolve(process.cwd(), 'public/icons');
mkdirSync(OUT, { recursive: true });

/* ---------- PNG encoding ---------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- Drawing ---------- */
const BRAND = [0x4f, 0x46, 0xe5]; // indigo-600 — single flat brand color
const lerp = (a, b, t) => a + (b - a) * t;

/** Coverage of the rounded-square tile at pixel (x, y). */
function tileAlpha(x, y, size) {
  const r = size * 0.225;
  const max = size - 1;
  let dx = 0;
  let dy = 0;
  if (x < r) dx = r - x;
  else if (x > max - r) dx = x - (max - r);
  if (y < r) dy = r - y;
  else if (y > max - r) dy = y - (max - r);
  if (dx === 0 && dy === 0) return 1;
  const dist = Math.sqrt(dx * dx + dy * dy);
  return Math.max(0, Math.min(1, r - dist + 0.5));
}

/** Point-in-rounded-rectangle test in normalized 0..1 coordinates. */
function rrect(px, py, x0, y0, x1, y1, r) {
  if (px < x0 || px > x1 || py < y0 || py > y1) return false;
  const cx = Math.max(x0 + r, Math.min(x1 - r, px));
  const cy = Math.max(y0 + r, Math.min(y1 - r, py));
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

/**
 * Stroke band of a rounded rectangle — a line of width `w` straddling the
 * rectangle's edge (outer edge + w/2, inner edge − w/2).
 */
function strokeBand(px, py, x0, y0, x1, y1, r, w) {
  const h = w / 2;
  if (!rrect(px, py, x0 - h, y0 - h, x1 + h, y1 + h, r + h)) return false;
  return !rrect(px, py, x0 + h, y0 + h, x1 - h, y1 - h, Math.max(0.0005, r - h));
}

// Two interlocking link loops (horizontal), later rotated onto the diagonal.
const LINK_A = [0.14, 0.35, 0.585, 0.65]; // left loop  [x0,y0,x1,y1]
const LINK_B = [0.415, 0.35, 0.86, 0.65]; // right loop
const LINK_R = 0.15; // corner radius (stadium ends)
const LINK_W = 0.1; // stroke width
const LINK_CASE = LINK_W + 0.062; // casing width — carves the over/under gaps

const ROT = Math.PI / 4;
const COS = Math.cos(ROT);
const SIN = Math.sin(ROT);

/**
 * A genuinely woven chain-link mark. Painter order (bottom→top):
 * A-bottom → B → A-top, with a background-coloured casing around each "over"
 * strand so the "under" strand is broken at the crossings — a real interlock,
 * not two merged outlines.
 */
function glyphMask(px, py) {
  const dx = px - 0.5;
  const dy = py - 0.5;
  const rx = 0.5 + dx * COS - dy * SIN;
  const ry = 0.5 + dx * SIN + dy * COS;

  const band = (rect, w) => strokeBand(rx, ry, rect[0], rect[1], rect[2], rect[3], LINK_R, w);
  const topHalf = ry <= 0.5;

  if (band(LINK_A, LINK_W) && topHalf) return true; // A over B (top crossing)
  if (band(LINK_A, LINK_CASE) && topHalf) return false; // its casing carves B
  if (band(LINK_B, LINK_W)) return true; // B over A-bottom
  if (band(LINK_B, LINK_CASE)) return false; // its casing carves A-bottom
  if (band(LINK_A, LINK_W)) return true; // A-bottom (under)
  return false;
}

function drawIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 4; // supersampling grid per axis
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const tile = tileAlpha(x, y, size);
      let glyph = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = (x + (sx + 0.5) / SS) / size;
          const py = (y + (sy + 0.5) / SS) / size;
          if (glyphMask(px, py)) glyph++;
        }
      }
      glyph /= SS * SS;
      // Flat brand fill; the glyph lerps toward white for a clean line mark.
      rgba[i] = Math.round(lerp(BRAND[0], 255, glyph));
      rgba[i + 1] = Math.round(lerp(BRAND[1], 255, glyph));
      rgba[i + 2] = Math.round(lerp(BRAND[2], 255, glyph));
      rgba[i + 3] = Math.round(tile * 255);
    }
  }
  return encodePNG(size, size, rgba);
}

for (const size of [16, 32, 48, 128, 256]) {
  const png = drawIcon(size);
  writeFileSync(resolve(OUT, `icon-${size}.png`), png);
  console.log(`✓ icon-${size}.png (${png.length} bytes)`);
}
console.log(`Icons written to ${OUT}`);
