import type {SimulationConfig} from './types'
import {removePistonAndTipTilt,PHASE_SIZE} from './phaseScreen'
const N=PHASE_SIZE
function sample(a:Float32Array,x:number,y:number){const x0=Math.max(0,Math.min(N-1,Math.floor(x))),y0=Math.max(0,Math.min(N-1,Math.floor(y))),x1=Math.min(N-1,x0+1),y1=Math.min(N-1,y0+1),tx=x-x0,ty=y-y0;return(a[y0*N+x0]*(1-tx)+a[y0*N+x1]*tx)*(1-ty)+(a[y1*N+x0]*(1-tx)+a[y1*N+x1]*tx)*ty}
function influence(x:number,y:number,ax:number,ay:number,s:number){return Math.exp(-((x-ax)**2+(y-ay)**2)/(2*s*s))}
export function correctWavefront(phase:Float32Array,c:SimulationConfig){
 const na=Math.max(4,Math.min(12,c.actuatorCount)),ns=Math.max(4,Math.min(12,c.sensorCount)),act:{x:number;y:number}[]=[]
 for(let j=0;j<na;j++)for(let i=0;i<na;i++){const x=7+i*(N-14)/(na-1),y=7+j*(N-14)/(na-1);if((x-31.5)**2+(y-31.5)**2<29**2)act.push({x,y})}
 const lenslets:{x:number;y:number}[]=[]
 for(let j=0;j<ns;j++)for(let i=0;i<ns;i++){const x=5+i*(N-10)/(ns-1),y=5+j*(N-10)/(ns-1);if((x-31.5)**2+(y-31.5)**2<29**2)lenslets.push({x,y})}
 const slopes=new Float32Array(lenslets.length*2)
 for(let i=0;i<lenslets.length;i++){const p=lenslets[i];slopes[2*i]=(sample(phase,p.x+1,p.y)-sample(phase,p.x-1,p.y))/2;slopes[2*i+1]=(sample(phase,p.x,p.y+1)-sample(phase,p.x,p.y-1))/2}
 const sigma=N/na*.62,inf=(a:number,x:number,y:number)=>influence(x,y,act[a].x,act[a].y,sigma),m=act.length,rows=lenslets.length*2,interaction=new Float64Array(rows*m),target=new Float64Array(rows)
 for(let i=0;i<lenslets.length;i++){const p=lenslets[i];target[2*i]=-slopes[2*i];target[2*i+1]=-slopes[2*i+1];for(let a=0;a<m;a++){interaction[(2*i)*m+a]=(inf(a,p.x+0.5,p.y)-inf(a,p.x-0.5,p.y));interaction[(2*i+1)*m+a]=(inf(a,p.x,p.y+0.5)-inf(a,p.x,p.y-0.5))}}
 const normal=new Float64Array(m*m),rhs=new Float64Array(m),lambda=.04
 for(let a=0;a<m;a++){for(let row=0;row<rows;row++){const v=interaction[row*m+a];rhs[a]+=v*target[row]}for(let b=0;b<=a;b++){let v=0;for(let row=0;row<rows;row++)v+=interaction[row*m+a]*interaction[row*m+b];normal[a*m+b]=v;normal[b*m+a]=v}normal[a*m+a]+=lambda}
 const commands=new Float32Array(m),diag=new Float64Array(m)
 for(let a=0;a<m;a++)diag[a]=normal[a*m+a]
 // Coordinate descent on (A^T A + lambda I)u = A^T(-s).
 for(let iteration=0;iteration<35;iteration++)for(let a=0;a<m;a++){let residual=rhs[a];for(let b=0;b<m;b++)if(b!==a)residual-=normal[a*m+b]*commands[b];commands[a]=residual/diag[a]}
 const mirror=new Float32Array(N*N),corrected=new Float32Array(N*N)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let value=0;for(let a=0;a<m;a++)value+=commands[a]*inf(a,x,y);mirror[y*N+x]=value;corrected[y*N+x]=phase[y*N+x]+value}
 removePistonAndTipTilt(corrected,N)
 return{corrected,mirror,slopes,commands,interactionMatrix:Float32Array.from(interaction),interactionRows:rows,interactionCols:m}
}