import * as T from 'three'
import {clamp,span} from '../math'
import type {Run} from '../run'
import {canvas,shadow,texture} from './model'
import {sides,type Motion,type Bones} from './stride'

// A soft roll changes its contact point from toe to fringe, then to
// hair, back and heel. Retain the support vertices of each moving part
// once, instead of bounding the full animated mesh every frame.
export class Footprint {
  private mesh:T.SkinnedMesh
  private probes:Uint16Array
  private tmp=new T.Vector3()

  constructor(private model:T.Object3D){
    const skinned=this.mesh=model.getObjectByName('MelodyOriginal') as T.SkinnedMesh
    const {position:p,skinIndex:j}=skinned.geometry.attributes
    const width=12,n=skinned.skeleton.bones.length*width
    const indices=new Int32Array(n).fill(-1)
    const length=new Float32Array(n).fill(-Infinity)
    for(let axis=0;axis<width;axis++){
      const angle=Math.PI*2*axis/width
      const y=Math.cos(angle),z=Math.sin(angle)
      for(let i=0;i<p.count;i++){
        const k=j.getX(i)*width+axis
        const distance=y*p.getY(i)+z*p.getZ(i)
        if(distance>length[k]){
          indices[k]=i
          length[k]=distance
        }
      }
    }
    this.probes=Uint16Array.from(new Set(indices.filter(i=>i>=0)))
  }
  lowest(){
    const m=this.mesh,raw=m.geometry.attributes.position
    this.model.updateMatrixWorld(true)
    let floor=Infinity
    for(const i of this.probes){
      this.tmp.fromBufferAttribute(raw,i)
      m.applyBoneTransform(i,this.tmp)
      floor=Math.min(floor,this.tmp.y)
    }
    return floor
  }
}

// A broad ambient shadow gives weight to the full silhouette. Each shoe
// adds a tighter contact which follows the sole, not the running speed.
export class Footlights {
  readonly root=new T.Group()
  readonly marks=[new T.Vector3(),new T.Vector3()]
  private shade=shadow(this.root,1.82,1.04,.81)
  private palm=shadow(this.root,.42,.31)
  private prints=[shadow(this.root,.44,.73),shadow(this.root,.44,.73)]
  private softMap=(this.prints[0].material as T.MeshBasicMaterial).map
  private contactMap=texture(canvas(160,256,c=>{
    // A wide penumbra and a much tighter line right under the outsole.
    c.fillStyle='#fff'
    c.beginPath()
    c.roundRect(43,56,74,144,32)
    c.globalAlpha=.86;c.filter='blur(13px)';c.fill()
    c.globalAlpha=.83;c.filter='blur(4px)';c.fill()
  }))
  private heel=new T.Vector3()
  private toe=new T.Vector3()
  update(b:Bones,g:Run,m:Motion,z:number,soft:boolean,incline:number){
    const air=g.y-g.ground
    // A seamless studio sweep has no raised rail to clear. Put the
    // contact where the rubber touches the floor, not across the welt.
    const sit=m.spill.sit
    const centre=z+.151*sit
    const pitch=incline-Math.PI/2
    if(this.shade.rotation.x!==pitch)for(const mark of this.root.children)mark.rotation.x=pitch
    this.shade.position.set(g.x,soft?-.008:.025+g.floorAt(centre),centre)
    this.palm.visible=sit>.33
    if(this.palm.visible){
      const k=m.rose?'_l':'_r'
      const finger=b['fingers'+k].localToWorld(this.heel.set(m.rose?.009:-.009,0,0))
      const floor=g.floorAt(finger.z)
      this.palm.position.set(finger.x,floor+.009,finger.z)
      ;(this.palm.material as T.MeshBasicMaterial).opacity=.76*span(.227,.036,finger.y-floor)
    }
    this.shade.scale.set(soft?2.09:1.82+.09*air,soft?1.49:1.1+.18*air+sit*.702,1)
    ;(this.shade.material as T.MeshBasicMaterial).opacity=soft?.58:.81/(1+air*.65)
    for(let i=0;i<2;i++){
      const print=this.prints[i],mark=this.marks[i]
      if(air>.59||m.board>.4||m.tuck>.53){
        print.visible=false
        continue
      }
      const k=sides[i]
      const a=b['ankle'+k].localToWorld(this.heel.set(0,-.097,-.035))
      const c=b['toe'+k].localToWorld(this.toe.set(0,-.031,.031))
      const h=Math.max(0,Math.min(a.y-g.floorAt(a.z),c.y-g.floorAt(c.z)))
      mark.lerpVectors(a,c,clamp(.5+(a.y-c.y)*2,.03,.97))
      print.visible=h<.4
      if(!print.visible)continue
      print.position.set(mark.x,soft?-.004:g.floorAt(mark.z)+.029-.021*sit,mark.z)
      if(soft&&m.rose){
        print.position.x+=(c.x-a.x)*.118
        print.position.z+=(c.z-a.z)*.118
      }
      print.rotation.z=Math.atan2(c.x-a.x,c.z-a.z)
      print.scale.set(soft?.574:.429+.44*h,soft?.894:.678+.11*h-.269*sit,1)
      const shadow=print.material as T.MeshBasicMaterial
      shadow.map=soft?this.contactMap:this.softMap
      shadow.opacity=.92*span(.344,.009,h)*(1-m.tuck)
    }
  }
}
