import { deflateSync } from 'zlib';
import { mkdirSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '../public/icons');
mkdirSync(iconsDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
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
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.48;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > radius) {
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
        continue;
      }

      // Smooth circle edge alpha
      const edgeAlpha = Math.min(1, Math.max(0, radius - dist + 0.5));

      // Normalized coords [-1, 1]
      const nx = dx / radius;
      const ny = dy / radius;

      // Purple gradient background (#7c3aed -> #4c1d95)
      const gradT = (ny + 1) / 2;
      let r = Math.round(139 * (1 - gradT) + 76 * gradT);
      let g = Math.round(92 * (1 - gradT) + 29 * gradT);
      let b = Math.round(246 * (1 - gradT) + 149 * gradT);

      // Gamepad silhouette in yellow-gold (#facc15) & dark cutouts
      const inLeftGrip = Math.hypot(nx + 0.36, ny - 0.14) < 0.28;
      const inRightGrip = Math.hypot(nx - 0.36, ny - 0.14) < 0.28;
      const inBridge = Math.abs(nx) < 0.40 && ny > -0.22 && ny < 0.22;
      const inGamepad = inLeftGrip || inRightGrip || inBridge;

      if (inGamepad) {
        r = 250;
        g = 204;
        b = 21;

        // D-pad on left
        const inDpadH = Math.abs(nx + 0.36) < 0.14 && Math.abs(ny - 0.02) < 0.05;
        const inDpadV = Math.abs(nx + 0.36) < 0.05 && Math.abs(ny - 0.02) < 0.14;
        // Buttons on right
        const inBtn1 = Math.hypot(nx - 0.30, ny - 0.08) < 0.06;
        const inBtn2 = Math.hypot(nx - 0.43, ny + 0.04) < 0.06;

        if (inDpadH || inDpadV) {
          r = 30;
          g = 27;
          b = 75;
        } else if (inBtn1) {
          r = 34;
          g = 197;
          b = 94;
        } else if (inBtn2) {
          r = 239;
          g = 68;
          b = 68;
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = Math.round(edgeAlpha * 255);
    }
  }

  return encodePNG(size, size, buf);
}

for (const size of [16, 32, 48, 128]) {
  const png = renderIcon(size);
  writeFileSync(resolve(iconsDir, `icon-${size}.png`), png);
  console.log(`✓ Generated public/icons/icon-${size}.png`);
}
