import {fft2dIntensity,shiftPsf} from './fft'
import type {SimulationConfig} from './types'
// Fraunhofer diffraction: PSF = |FFT(A exp(i phi))|^2, with a finite circular pupil.
export function makePsf(phase:Float32Array,n:number,wavelengthNm:number){const re=new Float32Array(n*n),im=new Float32Array(n*n),scale=550/wavelengthNm,r=n*.47;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=x-(n-1)/2,dy=y-(n-1)/2;if(dx*dx+dy*dy<=r*r){const p=phase[y*n+x]*scale,i=y*n+x;re[i]=Math.cos(p);im[i]=Math.sin(p)}}const out=shiftPsf(fft2dIntensity(re,im,n),n);let sum=0;for(const v of out)sum+=v;if(sum>0)for(let i=0;i<out.length;i++)out[i]/=sum;return out}
export function idealPsf(n:number,wavelengthNm=550){return makePsf(new Float32Array(n*n),n,wavelengthNm)}
export function rms(a:Float32Array){let m=0;for(const v of a)m+=v;m/=a.length;let s=0;for(const v of a)s+=(v-m)**2;return Math.sqrt(s/a.length)}
export function strehlRatio(a:Float32Array,b:Float32Array){let p=0,q=0;for(const v of a)p=Math.max(p,v);for(const v of b)q=Math.max(q,v);return q?Math.min(1,p/q):0}
export function diffractionLimitArcsec(c:SimulationConfig){return 1.22*(c.wavelengthNm*1e-9)/c.telescopeDiameterM*206265}
export function validateConfig(c:SimulationConfig){if(!(c.r0>0&&c.wavelengthNm>0&&c.telescopeDiameterM>0))throw new Error('r0, wavelength and telescope diameter must be positive')}