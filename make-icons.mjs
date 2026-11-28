// Jednorazové vygenerovanie ikon bez závislostí: node make-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = buf => { let c = ~0; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};

function icon(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const bg = [43, 42, 76], moon = [255, 214, 140], star = [236, 233, 251];
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size;
      // Mesiac = kruh mínus posunutý kruh; vnútri bezpečnej zóny pre maskable.
      const inA = (u - 0.5) ** 2 + (v - 0.5) ** 2 < 0.22 ** 2;
      const inB = (u - 0.6) ** 2 + (v - 0.42) ** 2 < 0.19 ** 2;
      const inStar = (u - 0.68) ** 2 + (v - 0.66) ** 2 < 0.035 ** 2;
      const col = inA && !inB ? moon : inStar ? star : bg;
      raw.set([...col, 255], y * (size * 4 + 1) + 1 + x * 4);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const s of [192, 512]) writeFileSync(`icon-${s}.png`, icon(s));
console.log('ikony hotové');
