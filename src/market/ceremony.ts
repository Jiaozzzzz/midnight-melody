import * as T from 'three'
import {Dance} from '../art/dance'
import type {Chime} from '../audio/sound'
import {ringSeat} from '../art/jewel'
import {Wardrobe} from '../art/wardrobe'
import {Run} from '../run'
import {mix,span} from '../math'
import {Bloom} from './bloom'

type Player=T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>

// Do not clone the jet, flight mounts, currently worn ring or the gameplay
// state hanging from the live rig. Only the original mesh and its bones
// participate in the little performance. The atlas and geometry stay shared.
function cast(denim:T.Group){
  const model=new T.Group()
  const source=denim.getObjectByName('MelodyOriginal') as Player
  const actor=source.clone(false)
  const joints=source.skeleton.bones
  const bones=joints.map(j=>j.clone(false))
  for(let i=0;i<bones.length;i++){
    const parent=joints.indexOf(joints[i].parent as T.Bone)
    ;(parent===-1?model:bones[parent]).add(bones[i])
  }
  actor.material=source.material.clone()
  actor.bind(new T.Skeleton(bones,source.skeleton.boneInverses),source.bindMatrix)
  model.add(actor)
  return {actor,model}
}

// Maps +Z in the authored rose to +Y in the jeweller's frame. Keep the
// painted blue face pointing towards +Z. This half-turn is its own inverse.
const axis=new T.Quaternion(0,Math.SQRT1_2,Math.SQRT1_2,0)
const up=new T.Vector3(0,1,0)
// Once the stone reaches the three little claws, let her turn the finished
// piece in the window light before it flies across to her other hand.
const hold=1.16
export const ending=11.72+hold
export const chimes:readonly [number,Chime][]=[
  [.08,'rose'],[2.3,'ribbon'],[3.34,'curl'],[5.25,'setting'],[6.24+hold,'ribbon'],[9.12+hold,'promise']
]

export class Ceremony {
  readonly root=new T.Group()
  readonly camera=new T.PerspectiveCamera(28,1,.002,15)
  readonly ready:Promise<void>
  private still=new Run()
  private outfit=new Wardrobe()
  private actor:Player
  private model:T.Group
  private dance:Dance
  private flower=new T.Group()
  private head=new T.Group()
  private grip=new T.Group()
  private seat=ringSeat(true)
  private bloom:Bloom
  private rotation=new T.Quaternion()
  private angles=new T.Euler()
  private target=new T.Vector3()
  private destination=new T.Vector3()
  private gaze=new T.Vector3()
  private entry=new T.Vector3()

  constructor(denim:T.Group,ring:T.Group){
    const {actor,model}=cast(denim)
    this.actor=actor
    this.model=model
    this.dance=new Dance(model)
    this.dance.motion.switchLook(true)
    this.bloom=new Bloom(ring)
    const b=this.dance.b
    this.root.add(model,this.flower,this.bloom.root)
    // Keep the original stem, satin and 11k petal vertices live. Move their
    // anchors out of the hand chain, initially at the exact same transform.
    this.grip.position.copy(b.rose.position)
    b.palm_r.add(this.grip)
    b.fingers_l.add(this.seat)
    this.flower.add(b.rose,this.head)
    this.head.add(b.corolla)
    b.corolla.position.setScalar(0)
    this.ready=this.outfit.fit(actor.material,1)
  }

