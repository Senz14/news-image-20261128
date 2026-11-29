// The world in one day — Saturday, 28 November 2026.
// A broadsheet drawn from scratch: one 1024x1024 PNG summing up the day's world news
// in six panels plus a footer strip. Node 22, standard library only. No network, no
// fonts on disk: letters come from a small built-in 5x7 bitmap alphabet, shapes from a
// tiny raster canvas, and the PNG is encoded here with the platform zlib.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It writes out/entry.png, prints its size and SHA-256, and refuses to finish quietly
// if the picture breaks the gate limits (1 MiB, 1024x1024) or two runs differ.

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;
const MAX_BYTES = 1048576;

// ---- palette ---------------------------------------------------------------
const INK = [26, 26, 26];
const PAPER = [248, 243, 230];
const PANEL = [255, 253, 245];
const NAVY = [27, 42, 74];
const GOLD = [198, 158, 62];
const SOFT = [240, 232, 214];
const GREY = [90, 88, 80];
const WHITE = [255, 255, 255];

// ---- 5x7 bitmap alphabet: each glyph is 7 rows of 5 bits, top row first -----
const GLYPHS: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1e, 0x01, 0x01, 0x0e, 0x01, 0x01, 0x1e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x0e, 0x10, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x01, 0x0e],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '|': [0x04, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
};

// ---- CRC-32 (table built once, polynomial 0xedb88320) -----------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---- PNG writer: RGB8, filter 0 on every scanline, zlib level 9 -------------
function pngChunk(kind: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(kind, 4, 'ascii');
  Buffer.from(data).copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(kind, 'ascii'), Buffer.from(data)])), 8 + data.length);
  return out;
}

function encodePng(rgb: Uint8Array, width: number, height: number): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    raw[y * (1 + width * 3)] = 0;
    Buffer.from(rgb.subarray(y * width * 3, (y + 1) * width * 3)).copy(raw, y * (1 + width * 3) + 1);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type 2 = RGB
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', new Uint8Array(0)),
  ]);
}

// ---- raster canvas -----------------------------------------------------------
type RGB = [number, number, number];

class Sheet {
  readonly buf = new Uint8Array(W * H * 3);
  dot(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const at = (y * W + x) * 3;
    this.buf[at] = c[0];
    this.buf[at + 1] = c[1];
    this.buf[at + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy += 1) {
      for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx += 1) this.dot(xx, yy, c);
    }
  }
  frame(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
    this.rect(x, y, w, t, c);
    this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c);
    this.rect(x + w - t, y, t, h, c);
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let dy = -r; dy <= r; dy += 1) {
      const dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
      for (let xx = cx - dx; xx <= cx + dx; xx += 1) this.dot(xx, cy + dy, c);
    }
  }
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB): void {
    const minX = Math.max(0, Math.min(x1, x2, x3));
    const maxX = Math.min(W - 1, Math.max(x1, x2, x3));
    const minY = Math.max(0, Math.min(y1, y2, y3));
    const maxY = Math.min(H - 1, Math.max(y1, y2, y3));
    const denom = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    if (denom === 0) return;
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / denom;
        const b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / denom;
        if (a >= 0 && b >= 0 && a + b <= 1) this.dot(x, y, c);
      }
    }
  }
  seg(x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const dx = Math.abs(x2 - x1);
    const dy = -Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;
    let err = dx + dy;
    let x = x1;
    let y = y1;
    for (;;) {
      this.dot(x, y, c);
      this.dot(x + 1, y, c);
      if (x === x2 && y === y2) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  // One glyph, scaled: each source pixel becomes a scale x scale block.
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const rows = GLYPHS[ch] ?? GLYPHS[' '];
    for (let r = 0; r < 7; r += 1) {
      const bits = rows![r]!;
      for (let b = 0; b < 5; b += 1) {
        if (bits & (1 << (4 - b))) this.rect(x + b * s, y + r * s, s, s, c);
      }
    }
  }
  text(str: string, x: number, y: number, s: number, c: RGB): void {
    const upper = str.toUpperCase();
    for (let i = 0; i < upper.length; i += 1) this.glyph(upper[i]!, x + i * 6 * s, y, s, c);
  }
  textWidth(str: string, s: number): number {
    return str.length * 6 * s - s;
  }
}

