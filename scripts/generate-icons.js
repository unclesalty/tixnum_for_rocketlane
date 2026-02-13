// Generate simple placeholder PNG icons with "T#" text
// Minimal PNG generator — no external dependencies

const fs = require('fs');
const path = require('path');

function createMinimalPng(size) {
  // Create a simple solid-color PNG
  // PNG structure: signature + IHDR + IDAT + IEND

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);  // width
  ihdrData.writeUInt32BE(size, 4);  // height
  ihdrData.writeUInt8(8, 8);        // bit depth
  ihdrData.writeUInt8(2, 9);        // color type (RGB)
  ihdrData.writeUInt8(0, 10);       // compression
  ihdrData.writeUInt8(0, 11);       // filter
  ihdrData.writeUInt8(0, 12);       // interlace

  const ihdr = createChunk('IHDR', ihdrData);

  // IDAT chunk — raw pixel data with zlib
  // Create pixel data: each row starts with filter byte (0 = none)
  const rawData = [];
  const bgR = 0x4A, bgG = 0x90, bgB = 0xD9; // Blue background
  const fgR = 0xFF, fgG = 0xFF, fgB = 0xFF; // White foreground

  // Simple "T#" pattern rendered as pixels
  const pattern = getPattern(size);

  for (let y = 0; y < size; y++) {
    rawData.push(0); // filter byte
    for (let x = 0; x < size; x++) {
      if (pattern[y] && pattern[y][x]) {
        rawData.push(fgR, fgG, fgB);
      } else {
        rawData.push(bgR, bgG, bgB);
      }
    }
  }

  const rawBuf = Buffer.from(rawData);

  // Use zlib to deflate
  const zlib = require('zlib');
  const compressed = zlib.deflateSync(rawBuf);

  const idat = createChunk('IDAT', compressed);

  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);

  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function getPattern(size) {
  // Create a simple "T#" bitmap for different sizes
  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  if (size === 16) {
    // 16x16: simple T#
    const rows = [
      '................',
      '..TTTTT..##.....',
      '..TTTTT.#..#....',
      '....T...#..#....',
      '....T....##.....',
      '....T...#..#....',
      '....T...#..#....',
      '....T....##.....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        grid[y][x] = rows[y]?.[x] !== '.';
      }
    }
  } else if (size === 32) {
    // Scaled up version
    const charMap = [
      '................................',
      '................................',
      '................................',
      '....TTTTTTTTT....####...........',
      '....TTTTTTTTT...##..##..........',
      '....TTTTTTTTT...##..##..........',
      '........T.......##..##..........',
      '........T........####...........',
      '........T.......##..##..........',
      '........T.......##..##..........',
      '........T........####...........',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
      '................................',
    ];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        grid[y][x] = charMap[y]?.[x] !== '.' && charMap[y]?.[x] !== undefined;
      }
    }
  } else {
    // For 48 and 128, draw a centered rounded rect with "T#"
    const margin = Math.floor(size * 0.15);
    const textStart = Math.floor(size * 0.25);
    const textEnd = Math.floor(size * 0.75);
    const textMidY = Math.floor(size / 2);
    const thickness = Math.max(2, Math.floor(size * 0.06));

    // Draw "T" — horizontal bar + vertical bar
    const tLeft = Math.floor(size * 0.2);
    const tRight = Math.floor(size * 0.45);
    const tCenter = Math.floor((tLeft + tRight) / 2);
    const tTop = Math.floor(size * 0.3);
    const tBottom = Math.floor(size * 0.7);

    for (let y = tTop; y < tTop + thickness; y++) {
      for (let x = tLeft; x < tRight; x++) {
        if (y < size && x < size) grid[y][x] = true;
      }
    }
    for (let y = tTop; y < tBottom; y++) {
      for (let x = tCenter - Math.floor(thickness / 2); x < tCenter + Math.ceil(thickness / 2); x++) {
        if (y < size && x < size) grid[y][x] = true;
      }
    }

    // Draw "#"
    const hLeft = Math.floor(size * 0.55);
    const hRight = Math.floor(size * 0.8);
    const hTop = Math.floor(size * 0.3);
    const hBottom = Math.floor(size * 0.7);
    const hMidX1 = Math.floor(hLeft + (hRight - hLeft) * 0.33);
    const hMidX2 = Math.floor(hLeft + (hRight - hLeft) * 0.67);
    const hMidY1 = Math.floor(hTop + (hBottom - hTop) * 0.33);
    const hMidY2 = Math.floor(hTop + (hBottom - hTop) * 0.67);

    // Vertical bars of #
    for (let y = hTop; y < hBottom; y++) {
      for (let dx = 0; dx < thickness; dx++) {
        if (hMidX1 + dx < size && y < size) grid[y][hMidX1 + dx] = true;
        if (hMidX2 + dx < size && y < size) grid[y][hMidX2 + dx] = true;
      }
    }
    // Horizontal bars of #
    for (let x = hLeft; x < hRight; x++) {
      for (let dy = 0; dy < thickness; dy++) {
        if (hMidY1 + dy < size && x < size) grid[hMidY1 + dy][x] = true;
        if (hMidY2 + dy < size && x < size) grid[hMidY2 + dy][x] = true;
      }
    }
  }

  return grid;
}

const sizes = [16, 32, 48, 128];
const iconsDir = path.resolve(__dirname, '..', 'public', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

for (const size of sizes) {
  const png = createMinimalPng(size);
  const filePath = path.join(iconsDir, `icon_${size}.png`);
  fs.writeFileSync(filePath, png);
  console.log(`Created ${filePath} (${png.length} bytes)`);
}

console.log('Icons generated!');
