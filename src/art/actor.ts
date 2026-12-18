import * as T from 'three'
import {sculpture} from './sculpture'
import melodyURL from '../assets/melody.glb?url'
import roseURL from '../assets/blue-rose.glb?url'
import type {Run} from '../run'
import {coda} from '../coda'
import {clamp,damp,mix,span} from '../math'
import {Jiaozi} from './jiaozi'
import {Ovation} from './ovation'
import {cyl,glow,group,oval,shadow} from './model'
import {Dance} from './dance'
import {Ride,Saddle,Rush} from './ride'
import {Footlights} from './contact'
import {Motion,scale,sides} from './stride'
import {Wardrobe} from './wardrobe'
import {plume} from './charms'
import {ringSeat} from './jewel'

const models=[melodyURL,roseURL].map(sculpture)

export class Melody {
  readonly root=new T.Group()
  readonly mount=new T.Group()
  readonly deck=new Ride()
  readonly saddle=new Saddle()
  readonly rush=new Rush()
  private flightPins=[plume(-1),plume(1)]
  private contact=new T.Vector3()
  private tilt=new T.Quaternion()
  private feet=new Footlights()
  readonly shade=this.feet.root
  readonly marks=this.feet.marks
  readonly ready:Promise<void>
  readonly outfit=new Wardrobe()
  trial=false
  incline=0
  private dance!:Dance
  private motion=new Motion()
  private rigs:{model:T.Group;dance:Dance}[]=[]
  private selection=0

