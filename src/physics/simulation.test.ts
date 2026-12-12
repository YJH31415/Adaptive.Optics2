import {describe,expect,it} from 'vitest'
import {createPhaseScreen,advectPhaseScreen,PHASE_SIZE} from './phaseScreen'
import {idealPsf,rms} from './optics'
import {DEFAULT_CONFIG} from './types'
describe('von Karman phase screen',()=>{
 it('creates finite, non-zero, repeatable phase samples',()=>{const a=createPhaseScreen(DEFAULT_CONFIG,42),b=createPhaseScreen(DEFAULT_CONFIG,42);expect(a).toHaveLength(PHASE_SIZE**2);expect([...a].every(Number.isFinite)).toBe(true);expect(rms(a)).toBeGreaterThan(0);expect([...a]).toEqual([...b])})
 it('increases phase strength when Fried length decreases',()=>{const weak=createPhaseScreen({...DEFAULT_CONFIG,r0:.28},7),strong=createPhaseScreen({...DEFAULT_CONFIG,r0:.08},7);expect(rms(strong)).toBeGreaterThan(rms(weak))})
 it('supports finite outer and inner scales',()=>{const p=createPhaseScreen({...DEFAULT_CONFIG,outerScaleM:40,innerScaleM:.01},9);expect([...p].every(Number.isFinite)).toBe(true)})
 it('advects without changing dimensions or introducing non-finite values',()=>{const p=createPhaseScreen(DEFAULT_CONFIG,5),m=advectPhaseScreen(p,.2,8,1,35,2);expect(m).toHaveLength(p.length);expect([...m].every(Number.isFinite)).toBe(true)})
})
describe('optics core',()=>{it('normalizes ideal PSF energy',()=>{const p=idealPsf(64);expect([...p].reduce((a,b)=>a+b,0)).toBeCloseTo(1,4)})})
