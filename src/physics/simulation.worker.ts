import {simulate} from './simulation'
import type {SimulationConfig} from './types'
type Request={id:number;config:SimulationConfig;elapsed:number}
const worker=self as DedicatedWorkerGlobalScope
worker.onmessage=(event:MessageEvent<Request>)=>{try{const frame=simulate(event.data.config,event.data.elapsed);const transfer:Transferable[]=[frame.phase.buffer,frame.correctedPhase.buffer,frame.mirror.buffer,frame.psfBefore.buffer,frame.psfAfter.buffer,frame.idealPsf.buffer,frame.sensorSlopes.buffer,frame.actuatorCommands.buffer];worker.postMessage({id:event.data.id,frame},transfer)}catch(error){worker.postMessage({id:event.data.id,error:error instanceof Error?error.message:'Unknown simulation error'})}}