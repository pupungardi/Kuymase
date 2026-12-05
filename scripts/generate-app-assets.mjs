/**
 * Generates the raster app icons and splash screens used by Capacitor and
 * electron-builder. Pure Node (no native deps): renders pixels and encodes
 * them as PNG with zlib.
 *
 * Usage: node scripts/generate-app-assets.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ------------------------------------------------------------------ PNG --- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/* --------------------------------------------------------------- canvas --- */

function createCanvas(size) {
  const data = Buffer.alloc(size * size * 4);
  return { size, data };
}

function blend(canvas, x, y, r, g, b, a) {
  if (a <= 0 || x < 0 || y < 0 || x >= canvas.size || y >= canvas.size) return;
  const i = (y * canvas.size + x) * 4;
  const dstA = canvas.data[i + 3] / 255;
  const srcA = a;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  canvas.data[i] = Math.round((r * srcA + canvas.data[i] * dstA * (1 - srcA)) / outA);
  canvas.data[i + 1] = Math.round((g * srcA + canvas.data[i + 1] * dstA * (1 - srcA)) / outA);
  canvas.data[i + 2] = Math.round((b * srcA + canvas.data[i + 2] * dstA * (1 - srcA)) / outA);
  canvas.data[i + 3] = Math.round(outA * 255);
}

function paint(canvas, painter) {
  for (let y = 0; y < canvas.size; y += 1) {
    for (let x = 0; x < canvas.size; x += 1) {
      const color = painter(x + 0.5, y + 0.5);
      if (color && color.a > 0) {
        blend(canvas, x, y, color.r, color.g, color.b, color.a);
      }
    }
  }
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

function mix(a, b, t) {
  return {
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  };
}

const NAVY = { r: 11, g: 18, b: 32 };
const BLUE = { r: 37, g: 99, b: 235 };
const SKY = { r: 56, g: 189, b: 248 };
const WHITE = { r: 255, g: 255, b: 255 };

function backgroundPainter({ withGlow = true } = {}) {
  return (x, y) => {
    const size = 1024;
    const t = clamp01(y / size);
    let color = mix({ r: 23, g: 37, b: 84 }, NAVY, t);
    if (withGlow) {
      const dx = (x - size * 0.5) / size;
      const dy = (y - size * 0.42) / size;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const glow = Math.pow(clamp01(1 - dist / 0.62), 2) * 0.65;
      color = mix(color, BLUE, glow);
    }
    return { ...color, a: 1 };
  };
}

function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : clamp01(((px - x1) * dx + (py - y1) * dy) / lengthSq);
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  return Math.hypot(px - cx, py - cy);
}

function logoPainter(size) {
  const s = size;
  const stroke = s * 0.085;
  const stemX = s * 0.365;
  const stemTop = s * 0.28;
  const stemBottom = s * 0.72;
  const jointY = s * 0.5;
  const armTop = { x: s * 0.635, y: s * 0.29 };
  const armBottom = { x: s * 0.665, y: s * 0.71 };

  return (x, y) => {
    const coverage = clamp01(
      Math.max(
        stroke / 2 + 0.6 - distanceToSegment(x, y, stemX, stemTop, stemX, stemBottom),
        stroke / 2 + 0.6 - distanceToSegment(x, y, stemX, jointY, armTop.x, armTop.y),
        stroke / 2 + 0.6 - distanceToSegment(x, y, stemX, jointY, armBottom.x, armBottom.y)
      ) / 1.2
    );

    if (coverage <= 0) return null;
    return { ...WHITE, a: coverage };
  };
}

function renderIcon(size, { background = true, logoScale = 1, transparent = false } = {}) {
  const canvas = createCanvas(size);
  const scale = size / 1024;

  if (background) {
    paint(canvas, (x, y) => {
      const color = backgroundPainter()(x / scale, y / scale);
      return color;
    });
  }

  if (logoScale > 0) {
    const logoSize = 1024 * logoScale;
    const offset = (size - logoSize) / 2;
    paint(canvas, (x, y) => {
      const px = (x - offset) / logoScale;
      const py = (y - offset) / logoScale;
      if (px < 0 || py < 0 || px > 1024 || py > 1024) return null;
      return logoPainter(1024)(px, py);
    });
  }

  if (transparent) {
    // Nothing to do: background is left untouched (alpha 0).
  }

  return canvas;
}

function renderSplash(size, logoFraction = 0.26) {
  return renderIcon(size, { background: true, logoScale: logoFraction });
}

/* ------------------------------------------------------------------ out --- */

function write(relativePath, buffer) {
  const target = path.join(ROOT, relativePath);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, buffer);
  console.log(`wrote ${relativePath} (${(buffer.length / 1024).toFixed(1)} kB)`);
}

const iconFull = renderIcon(1024, { background: true, logoScale: 0.92 });
const iconOnly = renderIcon(1024, { background: false, logoScale: 0.62, transparent: true });
const iconBackground = renderIcon(1024, { background: true, logoScale: 0 });
const splash = renderSplash(2732, 0.24);
const splashDark = renderSplash(2732, 0.24);

write('assets/icon-only.png', encodePng(1024, 1024, iconFull.data));
write('assets/icon-foreground.png', encodePng(1024, 1024, iconOnly.data));
write('assets/icon-background.png', encodePng(1024, 1024, iconBackground.data));
write('assets/splash.png', encodePng(2732, 2732, splash.data));
write('assets/splash-dark.png', encodePng(2732, 2732, splashDark.data));

const desktopIcon = renderIcon(1024, { background: true, logoScale: 0.92 });
write('resources/icon.png', encodePng(1024, 1024, desktopIcon.data));