  pose(t:number,dt:number,aspect:number){
    const {b,motion:m}=this.dance
    const present=span(.18,1.76,t)*span(3.51,2.09,t)
    const lift=span(1.46,2.89,t)
    const close=span(1.44,3.17,t)
    const open=span(3.06,5.45,t)
    const catchLight=span(5.18,6.42,t)*span(7.41,6.42,t)
    const after=t-hold
    const turn=span(5.66,7.64,after)
    const slide=span(7.67,9.15,after)
    const smile=span(9.68,11.43,after)

    m.t=t+.75-hold*span(4.2,6.57,t)
    m.gaze.set(-.54-.47*lift+1.41*turn-.49*smile,.21-.32*lift+.67*turn-.72*smile)
    m.scent=.61*span(0,.612,t)*span(1.33,.66,t)
    m.present=present
    m.release=span(1.28,1.96,t)
    m.lowerHand=span(2.31,3.78,t)
    m.slidingRing=.061*(1-slide)
    m.enamel=span(3.2,4.25,t)
    m.showRing=span(4.81,6.89+hold,t)
    this.model.rotation.y=-.254-.107*present+.057*smile
    this.dance.pose(dt)
    b.head.rotation.x+=.091*lift-.138*smile
    b.head.rotation.y+=-.163*lift+.337*turn-.14*smile
    b.head.rotation.z-=.135*smile
    this.outfit.stem=m.release<.2?b.rose:undefined
    this.outfit.update(this.still,m)
    this.model.updateMatrixWorld(true)

    const flower=this.flower
    this.grip.getWorldQuaternion(flower.quaternion).multiply(axis)
    this.grip.getWorldPosition(flower.position)
    flower.position.addScaledVector(this.target.copy(up).applyQuaternion(flower.quaternion),.156)
    const swing=.14*Math.sin(1.93*t)+.435*catchLight
    this.rotation.setFromEuler(this.angles.set(.187+.498*open+.177*catchLight,-.14+swing,.13-.237*open,'YXZ'))
    flower.quaternion.slerp(this.rotation,lift)
    flower.position.lerp(this.target.set(-.447,.836+.014*Math.sin(t*2.25),.541),lift)
    flower.position.y+=.213*lift*(1-lift)
    // The ribbon winds up first. The dark stem shortens into the two
    // strands of black metal that are now taking its exact line.
    const stem=Math.max(.00001,1-span(2.57,3.31,t))
    b.rose.position.set(0,-.156*stem,0)
    b.rose.quaternion.copy(axis)
    b.rose.scale.setScalar(stem)
    b.satin.rotation.z+=2.42*span(2.17,3.11,t)
    b.satin.scale.setScalar(Math.max(.001,1-span(2.24,3.03,t)))
    const fold=span(2.84,4.88,t)
    this.head.quaternion.setFromAxisAngle(up,-1.047*fold).multiply(axis)
    const spread=Math.max(.00001,(1-.36*fold)*(1-span(4.07,4.91,t)))
    this.head.scale.set(spread,spread,spread*(1-.64*fold))
    // The original bloom opens on the slant. Keep its off-axis centre
    // registered to the advancing enamel whorl while it folds inwards.
    const centre=span(2.66,4.18,t)
    this.target.set(-.011,.017,.023).multiply(this.head.scale).applyQuaternion(this.head.quaternion)
    this.head.position.set(.011,.023,.017).lerp(this.destination.set(0,.029,-.005),centre).sub(this.target)

    const ring=this.bloom.root
    const size=.108
    this.bloom.pose(t,size)
    ring.position.copy(flower.position)
    ring.position.addScaledVector(this.target.copy(up).applyQuaternion(flower.quaternion),-size*this.bloom.shoulder)
    ring.quaternion.copy(flower.quaternion)
    // Approach the fingertip along the bore, then follow the animated
    // phalanx to the seat. Halfway through the slide it is already real size.
    this.seat.getWorldPosition(this.destination)
    this.seat.getWorldQuaternion(this.rotation)
    this.entry.set(0,0,-1).applyQuaternion(this.rotation)
    this.target.copy(this.destination).addScaledVector(this.entry,.061*(1-slide))
    ring.position.lerp(this.target,turn)
    ring.position.y-=.826*turn*(1-turn)
    ring.position.z+=.335*turn*(1-turn)
    ring.quaternion.slerp(this.rotation,turn)
    ring.scale.setScalar(mix(size,this.seat.scale.x,span(5.88,7.579,after)))

    // A continuous dolly. Remain off the centre line during the curl so
    // the open space inside the forming band reads against the window.
    const frame=(h:number,w:number)=>Math.max(h,w/aspect)
    const cam=this.camera
    const observe=span(6.36,7.64,after)
    const closeup=span(8.12,9.4,after)
    const distance=mix(mix(mix(mix(frame(.798,.584),frame(.489,.285),close),
      frame(.352,.315),open),frame(.178,.118),observe),frame(.095,.078),closeup)
    const height=mix(distance,frame(.692,.577),smile)*(1-.123*catchLight)
    const gaze=this.gaze.set(-.052,.748,.085)
    this.target.copy(flower.position).addScaledVector(this.destination.copy(up).applyQuaternion(flower.quaternion),-.082)
    gaze.lerp(this.target,close)
    gaze.x=mix(gaze.x,this.target.x,span(1.44,2.77,t))
    gaze.lerp(ring.position,open)
    gaze.y+=.036*open*(1-turn)
    gaze.addScaledVector(this.entry,-.031*observe*(1-slide))
    gaze.lerp(this.target.set(.069,.783,.111),smile)
    cam.position.copy(gaze)
    cam.position.z+=height/(2*Math.tan(cam.fov*Math.PI/360))
    cam.aspect=aspect
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return {camera:cam,focus:close*(1-smile),distance:cam.position.z-gaze.z}
  }

  dispose(){
    this.actor.skeleton.dispose()
    this.actor.material.dispose()
    this.bloom.dispose()
    this.root.removeFromParent()
  }
}
