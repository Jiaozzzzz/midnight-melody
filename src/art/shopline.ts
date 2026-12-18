import * as T from 'three'
import {blockLength} from '../route'
import {group,mesh} from './model'
import type {Atlas} from './signs'
import {glass,windowUV} from './shopfront'
import {tenant} from './addresses'

type Bounds=[x:number,y:number,z:number,width:number,height:number,turn?:number]
interface Face {
  // Left/top, right/top, left/bottom, right/bottom, in template space.
  corners:Float32Array
  getUV:(block:number)=>ArrayLike<number>
}

function plane(getUV:Face['getUV'],[x,y,z,w,h,r=0]:Bounds):Face{
  const dx=w*.5*Math.cos(r),dz=w*.5*Math.sin(r)
  return {getUV,corners:new Float32Array([
    x-dx,y+h*.5,z+dz, x+dx,y+h*.5,z-dz,
    x-dx,y-h*.5,z+dz, x+dx,y-h*.5,z-dz
  ])}
}

// A building template keeps the attachment points, not a baked copy
// of one particular tenant. Never choose a new shop in front of a player.
export class Shopline {
  readonly boards:Face[]=[]
  readonly street:Face[]=[]
  readonly panes:Face[]=[]
  readonly roofs:Face[]=[]
  constructor(private signs:Atlas,private estate:Atlas){}
  board(type:'h'|'v'|'f',roll:number,...bounds:Bounds){
    this.boards.push(plane(block=>this.signs.uv(type+tenant(block,roll)),bounds))
  }
  picture(code:(block:number)=>string,...bounds:Bounds){
    this.street.push(plane(block=>this.estate.uv(code(block)),bounds))
  }
  skyline(code:(block:number)=>string,...bounds:Bounds){
    this.roofs.push(plane(block=>this.estate.uv(code(block)),bounds))
  }
  window(roll:number,...bounds:Bounds){
    this.panes.push(plane(block=>windowUV[tenant(block,roll)],bounds))
  }
}

class Ribbon {
  private node:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
  private positions:T.BufferAttribute
  private uvs:T.BufferAttribute
  count=0
  constructor(root:T.Group,material:T.MeshBasicMaterial,capacity:number,layer:number){
    const g=new T.BufferGeometry()
    this.positions=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage)
    this.uvs=new T.BufferAttribute(new Float32Array(capacity*8),2).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',this.positions)
    g.setAttribute('uv',this.uvs)
    const indices=[]
    for(let i=0;i<capacity*4;i+=4)indices.push(i,i+2,i+1,i+2,i+3,i+1)
    g.setIndex(indices)
    this.node=mesh(root,g,material) as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
    this.node.layers.set(layer)
    // Opaque glass and signage are cheap depth coverage in front of the
    // physically shaded shop walls. No second depth-only pass.
    this.node.renderOrder=-1
    this.node.frustumCulled=false
  }
  add(faces:Face[],block:number,z:number){
    const at=this.positions.array
    for(const {corners,getUV} of faces){
      const p=12*this.count
      at.set(corners,p)
      for(let i=p+2;i<p+12;i+=3)at[i]+=z
      this.uvs.array.set(getUV(block),8*this.count++)
    }
  }
  show(){
    const n=this.count
    this.node.visible=n>0
    if(!n)return
    this.node.geometry.setDrawRange(0,n*6)
    this.positions.needsUpdate=this.uvs.needsUpdate=true
    this.count=0
  }
}

type StreetSlot={root:T.Group;index:number;reflect?:boolean;line?:Shopline}

// Three materials shared by the entire visible street. Split the ribbons
// at the reflection cutoff so the far shops do not need a second draw.
export class Ledger {
  private root:T.Group
  private sheets:{key:'boards'|'street'|'panes';near:Ribbon;far:Ribbon}[]=[]
  private origin=0
  constructor(scene:T.Scene,signs:Atlas,estate:Atlas,plans:Shopline[],slots:number){
    this.root=group(scene)
    const materials={boards:signs.material,street:estate.material,panes:glass}
    for(const key of ['boards','street','panes'] as const){
      const n=slots*Math.max(...plans.map(p=>p[key].length+(key==='street'?p.roofs.length:0)))
      const material=materials[key]
      this.sheets.push({key,near:new Ribbon(this.root,material,n,0),far:new Ribbon(this.root,material,n,1)})
    }
  }
  update(distance:number,dirty:boolean,slots:StreetSlot[],sky:boolean,shift:number){
    if(dirty){
      this.origin=Math.floor(distance/blockLength)
      for(const {key,near,far} of this.sheets){
        for(const s of slots)if(s.root.visible&&s.line){
          const band=s.reflect?near:far
          const z=(this.origin-s.index)*blockLength
          const address=s.index<0?s.index:s.index+shift
          band.add(s.line[key],address,z)
          if(sky&&key==='street')band.add(s.line.roofs,address,z)
        }
        near.show()
        far.show()
      }
    }
    this.root.position.z=distance-(this.origin+.5)*blockLength
  }
}
