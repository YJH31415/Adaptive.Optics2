import {describe,expect,it} from 'vitest'
import {createPhaseScreen} from './phaseScreen'
import {idealPsf,rms} from './optics'
import {DEFAULT_CONFIG} from './types'
describe('optics core',()=>{it('creates finite phase samples',()=>{const p=createPhaseScreen(DEFAULT_CONFIG);expect(p).toHaveLength(4096);expect([...p].every(Number.isFinite)).toBe(true);expect(rms(p)).toBeGreaterThan(0)});it('normalizes ideal PSF energy',()=>{const p=idealPsf(64);expect([...p].reduce((a,b)=>a+b,0)).toBeCloseTo(1,4)})})