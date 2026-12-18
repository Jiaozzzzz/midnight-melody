import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, mix, TAU } from '../math'
export type V = [number,number,number]
export type Brush=number|string|T.Material
export type Ctx=CanvasRenderingContext2D
const palette=new Map<string,T.Material>()
export function surface(color:number|string,roughness=.63,metalness=.03){
  const id='s'+color+':'+roughness+':'+metalness
  let m=palette.get(id)
  if(!m){m=new T.MeshStandardMaterial({color,roughness,metalness});palette.set(id,m)}
  return m as T.MeshStandardMaterial
}
export function glow(color:number|string, strength=1) {
  const id='e'+color+':'+strength
  let m=palette.get(id)
  if(!m){m=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(strength)});palette.set(id,m)}
  return m as T.MeshBasicMaterial
}

export function canvas(w:number,h:number,paint:(c:Ctx)=>void) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  const c=el.getContext('2d')!
  paint(c)
  return el
}
export function texture(source:HTMLCanvasElement, repeat=false){
  const t=new T.CanvasTexture(source)
  t.colorSpace=T.SRGBColorSpace
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
export function place<O extends T.Object3D>(o:O,parent:T.Object3D,x=0,y=0,z=0) {
  o.position.set(x,y,z)
  parent.add(o)
  return o
}
export function group(parent:T.Object3D,x=0,y=0,z=0) {
  return place(new T.Group(),parent,x,y,z)
}
export function mesh(parent:T.Object3D,g:T.BufferGeometry,m:Brush,x=0,y=0,z=0){
  return place(new T.Mesh(g,typeof m==='object'?m:surface(m)),parent,x,y,z)
}
// Instance draws use a different vertex program from the plain meshes
// sharing their paint. Give the whole batch its own material, once.
export function repeats(part:T.Mesh,count:number){
  part.updateMatrix()
  const paint=part.material
  const material=Array.isArray(paint)?paint.map(m=>m.clone()):paint.clone()
  const geometry=new T.BufferGeometry().copy(part.geometry).applyMatrix4(part.matrix)
  const batch=new T.InstancedMesh(geometry,material,count)
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return batch
}
const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry(), sphere=new T.SphereGeometry(1,18,12)
const ballGeo=new T.SphereGeometry(1,10,7)
// Compute each bevel on a unit grid before applying the real extents.
// Working in metres first can invert the corner normals on thin parts
// (a 19 cm taxi beacon lost half its height). Keep shared indices, too.
function bevel(w:number,h:number,d:number,n:number,r:number){
  const steps=2*n+1,center=.5/steps
  const g=new T.BoxGeometry(1,1,1,steps,steps,steps)
  const p=g.getAttribute('position'),normal=g.getAttribute('normal')
  r=Math.min(r,w*.5,h*.5,d*.5)
  const v=new T.Vector3()
  const arc=(f:number)=>Math.sign(f)*Math.max(0,Math.abs(f)-center-1e-7)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    v.set(arc(x),arc(y),arc(z)).normalize()
    normal.setXYZ(i,v.x,v.y,v.z)
    p.setXYZ(i,(w*.5-r)*Math.sign(x)+v.x*r,(h*.5-r)*Math.sign(y)+v.y*r,(d*.5-r)*Math.sign(z)+v.z*r)
  }
  return g
}
export function box(parent:T.Object3D,m:Brush,x:number,y:number,z:number,w:number,h:number,d:number,r=0,n=1) {
  const o=mesh(parent,r?bevel(w,h,d,n,r):cube,m,x,y,z)
  if(!r)o.scale.set(w,h,d)
  return o
}
export function oval(parent:T.Object3D,m:Brush,x:number,y:number,z:number,w:number,h:number,d:number,coarse=false){
  const o=mesh(parent,coarse?ballGeo:sphere,m,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function cyl(parent:T.Object3D,m:Brush,x:number,y:number,z:number,r:number,h:number,n=18,base=r){
  return mesh(parent,new T.CylinderGeometry(r,base,h,n),m,x,y,z)
}
export function ring(parent:T.Object3D,m:Brush,x:number,y:number,z:number,r:number,t:number,n=24) {
  return mesh(parent,new T.TorusGeometry(r,t,6,n),m,x,y,z)
}
export function sheet(parent:T.Object3D,m:Brush,x:number,y:number,z:number,w:number,h:number,angle=0){
  const o=mesh(parent,plane,m,x,y,z)
  o.scale.set(w,h,1)
  o.rotation.y=angle
  return o
}
export function line(parent:T.Object3D,m:Brush,p:V[],r:number,segments=p.length*3,n=6) {
  const points=p.map(v=>new T.Vector3(...v))
  const c= p.length>2 ? new T.CatmullRomCurve3(points):new T.LineCurve3(...points as [T.Vector3,T.Vector3])
  return mesh(parent,new T.TubeGeometry(c,segments,r,n,false),m)
}
export function patch(n:number,k:number,fn:(u:number,v:number)=>number[],reverse=false,seam=false) {
  const pos:number[]=[],uv:number[]=[],tri:number[]=[],colors:number[]=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/k
    const [x,y,z,s=u,t=v,r,g,b]=fn(u,v)
    pos.push(x,y,z);uv.push(s,t)
    if(r!=null)colors.push(r,g,b)
    const a=i+j*(n+1)
    if(j<k&&i<n){
      const c=a+n+1
      if(reverse)tri.push(a,c,a+1,c,c+1,a+1)
      else tri.push(a,a+1,c,c,a+1,c+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  if(seam){
    const normals=geo.getAttribute('normal') as T.BufferAttribute
    for(let i=0;i<=k;i++){
      const a=i*(n+1),b=a+n
      const v=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize()
      normals.setXYZ(a,v.x,v.y,v.z);normals.setXYZ(b,v.x,v.y,v.z)
    }
  }
  return geo
}

// Horizontal cross-sections, from bottom to top: height, radii, and optional depth offset.
export type Section=[number,number,number,number?]
export function lathe(parent:T.Object3D,m:Brush,points:Section[],n=24,folds=0,strength=0) {
  const y0=points[0][0], total=points[points.length-1][0]-y0
  return mesh(parent,patch(n,points.length-1,(u,v)=>{
    const [y,w,d,z=0]=points[Math.round(v*(points.length-1))]
    const a=u*TAU, f=1+strength*Math.cos(a*folds)
    return [Math.sin(a)*w*f,y,z+Math.cos(a)*d*f,u,(y-y0)/(total||1)]
  },false,true),m)
}
export type Knot=[number,number,number,number,number?]
// Sweep a tapered elliptical section along a Catmull-Rom spline. The axis hints at the wide direction.
export function lock(parent:T.Object3D,m:Brush,p:Knot[],axis:V=[1,0,0],n=10,steps=p.length*3){
  const center=new T.CatmullRomCurve3(p.map(v=>new T.Vector3(v[0],v[1],v[2])))
  const a=new T.Vector3(...axis).normalize(),x=new T.Vector3(),z=new T.Vector3()
  const geo=patch(n,steps,(u,v)=>{
    const i=clamp(v*(p.length-1),0,p.length-1),k=Math.min(Math.floor(i),p.length-2)
    const w=mix(p[k][3],p[k+1][3],i-k)
    const d=mix(p[k][4]??p[k][3],p[k+1][4]??p[k+1][3],i-k)
    const pos=center.getPoint(v),tan=center.getTangent(v)
    z.crossVectors(a,tan).normalize()
    x.crossVectors(tan,z).normalize()
    pos.addScaledVector(z,d*Math.cos(u*TAU)).addScaledVector(x,w*Math.sin(u*TAU))
    return [pos.x,pos.y,pos.z,u,v]
  },false,true)
  return mesh(parent,geo,m)
}

const colored=new Map<string,T.Material>()
function bucket(mat:T.Material){
  if((mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshBasicMaterial)&&!mat.map&&!mat.transparent&&!mat.vertexColors && mat.side===T.FrontSide && !mat.userData.unique){
    const key= mat instanceof T.MeshBasicMaterial ? 'flat' : 's'+mat.roughness+':'+mat.metalness+':'+mat.emissive.getHex()
    if(!colored.has(key)){
      const variant=mat.clone()
      variant.color.set(0xffffff)
      variant.vertexColors=true
      colored.set(key,variant)
    }
    return colored.get(key)!
  }
  return mat
}
// Bake rigid details into one indexed draw per surface. Keep named joints and moving parts untouched.
type FinishBatch=(g:T.BufferGeometry,material:T.Material)=>T.Material|undefined
export function bake(parent:T.Object3D,deep=false,finish?:FinishBatch){
  const groups=new Map<T.Material,T.Mesh[]>()
  for(const m of parent.children){
    if(!(m instanceof T.Mesh)||m instanceof T.InstancedMesh || m.userData.dynamic){
      if(deep&&m instanceof T.Group)bake(m,true,finish)
      continue
    }
    const key=bucket(m.material)
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(m)
  }
  for(const [mat,objects] of groups){
    if(objects.length===1)continue
    const chunks:T.BufferGeometry[]=[]
    for(const o of objects) {
      o.updateMatrix()
      // A CylinderGeometry/TubeGeometry clone builds another complete
      // primitive before copying over it. Only the raw attributes are needed.
      const g=new T.BufferGeometry().copy(o.geometry).applyMatrix4(o.matrix)
      const count=g.getAttribute('position').count
      if(!g.index)g.setIndex(Array.from({length:count},(_,i)=>i))
      if(mat!==o.material){
        const attr=new T.BufferAttribute(new Float32Array(count*3),3)
        const c=(o.material as T.MeshStandardMaterial).color
        for(let i=0;i<count;i++)attr.setXYZ(i,c.r,c.g,c.b)
        g.setAttribute('color',attr)
      }
      chunks.push(g)
      parent.remove(o)
    }
    const merged=mergeGeometries(chunks,false)
    mesh(parent,merged,finish?.(merged,mat)??mat)
    for(const g of chunks)g.dispose()
  }
  return parent
}
let shadowMat:T.MeshBasicMaterial
export function shadow(parent:T.Object3D,w:number,d:number,alpha=.75) {
  shadowMat??=new T.MeshBasicMaterial({color:0x130d26,map:texture(canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,4,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.38,'#ffffffbf');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })),transparent:true,depthWrite:false})
  const mat=shadowMat.clone()
  mat.opacity=alpha
  const o=sheet(parent,mat,0,.021,0,w,d)
  o.rotation.x=-Math.PI/2
  return o
}
