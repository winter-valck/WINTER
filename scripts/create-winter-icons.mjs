import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function chunk(type, data) {
  const name = Buffer.from(type);
  let crc = 0xffffffff;
  for (const b of Buffer.concat([name, data])) crc = crcTable[(crc ^ b) & 255] ^ (crc >>> 8);
  const size = Buffer.alloc(4), end = Buffer.alloc(4);
  size.writeUInt32BE(data.length); end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([size, name, data, end]);
}
function icon(size) {
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x / size - .5) * 2, v = (y / size - .5) * 2;
    const r = Math.hypot(u, v), radius = .66;
    const glow = Math.exp(-Math.max(0, r - radius) * 12) * 25;
    let color = [9 + glow * .55, 15 + glow * .6, 31 + glow];
    if (r < radius) {
      const z = Math.sqrt(Math.max(0, 1 - (r / radius) ** 2));
      const light = Math.max(0, Math.min(1, .48 * z - .43 * u / radius - .55 * v / radius));
      const shine = Math.exp(-((u + .23) ** 2 + (v + .32) ** 2) * 20);
      const grid = Math.abs(Math.sin((Math.atan2(v, z + .001) + .3) * 19)) < .045 ? 20 : 0;
      color = [45 + 130 * light + 65 * shine + grid, 55 + 135 * light + 55 * shine + grid, 125 + 115 * light + 20 * shine + grid];
    }
    const i = y * (size * 4 + 1) + 1 + x * 4;
    for (let c = 0; c < 3; c++) pixels[i + c] = Math.max(0, Math.min(255, Math.round(color[c])));
    pixels[i + 3] = 255;
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", header), chunk("IDAT", deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
}
mkdirSync("public", { recursive: true });
for (const size of [192, 512]) writeFileSync(`public/winter-${size}.png`, icon(size));
