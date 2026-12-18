import * as T from 'three'
import {TAU,clamp,mix,span,damp} from '../math'
import {duration,introDuration,type Run} from '../run'
import {Spill} from './spill'

export type Bones=Record<string,T.Bone>
export const sides=['_r','_l']
export const scale=2.106

// All positions in the rig are in the source FBX's one-unit stature.
// Sampled at impact, support, release and recovery. These are positions
// of a sneaker ankle, not rotations of the leg or the end of a toe.
const fore=[.108,.018,-.078,-.148,-.188,-.196,-.163,-.098,-.005,.083,.135,.141]
const rise=[.1045,.1,.099,.127,.177,.226,.253,.235,.197,.162,.144,.127]
const pitch=[-.04,.006,.091,.352,.679,.987,1.115,1.006,.653,.213,-.022,-.105]

export function cyclic(values:number[],phase:number) {
  const n=values.length,x=n*phase/TAU,i=Math.floor(x),f=x-i
  const a=values[(i+n-1)%n],b=values[i%n],c=values[(i+1)%n],d=values[(i+2)%n]
  return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
}

// The wardrobe and the race use the same animation graph. Only the
// preview clock is local; a preview must never advance race state.
export class Motion {
  t=0
  step=0
  home=1
  run=0
  stride=0
  board=0
  air=0
  rise=0
  drop=0
  bound=0
  pace=0
  skate=0
  jump=0
  fly=0
  seat=0
  mount=0
  lean=0
  land=0
  trip=0
  readonly spill=new Spill()
  get fall(){return this.spill.turn}
  get glance(){return this.spill.peek}
  rose=false
  wearing=false
  // The counter scene and the portrait shutter share the fourth-finger pose.
  showRing=0
  release=0
  lowerHand=0
  slidingRing=.1
  enamel=0
  roll=0
  tuck=0
  skim=0
  private lowRide=false
  wave=0
  portrait=false
  holding=false
  greet=0
  alert=0
  launch=0
  gaze=new T.Vector2()
  target=new T.Vector2()
  private nextGift=false
  private sending=false
  private showing=false
  private presentingRing=false
  private idleSeconds=0
  scent=0
  present=0
  get blooming(){return this.showing&&this.wave>0}
  gift=0
  toss=0
  blush=0
  switchLook(rose:boolean){
    // A held rose belongs to one rig. Retire its gesture before particles
    // or the first pose can sample sockets on the newly equipped model.
    this.rose=rose
    this.holding=this.showing=this.presentingRing=this.sending=this.nextGift=false
    this.wave=this.greet=this.gift=this.toss=this.blush=0
    this.scent=this.present=this.showRing=this.idleSeconds=0
  }
  hello(keepsake=false){
    if(this.wave>.21||this.run>.45)return false
    this.showing=keepsake&&this.rose&&!this.wearing
    this.presentingRing=keepsake&&this.wearing
    this.sending=!this.showing&&!this.presentingRing&&this.nextGift
    if(!this.showing&&!this.presentingRing)this.nextGift=!this.nextGift
    this.wave=this.showing?3.04:this.presentingRing?2.53:this.sending?1.816:1.42
    this.idleSeconds=0
    return true
  }
  // A fitting has its own short hop and rebound; shop input never
  // alters the live shield timer, race clock, pickups or collision box.
  flourish=0
  fitting=false
  trick=0
  private previewStep=0
  private carousel=0
  private sample=-1
  get orbit(){return this.carousel/5.671}
  private lead=0
  update(g:Run,dt:number,trial:boolean,sample:number,winged:boolean,soaring:boolean){
    const fitting=sample>=0
    const intro=g.mode==='intro',street=g.mode==='menu',race=g.mode==='play'
    const study=street&&trial,time=this.t=g.clock
    this.run=damp(this.run,race||study?1:intro?span(.77,introDuration-.56,g.elapsed):0,13.7,dt)
    this.fitting=fitting
    if(this.sample!==sample){
      this.sample=sample
      this.carousel=this.flourish=0
    }
    this.carousel=fitting?(this.carousel+dt)%5.671:0
    const offer=sample>0?span(.128,.806,this.carousel)*span(2.152,1.536,this.carousel):0
    this.flourish=fitting?damp(this.flourish,offer,25,dt):0
    const moment=this.carousel-2.19
    this.trick=clamp(moment/1.244)
    if(fitting||soaring)this.run=1
    this.home=street?1-this.run:intro?span(.95,.179,g.elapsed):0
    this.spill.sample(g.finale,g.cheer)
    const gliding=.48*Math.sin(time*2.31)+.172*Math.sin(time*3.47)
    this.lean=damp(this.lean,fitting?gliding:soaring?.63*gliding:g.lean,24,dt)
    this.alert=damp(this.alert,intro?span(.08,.437,g.elapsed)*span(1.49,.842,g.elapsed):0,12,dt)
    this.launch=intro?span(.624,.942,g.elapsed)*span(1.55,.942,g.elapsed):0
    // Have the knees clear the wings before the body sweeps underneath.
    // On descent reverse the order: release the mount, then reach for the road.
    const left=g.power.jet,out=duration.jet-left
    const saddle=winged&&(soaring||race&&g.sky)
    this.seat=saddle?(soaring?1:span(0,.325,out)*span(.013,.456,left)):0
    this.mount=saddle?(soaring?1:span(.147,.491,out)*span(.183,.66,left)):0
    this.fly=soaring?1:winged?this.seat:g.flightMix
    this.trip=span(3.6,4.62,g.stumble)*(1-this.fall)
    const airborne=g.airborne&&race
    this.rise=damp(this.rise,airborne?span(0,9.6,g.vy):0,24,dt)
    this.drop=damp(this.drop,airborne?span(-.18,-9.2,g.vy):0,22,dt)
    this.bound=damp(this.bound,g.jumped?span(1.951,3.51,g.y-g.ground):0,21,dt)
    this.pace=damp(this.pace,race?span(14.8,32,g.speed):0,5,dt)
    // Thick, asymmetric decks have no flat landing for a somersault.
    // Latch the carve on entry; shield expiry must not turn a half-crouch
    // into an upside-down roll. A buffered jump releases it smoothly.
    if(!race||!g.diving&&!g.sliding)this.lowRide=false
    else if(!this.roll&&g.shield&&g.jade)this.lowRide=true
    const duck=this.lowRide?(g.diving?.43:span(0,.194,g.rolling)*span(1,.763,g.rolling)):0
    this.skim=race?Math.max(duck,damp(this.skim,0,31,dt)):0
    if(this.skim<.001)this.skim=0
    if(g.mode==='crash'&&this.roll>0){
      // Release an interrupted roll from its actual phase. Rock back if
      // the shoulders haven't touched yet; otherwise follow through.
      const part=Math.min(dt,g.elapsed)
      this.roll=this.roll<.259?Math.max(0,this.roll-2.37*part):this.roll+3.67*part
      if(this.roll>=1)this.roll=0
    }else if(!race||this.lowRide)this.roll=this.lead=0
    else if(g.diving)this.roll=this.lead=damp(this.lead,.111,24,dt)
    else if(g.sliding){
      if(g.rolling<.1&&this.roll>.85)this.roll=this.lead=0
      const phase=g.rolling+.038*Math.sin(g.rolling*TAU)
      this.roll=Math.max(this.roll,mix(this.lead,1,phase))
    }else if(airborne&&this.roll>0){
      // Finish the arc when a jump cuts the roll short.
      this.roll+=4.71*dt
      if(this.roll>=1)this.roll=0
    }else this.roll=this.lead=0
    this.tuck=span(0,.162,this.roll)*span(1,.782,this.roll)
    // Keep the lead knee up while falling from a jump. The bracing pose
    // takes over on the turn, not while her shoes are still in mid-air.
    const aloft=g.mode==='crash'?span(.03,.46,g.y-g.ground)*span(.332,.066,g.elapsed):0
    this.air=damp(this.air,airborne?1:aloft,airborne?22:16,dt)
    this.board=damp(this.board,race&&g.shield>0&&!g.sky?1:0,20,dt)
    if(fitting){
      this.board=1
      this.air=Math.sin(Math.PI*this.trick)
      this.rise=span(0,.26,this.trick)*span(.52,.19,this.trick)
      this.drop=span(.48,.81,this.trick)*span(1,.86,this.trick)
    }
    this.skate=this.board*(1-this.tuck)
    this.jump=this.air*(1-this.board)*(1-this.tuck)*(1-this.fly)
    this.stride=this.run*(1-this.air)*(1-this.board)*(1-this.fly)*(1-this.tuck)*(1-this.fall)
    this.land=g.landing*(1-this.tuck)*(1-.69*this.skate)*(1-this.fall)
    if(fitting){
      const bend=span(-.35,-.13,moment)*span(.13,-.13,moment)
      const settle=span(1.077,1.258,moment)*span(1.535,1.27,moment)
      this.land=.892*bend+.736*settle
    }
    if(!this.portrait)this.holding=false
    if(!street||study)this.wave=0
    else {
      // Keep breathing and settling the cloth while holding the flower,
      // so picking a shutter moment doesn't require a split-second tap.
      const pose=this.holding?(this.blooming?.938:this.sending?.726:.813):0
      this.wave=Math.max(pose,this.wave-dt)
    }
    const w=this.wave
    if(!w)this.presentingRing=false
    const elapsed=1.816-w
    // Touch the actual flower to have her offer it. When nobody is
    // playing she sometimes stops to smell it, without summoning FX.
    this.idleSeconds=street&&!study&&!this.portrait&&w===0&&this.rose?this.idleSeconds+dt:0
    const quiet=this.idleSeconds%19.41
    const pick=this.blooming?3.04-w:0
    const admire=this.wearing?0:span(3.63,4.341,quiet)*span(5.787,5.124,quiet)
    const smell=span(0,.601,pick)*span(1.702,1.051,pick)
    const offerRose=span(1.145,1.844,pick)*span(3.035,2.41,pick)
    this.scent=damp(this.scent,this.home*Math.max(smell,admire),21,dt)
    this.present=damp(this.present,this.home*offerRose,27,dt)
    this.gift=this.sending?this.home*span(0,.463,elapsed)*span(0,.536,w):0
    this.toss=this.sending?span(.574,1.062,elapsed):0
    this.blush=this.gift*span(.329,.516,elapsed)*span(.993,.776,elapsed)
    const raise=this.presentingRing?span(2.56,2.035,w):span(1.45,1.113,w)
    const wave=this.sending||this.blooming?0:span(.031,.37,w)*raise
    const waveTime=this.portrait?0:this.rose?quiet:time%14
    const idle=span(7.2,7.64,waveTime)*span(9.368,8.88,waveTime)
    const greet=this.home*Math.max(wave,idle*(1-this.gift))
    // On the cocoa outfit her left hand normally holds the strap. Only
    // let go for an intentional tap on the ring or a held portrait.
    this.showRing=this.wearing&&(this.presentingRing||this.rose&&w===0)?greet:0
    this.greet=greet-this.showRing
    this.gaze.lerp(this.target,1-Math.exp(-dt*4.7))
    if(street&&this.run>.001)this.previewStep+=dt*11.897
    else this.previewStep=0
    this.step=street?this.previewStep:g.step
  }
}

