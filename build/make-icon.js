// Draws the app icon (tier color bands with item tiles) and writes build/icon.png.
// Pure Node: no image libraries needed. Run with `npm run icon`.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const N = 256;
const px = Buffer.alloc(N * N * 4);
const set = (x, y, [r, g, b], a = 255) => {
  if (x < 0 || y < 0 || x >= N || y >= N) return;
  const i = (y * N + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
};
const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Deterministic blocky noise like the in-app textures.
let seed = 1234567;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const noisy = ([r, g, b]) => { const f = 1 + (rand() - 0.5) * 0.18; return [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v * f)))); };

const tiers = ['#e8302a', '#f47a1f', '#f7c21d', '#7fcc21', '#24a8e8'].map(hex);
const M = 16, gap = 6, bandH = Math.floor((N - M * 2 - gap * (tiers.length - 1)) / tiers.length);
const labelW = 56, blk = 8;

rect(0, 0, N, N, [20, 20, 20]);
tiers.forEach((c, t) => {
  const y = M + t * (bandH + gap);
  for (let by = 0; by < bandH; by += blk) for (let bx = 0; bx < labelW; bx += blk) rect(M + bx, y + by, Math.min(blk, labelW - bx), Math.min(blk, bandH - by), noisy(c));
  const rx = M + labelW + gap, rw = N - M - rx;
  for (let by = 0; by < bandH; by += blk) for (let bx = 0; bx < rw; bx += blk) rect(rx + bx, y + by, Math.min(blk, rw - bx), Math.min(blk, bandH - by), noisy([89, 89, 89]));
  // item tiles: more in higher tiers
  const count = [3, 2, 2, 1, 1][t], s = bandH - 10;
  for (let k = 0; k < count; k++) {
    const ix = rx + 5 + k * (s + 5), iy = y + 5;
    rect(ix, iy, s, s, [255, 255, 255]);
    rect(ix + 3, iy + 3, s - 6, s - 6, [43, 43, 43]);
  }
});

// PNG encode
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(N, 0); ihdr.writeUInt32BE(N, 4); ihdr[8] = 8; ihdr[9] = 6;
const raw = Buffer.alloc((N * 4 + 1) * N);
for (let y = 0; y < N; y++) px.copy(raw, y * (N * 4 + 1) + 1, y * N * 4, (y + 1) * N * 4);
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(path.join(__dirname, 'icon.png'), png);
console.log('wrote build/icon.png');
