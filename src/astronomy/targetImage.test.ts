import { describe, expect, it } from 'vitest';
import { parseFitsImage, cropAndSubtractBackground } from './fits';
import { convolveWithPsf } from './targetImage';

function makeFits(): ArrayBuffer {
  const headerCards = [
    'SIMPLE  =                    T',
    'BITPIX  =                  -32',
    'NAXIS   =                    2',
    'NAXIS1  =                    4',
    'NAXIS2  =                    4',
    'CDELT1  = -0.0002777777777778',
    'CDELT2  =  0.0002777777777778',
    'BUNIT   = \'count/s\'',
    'END'
  ];
  const headerText = headerCards.map(card => card.padEnd(80, ' ')).join('').padEnd(2880, ' ');
  const buffer = new ArrayBuffer(2880 + 16 * 4);
  new Uint8Array(buffer, 0, 2880).set(new TextEncoder().encode(headerText));
  const view = new DataView(buffer);
  for (let i = 0; i < 16; i++) view.setFloat32(2880 + i * 4, i === 5 ? 100 : 10, false);
  return buffer;
}

describe('FITS image ingestion', () => {
  it('reads a big-endian 2D float image and its pixel scale', () => {
    const image = parseFitsImage(makeFits());
    expect(image.width).toBe(4);
    expect(image.height).toBe(4);
    expect(image.pixels[5]).toBe(100);
    expect(image.pixelScaleArcsec).toBeCloseTo(1, 4);
    expect(image.unit).toBe('count/s');
  });
  it('crops, subtracts a border-median background, and clips negative flux', () => {
    const image = parseFitsImage(makeFits());
    const crop = cropAndSubtractBackground(image, 4);
    expect(crop[5]).toBe(90);
    expect(crop[0]).toBe(0);
  });
  it('preserves total flux away from image edges under a normalized PSF', () => {
    const source = new Float32Array(64 * 64);
    source[32 * 64 + 32] = 1;
    const psf = new Float32Array(64 * 64);
    psf[32 * 64 + 32] = 1;
    const output = convolveWithPsf(source, psf);
    expect(output[32 * 64 + 32]).toBeCloseTo(1);
    expect(output.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
});