const thigh=.171047,shin=.167323,restHip=.02339,restKnee=.10244
export class Leg {
  readonly knee=new T.Vector3()
  readonly ankle=new T.Vector3()
  private upper:T.Bone
  private lower:T.Bone
  private cap:T.Bone
  private foot:T.Bone
  private toe:T.Bone
  constructor(b:Bones,private side:number){
    const k=sides[side]
    this.upper=b['hip'+k]
    this.lower=b['knee'+k]
    this.cap=b['kneecap'+k]
    this.foot=b['ankle'+k]
    this.toe=b['toe'+k]
  }
  update(p:Motion,hips:T.Bone){
    const {step,home,stride,skate,jump,fly,tuck,fall}=p
    const sign=this.side?1:-1
    const phase=step+Math.PI*this.side
    // Keep the long sole on a planted plane. Once the shoe rolls over
    // its forefoot it lifts the ankle as well as changing its pitch.
    const toe=cyclic(pitch,phase)
    const push=span(.011,.298,toe)*span(.813,.332,toe)*span(3.31,1.98,phase%TAU)
    const floor=.0981*Math.cos(toe)+(toe>0?.127:-.059)*Math.sin(toe)-.012*push
    const contact=span(.006,.061,toe)*span(.891,.373,toe)*span(3.31,1.98,phase%TAU)
    const running=mix(Math.max(floor,cyclic(rise,phase))-.0037*contact,.212,p.trip*.095)
    let base=mix(.1,running,stride)+(this.side?.0023:-.0058)*home
    let z=mix(-.025+home*(this.side?.063:-.021),cyclic(fore,phase),stride)
    const shuffle=Math.sin(p.t*3.871+.4*sign)
    base=mix(base,.101,skate)
    z=mix(z,-.086*sign-.023,skate)
    z=mix(z,this.side?-.061:.109,p.skim)
    const spill=p.spill
    const reach=spill.reach
    // In the landing, forward reach and ankle pitch are independent.
    // Solve for the heel rather than the toe when the sole turns towards us.
    const heel=p.rose?(this.side?1.071:.891):(this.side?1.069:.964)
    const toeUp=(heel+.031*Math.sin(3.53*p.t+.3*sign)+.13*spill.bend-.061*spill.tap)*reach
    const hipDrop=p.rose?0:.018*spill.lap
    if(fall>0){
      const foot=mix(.099,p.rose?.111:.108,span(0,.53,toeUp))-.036*span(.553,1.357,toeUp)+(p.rose?.02:.018)*reach
      base=mix(base,foot,fall)+spill.kick*(this.side?.093:.065)
      z=mix(z,(p.rose?.31-.015*sign:.334-.001*sign),reach)
    }
    // Shift a planted foot in the pelvis frame when banking. The ankle
    // counter-rotates so the outside of the sneaker cannot dig into the rail.
    const bank=(.202*p.lean+.147*p.trip*Math.sin(p.t*21.167))*stride
    const planted=span(.181,.119,base)
    base-=planted*((hips.position.y-base)*(1-Math.cos(bank))+sign*.056*Math.sin(bank))
    const dy=hips.position.y-hipDrop-base
    const d=clamp(Math.hypot(dy,z),.053,thigh+shin-.00012)
    const opening=Math.acos(clamp((d*d-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
    let a=-Math.atan2(z,dy)-Math.asin(shin*Math.sin(opening)/d)-restHip
    let b=opening-restKnee
    let c=-a-b+toe*stride-.017*home-toeUp
    // Lift the lead knee, trail the other foot and reach for the street
    // with a flatter sole as the vertical speed changes sign.
    const takeoff=p.rise,land=p.drop
    a=mix(a,this.side?-.298+.149*takeoff-.021*land:-1.041-.078*takeoff+.601*land,jump)
    b=mix(b,this.side?1.157+.206*takeoff-.476*land:1.223+.061*takeoff-.693*land,jump)
    c=mix(c,this.side?.084-.148*land:-.103-.019*land,jump)
    a=mix(a,.039+.208*sign+.055*shuffle,fly)
    b=mix(b,.526-.195*sign+.133*shuffle,fly)
    c=mix(c,.155+.049*shuffle,fly)
    a=mix(a,-1.265+sign*.046,tuck)
    b=mix(b,1.962,tuck)
    c=mix(c,-.491,tuck)
    const seated=p.seat
    const kick=Math.sin(4.13*p.t+.81*sign)
    // A wide, turned-out thigh for denim; both feet together to one
    // side in the long dress. Only the shins swing below the knee.
    a=mix(a,p.rose?-1.291:-1.237+.019*sign,seated)
    b=mix(b,(p.rose?1.119:.719+.019*sign)+.048*kick,seated)
    c=mix(c,(p.rose?.278:.692)+.058*shuffle+.056*sign,seated)
    this.upper.position.y=-.023*seated*(p.rose?0:1)-hipDrop
    this.upper.position.x=sign*(.052+(p.rose?.012:0)*seated)
    const lateral=sign*(.048*home+.089*jump+.044*tuck+.054*fly+.041*fall)
    const yaw=sign*.052*home
    if(seated>0)this.upper.rotation.set(a,mix(yaw,p.rose?1.137*sign:.007*sign,seated),
      mix(lateral,p.rose?.186*sign:.037*sign,seated),'YXZ')
    else if(reach>0)this.upper.rotation.set(a,sign*reach*(p.rose?.176:.038),lateral*(1-reach),'YXZ')
    else this.upper.rotation.set(a,yaw,lateral,'ZXY')
    this.lower.rotation.x=b
    // Mid-angle support retains the knee volume in a tight curl.
    this.cap.rotation.x=.5*b
    this.cap.position.z=-.004+.009*Math.sin(b*.5)**2
    this.foot.rotation.set(c,sign*(.041+.119*home)-(this.side?.183:.427)*skate,-lateral*.8-bank*planted+.031*home)
    this.foot.rotation.y-=sign*(p.rose?.731:.031)*seated
    this.foot.rotation.z+=sign*.057*seated
    this.foot.rotation.y+=sign*.062*reach
    this.foot.rotation.z-=sign*.033*reach
    this.toe.rotation.x=-.237*push*stride
    this.knee.copy(this.lower.position).applyQuaternion(this.upper.quaternion).add(this.upper.position)
    this.ankle.copy(this.foot.position).applyQuaternion(this.lower.quaternion)
      .applyQuaternion(this.upper.quaternion).add(this.knee)
  }
}
