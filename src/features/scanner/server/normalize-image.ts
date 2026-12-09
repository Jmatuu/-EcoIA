import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { crc32 } from 'node:zlib';
import type sharpFactory from 'sharp';

import type { ClassificationRequest } from '../classification-contract';

// Let Node resolve sharp and the native binary for this host outside Metro's JS bundle.
const requireFromApp = createRequire(resolve(process.cwd(), 'package.json'));
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function isStaticPng(bytes: Buffer) {
  if (!bytes.subarray(0, 8).equals(pngSignature)) return false;
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    const end = offset + 8 + length;
    if (end + 4 > bytes.length) return false;
    const name = bytes.toString('latin1', offset + 4, offset + 8);
    if (name === 'acTL' || name === 'fcTL' || name === 'fdAT') return false;
    if (crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)) return false;
    offset = end + 4;
    if (name === 'IEND') return length === 0 && offset === bytes.length;
  }
  return false;
}

export async function normalizeImage(bytes: Buffer, mimeType: ClassificationRequest['mimeType']) {
  const format = mimeType === 'image/jpeg' ? 'jpeg' : 'png';
  if (format === 'jpeg') {
    if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8 ||
        bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return null;
  } else if (!isStaticPng(bytes)) {
    return null;
  }

  const sharp: typeof sharpFactory = requireFromApp('sharp');
  try {
    const image = sharp(bytes, { failOn: 'warning', limitInputPixels: 16_000_000 });
    const metadata = await image.metadata();
    if (metadata.format !== format || (metadata.pages ?? 1) !== 1) return null;

    // Decode pixels and send only a fresh, oriented image without the original metadata.
    return await image.autoOrient()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    return null;
  }
}