  constructor(scene:T.Object3D){
    scene.add(this.root,this.shade)
    this.root.name='大王 · Melody'
    this.mount.scale.setScalar(1/scale)
    this.ready=Promise.all(models.map(async(resource,id)=>{
      const {scene:model}=await resource
      const mesh=model.getObjectByName('MelodyOriginal') as T.SkinnedMesh
      mesh.frustumCulled=false
      await this.outfit.fit(mesh.material as T.MeshStandardMaterial,id)
      model.scale.setScalar(scale)
      this.root.add(model)
      const dance=new Dance(model,this.motion)
      dance.pose(0)
      return {model,dance}
    })).then(rigs=>{
      this.rigs=rigs
      this.change(this.selection)
    })
  }
  gaze(x:number,y:number){
    this.motion.target.set(clamp(x,-1,1),clamp(y,-1,1))
  }
  hello(keepsake=false){return this.motion.hello(keepsake)}
  get roseRig(){return this.rigs[1].model}
  get wearing(){return this.motion.wearing}
  wear(model?:T.Group){
    if(this.wearing===!!model)return
    for(const [i,{dance:{b}}] of this.rigs.entries()){
      b.fingers_l.getObjectByName('MelodyRing')?.removeFromParent()
      if(model){
        const seat=ringSeat(i===1)
        seat.add(model.clone())
        // Late-bound accessories must follow the photo studio's layer too.
        seat.traverse(o=>o.layers.mask=b.fingers_l.layers.mask)
        b.fingers_l.add(seat)
      }
      if(b.rose)b.rose.scale.setScalar(model?.00001:1)
    }
    this.motion.wearing=!!model
    this.motion.switchLook(this.denim)
  }
  get blossom(){return this.dance.b.corolla}
  crown(target:T.Vector3){
    // Both rigs use the same neck joint but the velvet crown and the
    // hair part sit at different heights. Follow the *animated* scalp.
    return this.dance.b.head.localToWorld(target.set(0,this.denim?.294:.257,this.denim?.011:0))
  }
  touchedKeepsake(x:number,y:number,camera:T.Camera){
    if(!this.dance||this.trial)return false
    const ring=this.wearing?this.dance.b.fingers_l.getObjectByName('MelodyRing'):undefined
    if(!ring&&!this.denim)return false
    const p=(ring?ring.getWorldPosition(this.contact):
      this.blossom.localToWorld(this.contact.set(-.011,.021,.024))).project(camera)
    const dx=(x-.5-.5*p.x)*innerWidth,dy=(y-.5+.5*p.y)*innerHeight
    return Math.hypot(dx,dy)<(ring?Math.max(25,innerHeight*.042):Math.max(32,innerHeight*.067))
  }
  get blooming(){return this.motion.blooming}
  get holding(){return this.motion.holding}
  pose(){
    if(this.holding)this.motion.holding=false
    else if(this.hello(this.denim||this.wearing))this.motion.holding=true
    return this.holding
  }
  get wave(){return this.motion.wave}
  set wave(t:number){this.motion.wave=t}
  get sending(){return this.motion.gift>0}
  get orbit(){return this.motion.orbit}
  get flourish(){return this.motion.flourish}
  get wavingHand(){return this.dance.b[this.denim||this.motion.showRing>0?'fingers_l':'fingers_r']}
  get denim(){return this.selection===1}
  trailAnchor(i:number,target:T.Vector3){
    return this.dance.b['palm'+sides[i]].localToWorld(target.set(i?.019:-.019,0,0))
  }
  primeOutfits(draw:()=>void){
    // Include the spare atlas in the offscreen pass, without exchanging
    // the active rig's equipment, hand socket or pose.
    for(const {model} of this.rigs)model.visible=true
    try{draw()}finally{this.change(this.selection)}
  }
  change(id:number){
    this.selection=id
    if(!this.rigs.length)return
    for(const [i,rig] of this.rigs.entries())rig.model.visible=i===id
    const current=this.rigs[id].dance
    if(this.dance===current)return
    this.dance=current
    this.motion.switchLook(this.denim)
    this.outfit.stem=this.dance.b.rose
    this.dance.b.chest.add(this.mount)
    for(const [i,pin] of this.flightPins.entries()){
      this.dance.b['ankle'+sides[i]].add(pin)
      pin.position.set(i?.052:-.052,this.denim?-.032:-.049,-.019)
      pin.visible=false
    }
    this.dance.pose(0)
  }
  update(run:Run,dt:number,sample:number,portrait:boolean,jade:boolean,winged:boolean,soaring:boolean){
    const m=this.motion
    m.portrait=portrait
    m.update(run,dt,this.trial,sample,winged,soaring)
    this.outfit.update(run,m)
    const yaw=this.dance.pose(dt)
    const boost=run.mode==='play'&&!run.sky?run.shoeLift*(1-.76*m.tuck):0
    for(let i=0;i<2;i++){
      const pin=this.flightPins[i]
      pin.visible=boost>.028
      if(!pin.visible)continue
      const sign=i?1:-1
      pin.scale.setScalar(boost*(this.denim?.255+.057*m.rise:.204-.066*m.air))
      pin.rotation.y=-sign*(.309+.129*m.rise+.125*Math.sin(run.step*1.52))
      pin.rotation.x=(this.denim?.067:-.336)-.283*m.drop
    }
    this.deck.update(run,m,dt,jade)
    const z=.012+.08*m.home+m.spill.slide
    const floor=run.floorAt(z)
    // Rock onto the slope about the seat. The slope under the heels
    // flattens continuously when they reach the street or roof.
    this.incline=run.landingRamp?Math.atan2(floor-run.floorAt(z+.68),.68)*span(.127,.533,run.finale):0
    this.root.position.set(run.x,run.y+(floor-run.ground),z)
    this.root.rotation.set(this.incline,yaw,0,this.incline?'XYZ':'YXZ')
    if(m.board>.001){
      this.contact.set(0,.089,0).applyQuaternion(this.deck.rotation).add(this.deck.position)
      this.root.position.lerp(this.contact,m.board)
      this.tilt.identity().slerp(this.deck.rotation,m.board)
      this.root.quaternion.premultiply(this.tilt)
    }
    this.rush.update(run,winged)
    this.saddle.update(run,m,this.root,this.rush)
  }
  ground(run:Run,soft:boolean){
    this.feet.update(this.dance.b,run,this.dance.motion,this.root.position.z,soft,this.incline)
  }
}

