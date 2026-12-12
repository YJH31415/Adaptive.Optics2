import {useEffect,useRef} from 'react'
import * as THREE from 'three'
type Props={values:Float32Array;size:number;title:string;mirror?:boolean}
export default function Scene3D({values,size,title,mirror=false}:Props){
 const host=useRef<HTMLDivElement>(null),meshRef=useRef<THREE.Mesh|null>(null),rendererRef=useRef<THREE.WebGLRenderer|null>(null),sceneRef=useRef<THREE.Scene|null>(null),cameraRef=useRef<THREE.PerspectiveCamera|null>(null)
 useEffect(()=>{
  const el=host.current;if(!el)return
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch{el.textContent='WebGL을 사용할 수 없습니다.';return}
  rendererRef.current=renderer;renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setClearColor(0x000000,0);el.replaceChildren(renderer.domElement)
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,100)
  camera.position.set(0,-2.65,3.15);camera.lookAt(0,0,0)
  const geometry=new THREE.PlaneGeometry(2.2,2.2,size-1,size-1)
  const material=new THREE.MeshStandardMaterial({color:mirror?0x55b6cf:0x7899ed,roughness:mirror?.38:.62,metalness:mirror?.28:.08,side:THREE.DoubleSide})
  const mesh=new THREE.Mesh(geometry,material);mesh.rotation.x=-.42;scene.add(mesh)
  const grid=new THREE.GridHelper(2.5,16,0x35445e,0x202d42);grid.position.z=-.16;scene.add(grid)
  scene.add(new THREE.AmbientLight(0xffffff,1.25))
  const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-2,-2,4);scene.add(key)
  const fill=new THREE.DirectionalLight(mirror?0x76dfff:0x9cbaff,.8);fill.position.set(2,2,2);scene.add(fill)
  meshRef.current=mesh;sceneRef.current=scene;cameraRef.current=camera
  const render=()=>renderer.render(scene,camera)
  const resize=()=>{const w=Math.max(el.clientWidth,1),h=Math.max(el.clientHeight,1);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);render()}
  resize()
  let dragging=false,lastX=0,lastY=0
  const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;lastY=e.clientY;el.setPointerCapture?.(e.pointerId)}
  const up=()=>{dragging=false}
  const move=(e:PointerEvent)=>{if(!dragging)return;mesh.rotation.z+=(e.clientX-lastX)*.006;mesh.rotation.x=Math.max(-1.15,Math.min(.35,mesh.rotation.x+(e.clientY-lastY)*.004));lastX=e.clientX;lastY=e.clientY;render()}
  const wheel=(e:WheelEvent)=>{e.preventDefault();camera.position.multiplyScalar(e.deltaY>0?1.09:.92);const distance=camera.position.length();if(distance<2)camera.position.setLength(2);if(distance>7)camera.position.setLength(7);camera.lookAt(0,0,0);render()}
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('wheel',wheel,{passive:false});window.addEventListener('pointerup',up)
  const observer=new ResizeObserver(resize);observer.observe(el)
  return()=>{observer.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('wheel',wheel);window.removeEventListener('pointerup',up);geometry.dispose();material.dispose();renderer.dispose();meshRef.current=null;rendererRef.current=null;sceneRef.current=null;cameraRef.current=null}
 },[size,mirror])
 useEffect(()=>{const mesh=meshRef.current,renderer=rendererRef.current,scene=sceneRef.current,camera=cameraRef.current;if(!mesh||!renderer||!scene||!camera)return
  const geometry=mesh.geometry,pos=geometry.attributes.position as THREE.BufferAttribute
  let max=1e-6;for(const v of values)max=Math.max(max,Math.abs(v))
  for(let i=0;i<pos.count;i++)pos.setZ(i,(values[i]/max)*.48)
  pos.needsUpdate=true;geometry.computeVertexNormals();renderer.render(scene,camera)
 },[values])
 return <section className="panel"><div className="panel-heading"><h3>{title}</h3><span>드래그: 회전 · 휠: 확대/축소</span></div><div ref={host} className="scene-host"/></section>
}