function wrapWords(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line === '') {
      line = word;
    } else if (line.length + 1 + word.length <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// ---- the day's stories ---------------------------------------------------------
interface Story {
  kicker: string;
  tint: RGB;
  art: string;
  head: string;
  body: string;
}

const STORIES: Story[] = [
  {
    kicker: 'AFGHANISTAN',
    tint: [179, 64, 42],
    art: 'blast',
    head: 'School blast kills seven in Kunar',
    body: 'A depot blast beside a middle school in Asadabad kills seven pupils and hurts up to 99 people.',
  },
  {
    kicker: 'UKRAINE',
    tint: [39, 65, 86],
    art: 'drones',
    head: 'Record drone night over Russia',
    body: 'Moscow says it downed 1,246 drones in one night. Kyiv offers a Black Sea ceasefire for grain ships.',
  },
  {
    kicker: 'GAZA',
    tint: [122, 31, 43],
    art: 'clinic',
    head: 'Two MSF staff killed in Gaza strike',
    body: 'An Israeli strike outside a Gaza City clinic kills two aid workers; 17 MSF staff have died in Gaza.',
  },
  {
    kicker: 'TAIWAN',
    tint: [31, 111, 92],
    art: 'ballot',
    head: 'Taiwan votes as jets circle',
    body: 'Island-wide local elections and a nuclear vote go ahead as China sends 33 warplanes and 8 warships.',
  },
  {
    kicker: 'AUSTRALIA',
    tint: [46, 94, 140],
    art: 'parliament',
    head: 'Victoria turns conservative',
    body: "A landslide win ends 12 years of Labor rule in Victoria, Australia's second-biggest state.",
  },
  {
    kicker: 'GERMANY',
    tint: [138, 109, 27],
    art: 'budget',
    head: 'Germany passes record budget',
    body: 'The Bundestag backs a 556bn euro budget for 2027, with 210bn euros in new borrowing.',
  },
];

const FOOTER =
  'ALSO: BLACK FRIDAY SALES RECORD $13.1BN | KENYA CULT LEADER GUILTY | NETANYAHU UNITY OFFER | ' +
  'PERU CRASH KILLS 8 | HOUTHI MISSILE STOPPED | SPAIN VOTES SUNDAY';

// ---- pictograms: one small scene per story, drawn from rectangles and discs ---
function drawArt(sheet: Sheet, art: string, x: number, y: number, w: number, h: number): void {
  sheet.rect(x, y, w, h, SOFT);
  if (art === 'blast') {
    sheet.rect(x, y + h - 26, w, 26, [120, 116, 108]);
    sheet.rect(x + 24, y + h - 58, 64, 32, [74, 72, 68]);
    sheet.rect(x + w - 108, y + h - 50, 72, 24, [74, 72, 68]);
    const cx = x + Math.floor(w / 2);
    const cy = y + 44;
    for (let k = 0; k < 12; k += 1) {
      const a = (k * Math.PI) / 6;
      const tipX = cx + Math.round(Math.cos(a) * 52);
      const tipY = cy + Math.round(Math.sin(a) * 52);
      const side = a + 0.22;
      sheet.tri(cx, cy, tipX, tipY, cx + Math.round(Math.cos(side) * 16), cy + Math.round(Math.sin(side) * 16), k % 2 ? [226, 122, 32] : [240, 178, 44]);
    }
    sheet.disc(cx, cy, 18, [240, 178, 44]);
    sheet.disc(cx, cy, 9, [250, 226, 130]);
  } else if (art === 'drones') {
    sheet.seg(x + 20, y + 18, x + w - 20, y + h - 30, [120, 130, 145]);
    for (const [dx, dy] of [
      [70, 26],
      [210, 52],
      [330, 22],
    ]) {
      const bx = x + dx;
      const by = y + dy;
      sheet.rect(bx - 13, by - 5, 26, 10, NAVY);
      sheet.disc(bx - 18, by - 8, 7, [90, 100, 115]);
      sheet.disc(bx + 18, by - 8, 7, [90, 100, 115]);
      sheet.disc(bx - 18, by + 8, 7, [90, 100, 115]);
      sheet.disc(bx + 18, by + 8, 7, [90, 100, 115]);
    }
    sheet.disc(x + w - 60, y + h - 22, 6, [179, 64, 42]);
  } else if (art === 'clinic') {
    sheet.rect(x + 40, y + 22, 150, 58, WHITE);
    sheet.frame(x + 40, y + 22, 150, 58, NAVY, 3);
    sheet.rect(x + 100, y + 34, 12, 34, [178, 34, 34]);
    sheet.rect(x + 88, y + 46, 36, 12, [178, 34, 34]);
    sheet.tri(x + 230, y + h - 18, x + 262, y + h - 18, x + 246, y + h - 44, [120, 116, 108]);
    sheet.tri(x + 280, y + h - 18, x + 306, y + h - 18, x + 293, y + h - 36, [150, 146, 138]);
    sheet.rect(x + 330, y + h - 30, 90, 12, [74, 72, 68]);
  } else if (art === 'ballot') {
    sheet.rect(x + 60, y + 26, 110, 56, [31, 111, 92]);
    sheet.rect(x + 88, y + 20, 54, 8, INK);
    sheet.rect(x + 210, y + 30, 46, 58, WHITE);
    sheet.frame(x + 210, y + 30, 46, 58, NAVY, 2);
    sheet.seg(x + 218, y + 62, x + 228, y + 76, [31, 111, 92]);
    sheet.seg(x + 228, y + 76, x + 248, y + 44, [31, 111, 92]);
    sheet.tri(x + 330, y + 44, x + 386, y + 44, x + 358, y + 30, [39, 65, 86]);
    sheet.rect(x + 352, y + 44, 12, 10, [39, 65, 86]);
  } else if (art === 'parliament') {
    sheet.rect(x + 30, y + h - 22, w - 60, 10, [74, 72, 68]);
    sheet.tri(x + 60, y + 18, x + 210, y + 18, x + 135, y + 44, [46, 94, 140]);
    for (const cx of [84, 118, 152, 186]) sheet.rect(x + cx, y + 44, 10, 40, WHITE);
    sheet.rect(x + 60, y + 44, 150, 6, WHITE);
    sheet.seg(x + 300, y + h - 24, x + 300, y + 22, [31, 111, 92]);
    sheet.tri(x + 282, y + 40, x + 318, y + 40, x + 300, y + 16, [31, 111, 92]);
    sheet.rect(x + 340, y + 52, 60, 10, [31, 111, 92]);
  } else {
    // budget: rising bars and coins
    const base = y + h - 20;
    const bars: Array<[number, number, RGB]> = [
      [60, 34, [46, 94, 140]],
      [140, 52, [31, 111, 92]],
      [220, 72, [198, 158, 62]],
    ];
    for (const [dx, bh, c] of bars) sheet.rect(x + dx, base - bh, 56, bh, c);
    sheet.seg(x + 40, base, x + 300, base, INK);
    for (const [dx, dy] of [
      [320, 34],
      [348, 22],
      [376, 40],
    ]) {
      sheet.disc(x + dx, y + dy, 16, [198, 158, 62]);
      sheet.disc(x + dx, y + dy, 11, [240, 205, 110]);
    }
  }
}

// ---- composition ---------------------------------------------------------------
function drawPanel(sheet: Sheet, story: Story, x: number, y: number, w: number, h: number): void {
  sheet.rect(x, y, w, h, PANEL);
  sheet.frame(x, y, w, h, INK, 2);
  sheet.rect(x + 2, y + 2, w - 4, 26, story.tint);
  sheet.text(story.kicker, x + 12, y + 9, 2, WHITE);
  drawArt(sheet, story.art, x + 12, y + 36, w - 24, 92);
  const headLines = wrapWords(story.head, Math.floor((w - 24) / 18));
  headLines.slice(0, 2).forEach((line, i) => sheet.text(line, x + 12, y + 140 + i * 22, 3, INK));
  const bodyLines = wrapWords(story.body, Math.floor((w - 24) / 12));
  bodyLines.slice(0, 3).forEach((line, i) => sheet.text(line, x + 12, y + 190 + i * 15, 2, GREY));
}

function render(): Buffer {
  const sheet = new Sheet();
  sheet.rect(0, 0, W, H, PAPER);
  // Masthead.
  sheet.rect(28, 28, 968, 118, NAVY);
  sheet.rect(28, 146, 968, 6, GOLD);
  const title = 'THE WORLD IN ONE DAY';
  sheet.text(title, (W - sheet.textWidth(title, 4)) / 2, 52, 4, WHITE);
  const date = 'SATURDAY, 28 NOVEMBER 2026';
  sheet.text(date, (W - sheet.textWidth(date, 2)) / 2, 106, 2, GOLD);
  // Six panels, two columns by three rows.
  const pw = 476;
  const ph = 248;
  STORIES.forEach((story, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    drawPanel(sheet, story, 28 + col * (pw + 16), 164 + row * (ph + 12), pw, ph);
  });
  // Footer strip.
  sheet.rect(28, 944, 968, 56, NAVY);
  const footLines = wrapWords(FOOTER, Math.floor((968 - 24) / 12));
  footLines.slice(0, 2).forEach((line, i) => sheet.text(line, 40, 954 + i * 16, 2, WHITE));
  return encodePng(sheet.buf, W, H);
}

// ---- main ----------------------------------------------------------------------
function main(): void {
  const first = render();
  const second = render();
  if (!first.equals(second)) {
    console.error('entry.png is not deterministic: two runs differ');
    process.exit(1);
  }
  if (first.length > MAX_BYTES) {
    console.error(`entry.png is ${first.length} bytes (max ${MAX_BYTES})`);
    process.exit(1);
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, 'entry.png');
  writeFileSync(target, first);
  const sha = createHash('sha256').update(first).digest('hex');
  console.log(`wrote ${target} (${first.length} bytes, sha256 ${sha})`);
}

main();
