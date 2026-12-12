import {fft2d,shiftPsf} from './fft'
import type {SimulationConfig} from './types'
export function makePsf(phase:Float32Array,n:number,wavelengthNm:number){const pupil=new Float32Array(n*n),scale=550/wavelengthNm,r=n*0.47;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=x-(n-1)/2,dy=y-(n-1)/2;if(dx*dx+dy*dy<=r*r)pupil[y*n+x]=Math.cos(phase[y*n+x]*scale)}const out=shiftPsf(fft2d(pupil,n),n);let sum=0;for(const v of out)sum+=v;if(sum>0)for(let i=0;i<out.length;i++)out[i]/=sum;return out}
export function idealPsf(n:number){return makePsf(new Float32Array(n*n),n,550)}
export function rms(a:Float32Array){let m=0;for(const v of a)m+=v;m/=a.length;let s=0;for(const v of a)s+=(v-m)**2;return Math.sqrt(s/a.length)}
export function strehlRatio(a:Float32Array,b:Float32Array){let p=0,q=0;for(const v of a)p=Math.max(p,v);for(const v of b)q=Math.max(q,v);return q?Math.min(1,p/q):0}
export function validateConfig(c:SimulationConfig){if(!(c.r0>0&&c.wavelengthNm>0&&c.telescopeDiameterM>0))throw new Error('r0, wavelength and telescope diameter must be positive')}