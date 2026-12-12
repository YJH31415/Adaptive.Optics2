import type { FitsImage } from './fits';
import { cropAndSubtractBackground, parseFitsImage } from './fits';

export type TargetObservation = {
  image: Float32Array;
  pixelScaleArcsec: number | null;
  unit: string | null;
  width: number;
  height: number;
  survey: string;
  sourceUrl: string;
};

export async function fetchTargetObservation(
  raHours: number,
  decDegrees: number,
  signal?: AbortSignal
): Promise<TargetObservation> {
  if (!Number.isFinite(raHours) || !Number.isFinite(decDegrees) ||
      decDegrees < -90 || decDegrees > 90) {
    throw new Error('천체의 적경·적위 좌표가 올바르지 않습니다.');
  }
  const raDegrees = raHours * 15;
  const params = new URLSearchParams({
    hips: 'CDS/P/DSS2/red',
    ra: (raHours * 15).toFixed(7),
    dec: decDegrees.toFixed(7),
    fov: '0.08',
    width: '128',
    height: '128',
    projection: 'TAN',
    coordsys: 'icrs',
    format: 'fits'
  });
  const sourceUrl = 'https://alasky.cds.unistra.fr/hips-image-services/hips2fits?' + params.toString();
  const response = await fetch(sourceUrl, { signal, headers: { Accept: 'application/fits, application/octet-stream' } });
  if (!response.ok) throw new Error('CDS HiPS2FITS 자료 요청 실패 (HTTP ' + response.status + ').');
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 2880) throw new Error('SkyView가 유효한 FITS 이미지 대신 짧은 응답을 반환했습니다.');
  const image: FitsImage = parseFitsImage(buffer);
  return {
    image: cropAndSubtractBackground(image, 64),
    pixelScaleArcsec: image.pixelScaleArcsec,
    unit: image.unit,
    width: image.width,
    height: image.height,
    survey: 'CDS HiPS · DSS2 Red (Digitized Sky Survey 2)',
    sourceUrl
  };
}

function sampleBilinear(data: Float32Array, size: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x > size - 1 || y > size - 1) return 0;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(size - 1, x0 + 1), y1 = Math.min(size - 1, y0 + 1);
  const tx = x - x0, ty = y - y0;
  const a = data[y0 * size + x0] * (1 - tx) + data[y0 * size + x1] * tx;
  const b = data[y1 * size + x0] * (1 - tx) + data[y1 * size + x1] * tx;
  return a * (1 - ty) + b * ty;
}

export function convolveWithPsf(
  source: Float32Array,
  psf: Float32Array,
  size = 64,
  imagePixelScaleArcsec: number | null = null,
  psfPixelScaleArcsec = 0.05
): Float32Array {
  if (source.length !== size * size || psf.length !== size * size) {
    throw new Error('영상과 PSF의 크기가 일치하지 않습니다.');
  }
  const kernelRadius = 15;
  const center = (size - 1) / 2;
  const pixelScale = imagePixelScaleArcsec && imagePixelScaleArcsec > 0
    ? imagePixelScaleArcsec : psfPixelScaleArcsec;
  const kernel = new Float32Array((kernelRadius * 2 + 1) ** 2);
  let kernelSum = 0;
  for (let ky = -kernelRadius; ky <= kernelRadius; ky++) {
    for (let kx = -kernelRadius; kx <= kernelRadius; kx++) {
      const value = sampleBilinear(
        psf, size,
        center + kx * pixelScale / psfPixelScaleArcsec,
        center + ky * pixelScale / psfPixelScaleArcsec
      );
      kernel[(ky + kernelRadius) * (kernelRadius * 2 + 1) + kx + kernelRadius] = value;
      kernelSum += value;
    }
  }
  if (!(kernelSum > 0)) throw new Error('PSF 커널의 총 에너지가 0입니다.');
  for (let i = 0; i < kernel.length; i++) kernel[i] /= kernelSum;
  const output = new Float32Array(source.length);
  const width = kernelRadius * 2 + 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let ky = -kernelRadius; ky <= kernelRadius; ky++) {
        const sy = y - ky;
        if (sy < 0 || sy >= size) continue;
        for (let kx = -kernelRadius; kx <= kernelRadius; kx++) {
          const sx = x - kx;
          if (sx < 0 || sx >= size) continue;
          sum += source[sy * size + sx] * kernel[(ky + kernelRadius) * width + kx + kernelRadius];
        }
      }
      output[y * size + x] = sum;
    }
  }
  return output;
}
