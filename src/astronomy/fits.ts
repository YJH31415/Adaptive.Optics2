export type FitsImage = {
  width: number;
  height: number;
  pixels: Float32Array;
  pixelScaleArcsec: number | null;
  unit: string | null;
  bitpix: number;
};

function readCardValue(card: string): string | null {
  if (card.slice(8, 10) !== '= ') return null;
  const raw = card.slice(10).trim();
  if (raw.startsWith("'")) {
    const closingQuote = raw.indexOf("'", 1);
    return closingQuote >= 0 ? raw.slice(1, closingQuote).trim() : raw.slice(1).trim();
  }
  return raw.split('/')[0].trim();
}

export function parseFitsImage(buffer: ArrayBuffer): FitsImage {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('ascii');
  let headerEnd = -1;
  const header: Record<string, string> = {};
  for (let offset = 0; offset + 80 <= bytes.length; offset += 80) {
    const card = decoder.decode(bytes.subarray(offset, offset + 80));
    const key = card.slice(0, 8).trim();
    if (key === 'END') {
      headerEnd = Math.ceil((offset + 80) / 2880) * 2880;
      break;
    }
    const value = readCardValue(card);
    if (key && value !== null) header[key] = value;
  }
  if (headerEnd < 0) throw new Error('FITS 헤더의 END 카드를 찾지 못했습니다.');
  const bitpix = Number(header.BITPIX);
  const width = Number(header.NAXIS1);
  const height = Number(header.NAXIS2);
  if (![-64, -32, 16, 32, 8].includes(bitpix) || !Number.isInteger(width) ||
      !Number.isInteger(height) || width < 1 || height < 1 ||
      Number(header.NAXIS) !== 2) {
    throw new Error('지원하지 않는 FITS 형식입니다. 2차원 기본 이미지 HDU가 필요합니다.');
  }
  const count = width * height;
  const bytesPerPixel = Math.abs(bitpix) / 8;
  if (headerEnd + count * bytesPerPixel > buffer.byteLength) {
    throw new Error('FITS 이미지 데이터가 파일 크기를 초과합니다.');
  }
  const bscale = Number(header.BSCALE ?? 1);
  const bzero = Number(header.BZERO ?? 0);
  const blank = header.BLANK === undefined ? null : Number(header.BLANK);
  const pixels = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const offset = headerEnd + i * bytesPerPixel;
    let value: number;
    if (bitpix === -64) value = view.getFloat64(offset, false);
    else if (bitpix === -32) value = view.getFloat32(offset, false);
    else if (bitpix === 16) value = view.getInt16(offset, false);
    else if (bitpix === 32) value = view.getInt32(offset, false);
    else value = view.getUint8(offset);
    pixels[i] = (blank !== null && value === blank) || !Number.isFinite(value)
      ? Number.NaN : value * bscale + bzero;
  }
  const cdelt1 = Number(header.CDELT1);
  const cdelt2 = Number(header.CDELT2);
  const pixelScaleArcsec = Number.isFinite(cdelt1) && Number.isFinite(cdelt2)
    ? Math.sqrt(Math.abs(cdelt1 * cdelt2)) * 3600 : null;
  return {
    width, height, pixels, bitpix,
    pixelScaleArcsec,
    unit: header.BUNIT?.replace(/^'|'$/g, '') ?? null
  };
}

export function cropAndSubtractBackground(image: FitsImage, size = 64): Float32Array {
  const x0 = Math.floor((image.width - size) / 2);
  const y0 = Math.floor((image.height - size) / 2);
  const output = new Float32Array(size * size);
  const border: number[] = [];
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (x < x0 || x >= x0 + size || y < y0 || y >= y0 + size) continue;
      if (x === x0 || y === y0 || x === x0 + size - 1 || y === y0 + size - 1) {
        const v = image.pixels[y * image.width + x];
        if (Number.isFinite(v)) border.push(v);
      }
    }
  }
  if (!border.length) throw new Error('이미지의 유효한 픽셀을 찾지 못했습니다.');
  border.sort((a, b) => a - b);
  const background = border[Math.floor(border.length / 2)];
  let valid = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = x + x0, sy = y + y0;
      if (sx < 0 || sy < 0 || sx >= image.width || sy >= image.height) continue;
      const raw = image.pixels[sy * image.width + sx];
      if (!Number.isFinite(raw)) continue;
      output[y * size + x] = Math.max(0, raw - background);
      valid++;
    }
  }
  if (!valid || !output.some(v => v > 0)) throw new Error('배경 제거 후 유효한 천체 신호가 없습니다.');
  return output;
}