export class Conductor {
  root:T.Group
  friend:T.Group
  private dumpling=new Jiaozi()
  private alert:T.Group
  private marks:Ovation
  private shade:T.Mesh
  private perched=false
  private side=1
  private from=new T.Vector3()
  private landing=new T.Vector3()
  private oldScale=0
  constructor(scene:T.Scene){
    this.root=group(scene)
    this.friend=this.dumpling.root
    this.root.add(this.friend)
    this.friend.rotation.y=Math.PI
    const warning=this.alert=group(this.root)
    const honey=glow(0xffb22a,2.2)
    cyl(warning,honey,0,.207,0,.087,.31,9,.041)
    oval(warning,honey,0,-.043,0,.053,.053,.053,true)
    this.shade=shadow(this.root,2.1,1.08)
    this.marks=new Ovation(this.root)
  }
  touched(x:number,y:number,camera:T.Camera){
    if(!this.perched||!this.root.visible)return false
    // Project the current cap, not a fixed region of the results screen.
    const p=this.landing.copy(this.root.position).applyMatrix4(camera.matrixWorldInverse)
    const pixels=-.5*innerHeight*camera.projectionMatrix.elements[5]/p.z
    p.applyMatrix4(camera.projectionMatrix)
    const dx=(x-.5-.5*p.x)*innerWidth,dy=(y-.5+.5*p.y)*innerHeight
    return Math.hypot(dx/Math.max(30,pixels*.331),dy/Math.max(26,pixels*.254))<=1
  }
  update(run:Run,dt:number,hero:Melody) {
    const {mode,chase,clock:t}=run
    if(run.finale>=0){
      this.victory(run,hero)
      return
    }
    if(this.perched)hero.outfit.perch.value=0
    this.perched=false
    this.marks.root.visible=false
    this.shade.visible=true
    this.root.visible=mode!=='menu'&&chase>.025
    if(!this.root.visible)return
    const intro=mode==='intro',side=run.lane<0?1:-1
    const x=side*(1.528+.663*(intro?span(1.91,.63,run.elapsed):0))
    const aim=clamp(run.x+x,-3.94,3.94)
    const pos=intro?aim:damp(this.root.position.x,aim,11,dt)
    this.root.position.set(pos,run.ground,mix(5.98,1.24,chase))
    this.friend.scale.setScalar(2.647*span(.056,.47,chase))
    this.friend.position.y=1.326+.091*Math.sin(t*7)+.34*(intro?Math.sin(run.elapsed*5):0)
    const alarm=intro?span(.424,.606,run.elapsed)*span(1.497,1.116,run.elapsed):span(2.634,3.255,run.stumble)
    this.alert.visible=alarm>.023
    this.alert.position.y=this.friend.position.y+.729+.091*Math.sin(t*9.73)
    this.alert.rotation.z=.14*Math.sin(t*7.93)
    this.alert.scale.setScalar(alarm)
    this.friend.rotation.set((intro?.121:-.253)+.037*Math.cos(t*4),
      Math.PI-(intro?.37:.072)+.082*Math.sin(5.153*t),.084+.122*Math.sin(t*6))
    if(intro&&run.route.seed)this.dispatch(run.elapsed,hero.denim)
    this.dumpling.animate(t,0)
  }
  // Jump over her brim as the camera orbits, rather than hiding behind
  // her head and reappearing off the left edge. The hop and lateral
  // sweep both meet the normal pursuit pose at the end of the bar.
  private dispatch(t:number,hat:boolean){
    const u=clamp((t-.634)/.925)
    const hop=4*u*(1-u)*span(.634,.712,t)*span(1.559,1.462,t)
    this.root.position.x+=1.02*span(.74,1.34,t)*span(2.24,1.67,t)
    this.root.position.z-=.696*span(.55,.98,t)*span(1.96,1.59,t)
    this.friend.position.y+=(hat?1.465:1.342)*hop
    this.friend.rotation.z+=.27*hop
    this.friend.scale.multiplyScalar(1-.158*span(2.25,1.73,t)-.067*hop)
    this.alert.position.y+=1.13*hop
    this.alert.scale.multiplyScalar(span(.798,.59,t))
  }
  private victory(run:Run,hero:Melody){
    const t=run.finale,free=hero.denim?1:-1
    const {root,friend}=this
    if(!this.perched){
      this.perched=true
      this.alert.visible=this.shade.visible=false
      this.oldScale=root.visible?friend.scale.x:0
      if(this.oldScale>.01)this.from.copy(root.position).add(friend.position)
      else this.from.set(run.x+free*1.39,run.ground+.48,1.28)
      // If he was already in pursuit, land on that side. Crossing her
      // knees from the opposite lane would cut through the bag or rose.
      const dx=this.from.x-run.x
      this.side=Math.abs(dx)>.34?Math.sign(dx):free
    }
    const side=this.side
    const reveal=span(this.oldScale>.01?.041:.321,.629,t)
    root.visible=reveal>.001||this.oldScale>.01
    if(!root.visible)return
    const fly=clamp((t-coda.sit)/(coda.perch-coda.sit))
    const arc=4*fly*(1-fly)
    const arrive=span(.043,1,fly)
    const boast=t-coda.perch
    const bow=span(-.082,.037,boast)*span(.168,.039,boast)
    const cheer=run.cheer
    const press=span(0,.057,cheer)*span(.114,.061,cheer)
    const duration=coda.hop-coda.perch-.062
    const beat=Math.min(t-coda.hop,cheer-.269)
    const leap=clamp(1+beat/duration)
    const hop=4*leap*(1-leap)
    const bounce=span(-.036,.029,beat)*span(.162,.032,beat)
    const pep=span(.1,.575,t)*(.63+.37*Math.cos(4.03*t))
    const swell=.19*arc-.251*bow+.112*hop-.169*bounce+.03*Math.sin(5.07*t)-.192*press
    const size=mix(this.oldScale,1.069,reveal)
    friend.scale.set(size*(1-.462*swell),size*(1+swell),size)
    friend.position.y=0
    const brim=hero.crown(this.landing)
    const lower=span(.45,.641,t)*span(.756,.684,t)
    const reach=side===free?.892:1.041
    root.position.set(run.x+side*(reach-.073*lower),run.floorAt(.907)+.838-.217*lower,.907)
      .lerp(brim,arrive)
    const base=this.dumpling.animate(t,1,pep+.319*hop)
    const seat=(base-(hero.denim?.007:.003))*friend.scale.y
    hero.outfit.perch.value=span(.829,.988,fly)*(1-.764*hop)
    root.position.y+=(.462-.077*arrive)*arc+(.105*hop+seat)*arrive
    root.position.x+=side*(.054*arc+.03*hop+.012*Math.sin(t*5.29)*arrive)
    root.position.lerp(this.from,1-reveal)
    const turn=this.oldScale>.01?span(.028,.411,t):1
    const angle=mix(Math.PI,-.231-side*.517*(1-arrive),turn)
    const swagger=Math.min(boast,cheer)
    const strut=Math.sin(swagger*8.273)*Math.exp(-Math.max(0,swagger)*.824)
    friend.rotation.set(-.092+.192*lower-.192*arc+.155*bow-.087*hop,
      angle+.079*Math.cos(t*3.9)+.198*strut*arrive,
      -.14*side*(1-arrive)+.34*arc*side-.157*bow+.236*hop+.177*strut*arrive+.068*Math.sin(t*4.48),'YXZ')
    this.marks.update(t,brim,friend,hero.denim,cheer)
  }
}
