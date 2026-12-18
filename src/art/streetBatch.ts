import * as T from 'three'
import {bake} from './model'

// One simulation clock for material effects across all recycled blocks.
export const streetTime={value:0}

// Three keeps the last vertex layout on the material. Alternating the
// street's packed RGBA and the actors' RGB on one material re-creates the
// program parameters and cache key many times per frame. Share one paint
// per layout instead; the vertex data and shader programs are unchanged.
const packed=new WeakMap<T.Material,T.Material>()

// Run this ONLY on the result of a merge. A single unmerged lantern
// can still share its template with later blocks and must stay Float32.
// Full-precision positions keep glass, doorframes and lettering separated.
function pack(g:T.BufferGeometry,m:T.Material){
  const basic=m instanceof T.MeshBasicMaterial
  if(!basic&&!(m instanceof T.MeshStandardMaterial))return
  const normal=g.getAttribute('normal')
  if(basic)g.deleteAttribute('normal')
  else if(normal?.array instanceof Float32Array){
    // Native four-lane formats avoid expanding 3-byte normals / 6-byte
    // half colours in ANGLE for each indexed slice. The shader reads XYZ.
    const data=new Int8Array(normal.count*4)
    for(let i=0;i<normal.count;i++){
      for(let k=0;k<3;k++)data[i*4+k]=Math.round(normal.array[i*3+k]*127)
    }
    g.setAttribute('normal',new T.BufferAttribute(data,4,true))
  }
  if(!m.map)g.deleteAttribute('uv')
  const color=g.getAttribute('color')
  if(color?.itemSize===3&&color.array instanceof Float32Array){
    const data=new Uint16Array(color.count*4)
    const opaque=T.DataUtils.toHalfFloat(1)
    for(let i=0;i<color.count;i++){
      for(let k=0;k<3;k++)data[i*4+k]=T.DataUtils.toHalfFloat(color.array[i*3+k])
      data[i*4+3]=opaque
    }
    g.setAttribute('color',new T.Float16BufferAttribute(data,4))
  }
  const uv=g.getAttribute('uv')
  if(uv?.array instanceof Float32Array){
    const data=new Uint16Array(uv.array.length)
    for(let i=0;i<data.length;i++)data[i]=Math.round(uv.array[i]*65535)
    g.setAttribute('uv',new T.BufferAttribute(data,2,true))
  }
  if(m.vertexColors&&g.getAttribute('color')?.itemSize===4){
    let variant=packed.get(m)
    if(!variant)packed.set(m,variant=m.clone())
    return variant
  }
}

// Opaque rows are large enough that sending both backs of every market
// counter to the GPU is costly. Classify once against conservative boxes
// containing the road cameras. Keep the complete mesh for the orbit,
// close-ups and flying. No index uploads, new materials or extra draws.
const ranges=new WeakMap<T.BufferGeometry,number[]>()
const eyes=[-24,12,32,66]
function sortFronts(g:T.BufferGeometry){
  const pos=g.getAttribute('position'),index=g.index!
  const a=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3()
  const groups=Array.from({length:eyes.length+2},()=>[] as number[])
  for(let i=0;i<index.count;i+=3){
    const u=index.getX(i),v=index.getX(i+1),w=index.getX(i+2)
    a.fromBufferAttribute(pos,u)
    ab.fromBufferAttribute(pos,v).sub(a)
    ac.fromBufferAttribute(pos,w).sub(a)
    const n=ab.cross(ac)
    // A front face needs dot(eye - a, n) >= 0. Bound the maximum
    // over |x| <= 4, |y| <= 9, z >= each threshold, with a small margin.
    const limit=4*Math.abs(n.x)-n.dot(a)+.02*n.length()
    let k=eyes.length
    if(n.z<=0){
      while(k>0&&limit+9*Math.abs(n.y)+n.z*eyes[k-1]<0)k--
      // Keep low undersides at the opposite end of the buffer. The
      // mirror sees them, but the camera above the road does not.
      if(k===eyes.length&&n.y<0&&limit+n.y*2.6-24*n.z<0)k++
    }
    groups[k].push(u,v,w)
  }
  let count=0
  const end=groups.map(group=>{
    index.array.set(group,count)
    count+=group.length
    return count
  })
  ranges.set(g,end)
}

export function bakeRow(row:T.Group){
  bakeStreet(row)
  for(const m of row.children){
    if(m instanceof T.Mesh&&m.material instanceof T.MeshStandardMaterial&&
        m.material.side===T.FrontSide&&!m.material.transparent&&m.geometry.index?.count>6000)sortFronts(m.geometry)
  }
}

// A row has only a Z translation. Re-evaluate the range immediately
// before the draw, as both lenses and several instances share one buffer.
export function streetInstance(model:T.Group){
  const copy=model.clone()
  for(const m of copy.children){
    if(!(m instanceof T.Mesh))continue
    const end=ranges.get(m.geometry)
    if(!end)continue
    m.onBeforeRender=(_gl,_scene,camera,g)=>{
      const {x,y}=camera.position
      const z=camera.position.z-m.matrixWorld.elements[14]
      let first=0
      if(Math.abs(x)<=4&&Math.abs(y)<=9){
        for(let j=0;j<eyes.length&&z>=eyes[j];j++)first=end[j]
      }
      const last=y>=2.6&&Math.abs(x)<=4&&z>=-24?end[eyes.length]:g.index!.count
      g.setDrawRange(first,last-first)
    }
  }
  return copy
}

export function bakeStreet(group:T.Group){
  bake(group,false,pack)
  return group
}
