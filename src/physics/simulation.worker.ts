import {simulate} from './simulation'
import type {SimulationConfig} from './types'
type Request={id:number;config:SimulationConfig;elapsed:number}
type WorkerScope={onmessage:((event:MessageEvent<Request>)=>void)|null;postMessage:(message:unknown,transfer?:Transferable[])=>void}
const worker=self as unknown as WorkerScope
worker.onmessage=(event)=>{try{const frame=simulate(event.data.config,event.data.elapsed);const transfer:Transferable[]=[frame.phase.buffer as ArrayBuffer,frame.correctedPhase.buffer as ArrayBuffer,frame.mirror.buffer as ArrayBuffer,frame.psfBefore.buffer as ArrayBuffer,frame.psfAfter.buffer as ArrayBuffer,frame.idealPsf.buffer as ArrayBuffer,frame.sensorSlopes.buffer as ArrayBuffer,frame.actuatorCommands.buffer as ArrayBuffer,frame.interactionMatrix.buffer as ArrayBuffer];worker.postMessage({id:event.data.id,frame},transfer)}catch(error){worker.postMessage({id:event.data.id,error:error instanceof Error?error.message:'Unknown simulation error'})}}