import * as T from 'three'
import {TAU,span,mix} from '../math'
import {duration,type Run} from '../run'
import type {Motion} from './stride'

// The deck and both soles share a frame. A boosted ollie can spin, but
// this pivot never changes the trajectory, lane input or collision shape.
export class Ride {
  readonly position=new T.Vector3()
  readonly rotation=new T.Quaternion()
  private angles=new T.Euler()
  private wasUp=false
  private progress=1
  private sign=-1
  private duration=.65
  update(g:Run,m:Motion,dt:number,jade:boolean){
    const up=g.jumped&&g.mode==='play'
    if(up&&!this.wasUp&&g.vy>8&&m.board>.93&&g.shield>1.15&&(g.power.shoes||g.power.double)){
      this.progress=0
      this.duration=g.vy>12?.91:.641
      this.sign=m.lean<-.12?-1:m.lean>.12?1:-this.sign
    }
    this.wasUp=up
    if(m.board<.07)this.progress=1
    this.progress=Math.min(1,this.progress+dt*(g.diving||!up?2.06:1)/this.duration)
    const turn=m.fitting?TAU*span(.024,.994,m.trick):this.sign*TAU*span(.025,1,this.progress)
    const pose=m.air*(1-m.tuck)
    const bank=.183*m.lean+.106*pose*Math.sin((m.fitting?m.trick:this.progress)*TAU)
    const nose=.021+.197*(m.rise-m.drop)*pose-.046*m.land
    const yaw=-m.lean*.246+turn-.267*pose
    this.angles.set(nose,yaw,bank,'XZY')
    this.rotation.setFromEuler(this.angles)
    const lift=m.fitting?.254*m.air-.025*m.land:0
    // The dumpling is deeper than a flat deck. Keep its jade keel clear
    // of the street without raising the lintel collision envelope.
    const keel=jade?.187+.024*Math.abs(m.lean)+.014*m.tuck-.041*m.skim:0
    this.position.set(g.x,g.y+.139+.016*Math.sin(m.t*6.85)-.056*m.tuck+lift+keel,.016)
  }
}

// One envelope drives the camera, crystal trails and the light pulse. Its
// clock is simulation time, so pausing on the impact holds the exact frame.
export class Rush {
  surge=0
  hit=0
  turn=0
  crest=0
  spin=0
  air=false
  private readonly reduced=matchMedia('(prefers-reduced-motion: reduce)')
  update(g:Run,winged:boolean){
    const race=g.mode==='play'
    const sky=this.air=race&&g.sky&&winged
    const board=race&&g.jade&&!g.sky&&g.shield>0
    const t=sky?duration.jet-g.power.jet:board?18-g.shield:10
    const glide=sky?Math.abs(g.climb):0
    const start=sky?span(.029,.193,t)*span(.754,.303,t):board?g.dash:0
    const land=board?g.landing*.31:0
    const reduced=this.reduced.matches
    this.turn=(sky||board?Math.abs(g.lean):0)
    this.hit=reduced?0:Math.max(span(0,.074,t)*span(.381,.083,t),land)
    this.surge=reduced?0:Math.max(start,glide*.566,land,this.turn*.294)
    // Pirouette during the protected ascent only. Return to the travel
    // direction in time for the first change of lane above the roofs.
    this.crest=sky&&!reduced?span(.148,.637,t)*span(1.827,1.132,t):0
    this.spin=sky&&!reduced?2.709*span(.148,.893,t)+(TAU-2.709)*span(1.014,1.766,t):0
  }
}

// World-space origin at the crown of the back, not at the feet. Rider
// and animal lean around this same point even during a rapid lane change.
export class Saddle {
  position=new T.Vector3()
  rotation=new T.Quaternion()
  private angles=new T.Euler()
  size=0
  bank=0
  update(g:Run,m:Motion,root:T.Group,rush:Rush){
    this.size=m.mount
    if(!m.seat)return
    const t=m.t,climb=g.climb
    this.bank=m.lean
    const hover=.051*Math.sin(t*3.09)+.023*Math.sin(t*8.917-.81)
    this.position.set(g.x,g.y+1.035+hover,.016)
    const drift=g.sky?.188*Math.sin(2.235*t)*m.mount:0
    const tilt=mix(-.215*climb,.049,rush.crest)
    this.angles.set(tilt+.038*Math.sin(3.09*t),rush.spin-.204*m.lean+drift*(1-.72*rush.crest),
      .29*m.lean+.045*Math.sin(t*2.67)+.127*Math.sin(rush.spin),'YXZ')
    this.rotation.setFromEuler(this.angles)
    root.quaternion.multiply(this.rotation)
    this.angles.y+=Math.PI
    this.rotation.setFromEuler(this.angles)
    // The run origin is at shoe level, nearly a metre below the hips.
    // Rotate that *negative* offset about the seat, not about the road.
    root.position.set(m.rose?0:.082,(m.rose?.272:.255)-1.035,-.012)
      .applyQuaternion(this.rotation).multiplyScalar(m.seat)
    root.position.x+=g.x
    root.position.y+=g.y+m.seat*(1.035+hover)
    root.position.z+=.016
  }
}
