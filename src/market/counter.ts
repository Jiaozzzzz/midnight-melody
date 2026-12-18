import * as T from 'three'
import {clamp,damp,mix,span} from '../math'
import {jadeDeck} from '../profile'
import type {View} from '../view'
import {Ceremony} from './ceremony'
import {WindowLight} from './window'
import {parcel} from './parcel'

const reduced=matchMedia('(prefers-reduced-motion:reduce)')
export const curtain=1.035
const unwrapped=curtain+.674

// Product framing follows the unoccupied part of the layout rather than the
// absolute screen centre. No second canvas or renderer on a small phone.
export class Counter {
  private window:WindowLight
  private camera=new T.OrthographicCamera(-1,1,1,-1,.005,100)
  private box=parcel()
  private stand=new T.Group()
  private film?:Ceremony
  private ready?:Promise<void>
  private retired=false
  private ring=false
  private shelf=-1
  private centre=new T.Vector3()
  private sample=new T.Vector3()
  private setting=new T.Vector3(-.134,1.109,-.014)
  private scale=1
  private x=0
  private y=0
  private unit=0
  private length=0
  private pitch=0
  private yaw=0
  private pitchTarget=0
  private yawTarget=0
  private zoom=0
  private still=0
  private t=0
  private layout=new ResizeObserver(()=>this.measure())
  private slot?:HTMLElement
  detail=false
  constructor(private view:View,back:T.Texture){
    const window=this.window=new WindowLight(view.renderer,back)
    window.scene.add(this.stand)
    window.box.add(this.box.root)
    this.camera.position.z=16
  }
  frameIn(slot:HTMLElement){
    this.layout.disconnect()
    this.slot=slot
    this.layout.observe(slot)
    this.measure()
  }
  private measure(){
    if(!this.slot?.isConnected)return
    const r=this.slot.getBoundingClientRect()
    this.x=r.x+r.width*.5
    this.y=r.y+r.height*.5
    this.unit=Math.max(1,Math.min(r.width,r.height*1.037))
    this.length=Math.max(1,Math.min(r.width,r.height*1.315))
    this.window.layout(this.x,this.y+this.unit*.373,this.unit)
  }
  display(board:number,model?:T.Group,ring=false){
    this.shelf=board
    this.ring=!!model&&ring
    this.stand.clear()
    this.stand.visible=!!model||board>=0
    this.stand.position.set(0,0,0)
    this.stand.rotation.set(0,0,0)
    this.stand.scale.setScalar(1)
    this.reset()
    this.centre.set(0,0,0)
    if(this.film)this.film.root.visible=false
    if(model){
      // Keep skinned gifts with their bones. Object3D.clone would leave
      // the skinned mesh bound to the original skeleton, outside the stand.
      this.stand.add(model)
      // Only the mounted rose has an offset origin through the bore.
      // Other gifts are centred by the loader and face the viewer.
      if(ring)this.centre.y=.13
      this.scale=1/2.53
    }else if(board>=0){
      const deck=this.view.gear.displayBoard(board)
      if(board===jadeDeck)deck.rotation.set(.418,Math.PI-.762,-.041,'YXZ')
      else deck.rotation.set(1.192,Math.PI-.375,.398,'ZYX')
      // The workbench looks down +Z; the counter looks down -Z.
      deck.rotateOnWorldAxis(new T.Vector3(0,1,0),Math.PI)
      // Measure the free-standing board before parenting it. The stand's
      // last world matrix may still contain a macro shot of the gemstone.
      const box=new T.Box3().setFromObject(deck,true)
      box.getCenter(this.centre)
      const {x,y}=box.getSize(this.sample)
      this.scale=.864/Math.max(x,y*1.31)
      this.stand.add(deck)
    }
    this.window.layout(this.x,this.y+this.unit*.373,this.unit)
  }
  reset(){
    this.detail=false
    this.still=0
    this.pitchTarget=this.yawTarget=0
    this.pitch=this.yaw=this.zoom=0
  }
  turn(dx:number,dy:number){
    if(dx||dy){
      this.still=2.42
      this.yawTarget+=dx*2*Math.PI
      this.pitchTarget=clamp(this.pitchTarget+dy*5.46,-2.42,2.42)
    }
  }
  // A tap on a ribbon or petal should work; the hole through the ring
  // and the painted street behind the parcel are not buttons.
  hit(x:number,y:number){
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),this.camera)
    return ray.intersectObject(this.stand.visible?this.stand:this.box.root,true).length>0
  }
  rehearse(model:T.Group){
    if(!this.ready)this.ready=this.prepare(model).catch(error=>{
      this.film?.dispose()
      this.film=undefined
      this.ready=undefined
      throw error
    })
    return this.ready
  }
  private async prepare(model:T.Group){
    if(this.retired)return
    const film=this.film=new Ceremony(this.view.hero.roseRig,model)
    this.window.scene.add(film.root)
    film.root.visible=false
    await film.ready
    if(this.retired)return
    // The rehearsal frame contains the actor AND the three materials.
    // On a cold GPU, first seeing each of these mid-slide caused four hitches.
    const {camera}=film.pose(5.48,0,innerWidth/innerHeight)
    await this.window.compile(film.root,camera)
    if(this.retired)return
    film.root.visible=true
    try{this.window.proof(camera)}
    finally{film.root.visible=false}
    film.pose(0,0,innerWidth/innerHeight)
    await new Promise<void>(done=>requestAnimationFrame(()=>done()))
  }
  private frameCamera(x:number,y:number,k:number){
    const c=this.camera
    c.left=-x/k
    c.right=(innerWidth-x)/k
    c.top=y/k
    c.bottom=(y-innerHeight)/k
    c.updateProjectionMatrix()
  }
  // Keep the parcel in front of the performance until its lid and base
  // separate. The camera goes through the seam, never through a white flash.
  private present(t:number){
    const {root,lid,heart}=this.box
    const centre=span(0,.783,t),push=span(.37,1.02,t),part=span(curtain,unwrapped,t)
    const size=mix(this.unit/3.812,Math.max(innerWidth,innerHeight)*.594,push)
    const x=mix(this.x,innerWidth*.5,centre)
    const y=mix(this.y,innerHeight*.5,centre)
    this.frameCamera(x,y,size)
    const sway=(reduced.matches?0:1)*(1-centre)
    const wag=Math.sin(2.25*this.t)
    const breathe=sway*.029*wag
    root.rotation.set((.266+this.pitch)*(1-centre)+breathe,
      (-.442+this.yaw)*(1-centre)+sway*.119*Math.sin(this.t*1.317),
      -.025*sway-.081*Math.sin(12*t)*centre*(1-push),'YXZ')
    root.position.set(0,-.143-.116*centre+breathe-1.267*part,0)
    heart.rotation.z=.129*wag*sway+.491*Math.sin(t*8.41)*centre
    lid.position.set(.176*part,.267+2.536*part,.05*part)
    lid.rotation.set(-.09*part,0,.133*part)
  }
  draw(dt:number){
    const {stand,ring,shelf,camera}=this
    this.t+=dt
    this.still=Math.max(0,this.still-dt)
    const idle=reduced.matches?0:span(1,0,this.still)
    this.pitch=damp(this.pitch,this.pitchTarget,19,dt)
    this.yaw=damp(this.yaw,this.yawTarget,19,dt)
    this.zoom=reduced.matches?Number(this.detail):damp(this.zoom,Number(this.detail),9,dt)
    if(!stand.visible){
      this.present(0)
      this.window.draw(camera,0,.93,1,1,camera)
      return
    }
    const {zoom}=this
    const p=this.pitch+.046*idle*Math.sin(this.t*1.426)
    const y=this.yaw+.287*idle*Math.sin(.836*this.t)
    if(ring){
      stand.rotation.set(.743+p+.11*zoom,-.261+y,-.084,'YXZ')
    }else{
      stand.rotation.set(p,y,.046*idle*Math.sin(this.t*1.497),'YXZ')
    }
    // Zoom around the setting rather than the empty centre of the ring.
    const offset=this.sample.copy(this.centre)
    if(ring)offset.lerp(this.setting,zoom)
    const size=(shelf<0?this.unit:this.length)*this.scale*(1+.89*zoom)
    this.frameCamera(this.x,this.y,size)
    stand.position.copy(offset.applyQuaternion(stand.quaternion)).multiplyScalar(-1)
    stand.position.y+=.033*idle*Math.cos(1.641*this.t)
    this.window.draw(camera,.51+.33*zoom,.61*(1-zoom),shelf===jadeDeck?.689:.022)
  }
  play(t:number,dt:number,opening:boolean){
    const film=this.film!
    this.stand.visible=false
    const covered=opening&&t<curtain
    const overlay=opening&&t<unwrapped
    film.root.visible=!covered
    if(overlay)this.present(t)
    this.window.layout(this.x,this.y+this.unit*.373,this.unit,covered?span(0,.78,t):1)
    if(covered)this.window.draw(this.camera,0,.93,1,1,this.camera)
    else{
      const {camera,focus,distance}=film.pose(t-(opening?curtain:0),dt,innerWidth/innerHeight)
      this.window.draw(camera,focus,0,0,distance,overlay?this.camera:undefined)
    }
  }
  dispose(){
    this.retired=true
    this.layout.disconnect()
    this.stand.clear()
    // Do not release a material while compileAsync is querying its program.
    void this.ready?.then(()=>this.film?.dispose(),()=>{})
    this.window.dispose()
  }
}
