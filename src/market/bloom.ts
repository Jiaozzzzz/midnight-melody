import * as T from 'three'
import {clamp,mix,span} from '../math'

// In sculpture space: distance from the centre of the bore to the stem
// of the two shoulders. The little central socket lies inside the flower.
const radius=.353
const pin=new T.Vector3(-.23635,.47,-.034)

// Unroll each *actual* half of the shank along the same stalk. With a
// changing curvature k, integrate the tangent from the shoulder to the
// bottom of the bore. Both ends meet for every value of k, including the
// straight limit. The last frame is the original remounted vertex buffer.
class Shank {
  readonly geometry:T.BufferGeometry
  private rest:T.BufferGeometry
  private polar:Float32Array
  private closed=false
  constructor(private mesh:T.Mesh){
    this.rest=mesh.geometry
    this.geometry=mesh.geometry=mesh.geometry.clone()
    mesh.frustumCulled=false
    const p=this.rest.attributes.position
    this.polar=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i)
      this.polar[3*i]=Math.atan2(x,y)/Math.PI
      this.polar[3*i+1]=Math.hypot(x,y)-radius
      this.polar[3*i+2]=p.getZ(i)
    }
  }
  bend(t:number,metres:number){
    const grow=span(2.36,3.12,t)
    this.mesh.visible=grow>0
    if(!this.mesh.visible)return
    const fold=span(2.93,5.08,t)
    if(this.closed&&fold===1)return
    const {position:p,normal:n}=this.geometry.attributes
    const rest=this.rest.attributes
    this.closed=fold===1
    if(this.closed){
      p.array.set(rest.position.array)
      n.array.set(rest.normal.array)
    }else{
      const angle=Math.max(.0001,Math.PI*fold)
      const r=mix(.248/metres,Math.PI*radius,fold)/angle
      const edge=angle*.5,ox=r*Math.cos(edge),oy=r*Math.sin(edge)
      const detail=span(3.41,4.95,t)
      const expand=span(2.97,4.29,t)
      const weight=grow*mix(.547,1,expand)
      for(let i=0;i<p.count;i++){
        const a=this.polar[i*3],u=Math.abs(a),z=this.polar[i*3+2]
        const theta=edge-angle*u
        // Tight pressed wire at the start; the thorn, leaf veins and
        // empty prongs spread out as the opening becomes a circle.
        const rho=this.polar[i*3+1]
        const thick=mix(clamp(rho-.049*span(.52,.22,u),-.026,.026),rho,detail)
        const bulk=r+weight*thick
        const depth=weight*mix(clamp(z,-.021,.021),z,detail)
        p.setXYZ(i,Math.sign(a)*(bulk*Math.cos(theta)-ox),radius+bulk*Math.sin(theta)-oy,depth)
        // Rotate the imported normals with the local tangent. Rebuilding
        // them from triangles would put hard edges along the UV seams.
        const bend=Math.sign(a)*(angle-Math.PI)*(.5-u)
        const co=Math.cos(bend),si=Math.sin(bend)
        const x=rest.normal.getX(i),y=rest.normal.getY(i)
        n.setXY(i,co*x-si*y,si*x+co*y)
      }
    }
    p.needsUpdate=n.needsUpdate=true
  }
}

// Unfurl from the centre, starting with the darker inside whorl. Treat
// the enamel petals as folds, not a flat billboard scaling up over a cut.
class Petals {
  readonly geometry:T.BufferGeometry
  private rest:T.BufferGeometry
  private buds:Float32Array
  private full=false
  constructor(private mesh:T.Mesh){
    this.rest=mesh.geometry
    this.geometry=mesh.geometry=mesh.geometry.clone()
    mesh.frustumCulled=false
    const p=this.rest.attributes.position
    this.buds=new Float32Array(p.count)
    for(let i=0;i<p.count;i++)this.buds[i]=Math.min(1,Math.hypot(p.getX(i),p.getZ(i)+.018)/.166)
  }
  open(t:number){
    this.mesh.visible=t>3.01
    if(!this.mesh.visible||this.full&&t>=4.97)return
    this.full=t>=4.97
    const {position:p,normal:n}=this.geometry.attributes
    const {position:q,normal:m}=this.rest.attributes
    if(this.full){
      p.array.set(q.array)
      n.array.set(m.array)
    }else for(let i=0;i<p.count;i++){
      const v=this.buds[i]
      const s=span(3.01+.155*v,4.4+.57*v,t)
      const r=s*(.75+.25*s)
      const theta=(1-s)*(.62+.87*v)
      const x=q.getX(i),z=q.getZ(i)+.018
      const co=Math.cos(theta),si=Math.sin(theta)
      const base=.364+.018*v
      p.setXYZ(i,r*(co*x+si*z),mix(base,q.getY(i),s),-.018+r*(co*z-si*x))
      n.setXYZ(i,co*m.getX(i)+si*m.getZ(i),m.getY(i),co*m.getZ(i)-si*m.getX(i))
    }
    p.needsUpdate=n.needsUpdate=true
  }
}

export class Bloom {
  readonly root=new T.Group()
  private shank:Shank
  private petals:Petals
  private gem:T.Mesh
  private size:number
  private k:number
  constructor(model:T.Group){
    const ring=model.clone()
    this.root.add(ring)
    const band=ring.getObjectByName('Band') as T.Mesh
    this.size=band.scale.x
    this.k=ring.scale.x*this.size
    this.shank=new Shank(band)
    this.petals=new Petals(ring.getObjectByName('BlueRose') as T.Mesh)
    this.gem=ring.getObjectByName('Diamond') as T.Mesh
  }
  // Bore centre relative to the point where the held flower meets its stem.
  get shoulder(){return radius*this.k}
  pose(t:number,size:number){
    this.shank.bend(t,this.k*size)
    this.petals.open(t)
    const f=span(4.78,5.32,t)
    const gem=this.gem
    gem.visible=f>0
    if(gem.visible){
      gem.scale.setScalar(this.size*f)
      gem.position.copy(pin).multiplyScalar(this.size*(1-f))
      gem.position.y+=.058*this.size*Math.sin(f*Math.PI)
    }
  }
  dispose(){
    this.shank.geometry.dispose()
    this.petals.geometry.dispose()
  }
}
