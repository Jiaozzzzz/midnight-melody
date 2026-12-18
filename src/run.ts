import {clamp,damp,mix,smooth,span} from './math'
import {departure,frontAt,lapLength,pitch,Route,shape,speedAt,zoneAt} from './route'
import {gravity,jumpVelocity,springVelocity} from './route'
import {starTrail} from './timetable'
import type {Obstacle, Pickup, Power, Prize, Service} from './route'
import {jadeDeck,milestones,word} from './profile'
import {coda,sixteenth} from './coda'

export type Action='left'|'right'|'up'|'down'|'board'
export type Mode='menu'|'intro'|'play'|'crash'|'result'
export type Cue = Action|Prize|'go'|'stumble'|'break'|'bump'|'sit'|'perch'|'finish'|'land'|'takeoff'|'district'|'bell'|'endJet'|'endBoard'|'stamp'|'beat'|'skim'|'rescue'|'rebound'|'seal'
export const duration={magnet:12,shoes:10,double:14,jet:9.6}
export const beatBonus=20
export const chimeBonus=50
export const sealBonus=100
export const luckyCoins=3
export const introDuration=16*sixteenth
export const flight=37
// One wingbeat drives the membrane, the trailing dust and the fabric sound.
export const wingPhase=(t:number)=>t*8.917+.21*Math.sin(t*2.91)
const ascent=1.81, descent=2.09
const inputLead=.15
const legTime=.168, rollTime=.64
const idlePowers=()=>({magnet:0,shoes:0,double:0,jet:0})

export class Run {
  mode:Mode='menu'
  paused=false
  collision?:Obstacle
  landingRamp?:Obstacle
  route=new Route()
  elapsed=0
  time=0
  clock=0
  distance=0
  speed=0
  x=0
  y=0
  ground=0
  vy=0
  lane=0
  lean=0
  pitch=0
  score=0
  coins=0
  letters=0
  daily=0
  flowers=0
  chimes=0
  bellsFound=0
  roofs=0
  skyPrizes=0
  skySign?:'rose'|'crown'
  jobPoints=0
  saves=0
  boxes=0
  streak=0
  bestStreak=0
  beats=0
  skims=0
  roll=0
  landing=0
  bob=0
  step=0
  stumble=0
  shield=0
  deck=0
  rebounded=false
  cooldown=0
  coolingTime=8
  invincible=0
  flightMix=0
  climb=0
  shoeLift=0
  chase=0
  shake=0
  power=idlePowers()
  zone=0
  stamp=-1
  jumped=false
  diving=false
  private leftLane=0
  private switchedAt=-1
  private laneStart=0
  private laneTime=1
  private laneDur=legTime
  private lateral=0
  private pushOff=0
  private returning=0
  private jumpBuffer=0
  private rollBuffer=0
  private coyote=0
  private justHit=0
  private lastPickup=-1
  private jetOrigin=0
  private springJump=false
  private pendingLane?:Action
  private pendingMove?:Action
  private pendingBoard=false
  private encore=false
  private cheeredAt=-10
  private lastBell=-100

  cue: (e:Cue,source?:Pickup|Obstacle)=>void=()=>{}
  constructor(seed=911,service:Service='film') {
    this.route.reset(seed,service)
    this.zone=this.route.circuit.start
  }
  get coast(){return this.distance+this.route.circuit.coastOffset}
  get job(){return this.route.circuit.job}
  get jobProgress(){return Math.min(this.job.goal,this[this.job.key])}
  get playing(){return this.mode==='play' || this.mode==='intro'}
  // One clock for the fall, the hand-off to the receipt and the aftershow.
  get finale(){return this.mode==='crash'?this.elapsed:this.mode==='result'?this.elapsed+coda.card:-1}
  // Replaying the inspector's gesture is cosmetic; never re-enter settle.
  get cheer(){return this.mode==='result'?this.elapsed-this.cheeredAt:10}
  salute(){
    if(this.mode!=='result'||this.cheer<1.17)return false
    this.cheeredAt=this.elapsed
    return true
  }
  get airborne(){return this.jumped||this.vy<-.02}
  get sliding(){return this.roll>0&&!this.airborne}
  get sky(){return this.power.jet>0}
  get jade(){return this.deck===jadeDeck}
  get magnet(){return this.power.magnet>0||this.deck===2&&this.shield>0&&!this.sky}
  get trickCoins(){return this.shield>0&&this.deck===1?luckyCoins:0}
  get canRebound(){return this.shield>0&&this.deck===0&&this.jumped&&!this.diving&&!this.rebounded&&!this.sky}
  get boardReady(){return this.power.jet<=inputLead&&this.cooldown<=inputLead&&!this.shield}
  get rolling(){return this.roll>0?clamp(1-this.roll/rollTime):0}
  get dash(){
    // A brief shove, not a different permanent speed tier. Freeze the
    // remaining burn with the shield whilst the flight route owns speed.
    if(!this.jade||!this.shield||this.sky)return 0
    const t=18-this.shield
    return span(0,.109,t)*span(.913,.185,t)
  }
  get chain(){return this.time-this.lastPickup<.56?this.streak:0}
  get multiplier(){return this.power.double>0?2:1}

  get nextLetter(){return word[this.daily+this.letters]||''}
  prizeFor(p:Pickup):Prize{return p.kind==='letter'&&!this.nextLetter?'flower':p.kind}

  reset(mode:'intro'|'menu',letters=0,seed?:number,service:Service='live'){
    const retry=this.mode==='result'
    const old=this.clock
    const cue=this.cue
    Object.assign(this,mode==='intro'?new Run(seed??departure(this.route.seed),service):new Run())
    this.clock=old
    this.mode=mode
    this.daily=letters
    this.cue=cue
    this.pendingMove=this.pendingLane=undefined
    if(mode==='intro'){
      this.encore=retry
      this.cue('go')
    }
  }
  togglePause(){
    if(!this.playing)return
    this.paused=!this.paused
    if(!this.paused&&this.mode==='play')this.returning=.46
  }
  private takeInputs(){
    if(this.pendingBoard)this.action('board')
    if(this.pendingLane)this.action(this.pendingLane)
    if(this.pendingMove)this.action(this.pendingMove)
    this.pendingLane=this.pendingMove=undefined
  }
  action(a:Action){
    if(this.paused)return
    if(this.mode==='intro'){
      if(a==='board')this.pendingBoard=true
      else if(this.elapsed>1.05){
        if(a==='right'||a==='left')this.pendingLane=a
        else this.pendingMove=a
      }
      return
    }
    if(this.mode!=='play')return
    if(a==='left'||a==='right'){
      const dir=a==='left'?-1:1
      if(Math.abs(this.lane+dir)>1){
        if(!this.sky&&this.laneTime>=.9&&this.justHit<=0)this.trip(dir)
        return
      }
      if(Math.abs(this.x-this.lane*pitch)<.58){
        this.leftLane=this.lane
        this.switchedAt=this.time
      }
      this.changeLane(this.lane+dir)
      this.cue(a)
      return
    }
    if(a==='board'){
      if(!this.boardReady)return
      if(this.sky||this.cooldown>0)this.pendingBoard=true
      else {
        this.pendingBoard=false
        this.shield=18
        this.cue(a)
      }
      return
    }
    if(this.sky){
      if(this.power.jet<=inputLead)this.pendingMove=a
      return
    }
    if(a==='up'){
      if(!this.airborne||this.coyote>0)this.jump()
      else if(this.canRebound&&this.vy<=(this.springJump?11.65:7.8)){
        this.rebounded=true
        this.jumpBuffer=0
        this.vy=10.38
        this.cue('rebound')
      }
      else this.jumpBuffer=.135
    }
    if(a==='down'){
      this.jumpBuffer=0
      if(this.airborne) {
        this.diving=true
        this.vy=Math.min(this.vy,-19)
        this.roll=rollTime
      } else if(!this.roll) this.roll=rollTime
      else {
        if(this.roll<=.17)this.rollBuffer=.18
        return
      }
      this.cue(a)
    }
  }
  private jump(){
    this.roll=0
    this.rebounded=false
    this.rollBuffer=this.jumpBuffer=this.coyote=0
    this.jumped=true
    this.diving=false
    this.springJump=this.power.shoes>0
    this.vy=this.springJump?springVelocity:jumpVelocity
    this.cue('up')
  }
  private changeLane(to:number) {
    this.laneStart=this.x
    this.laneTime=0
    this.lane=to
    const dx=to*pitch-this.x
    this.laneDur=legTime*(1-.116*span(15,27,this.speed))*clamp(Math.abs(dx)/pitch,.62,1.62)
    // Hermite's initial tangent carries a second same-direction swipe
    // through the centre lane; a reversal bites immediately, never overshoots.
    this.pushOff=dx?clamp(this.lateral*this.laneDur/dx,.62,1.62):0
  }
  private trip(side:number,block?:Obstacle) {
    if(this.justHit>0||this.invincible>0)return
    if(this.shield>0 || this.stumble>0){
      this.crash(block)
      return
    }
    this.stumble=4.7
    this.justHit=.48
    this.shake=.46
    this.lean=-side*1.18
    this.cue('stumble',block)
  }
  // The seated pose extends behind the collision point. At either end
  // of a ramp its palm and heels can land on different surfaces.
  floorAt(z:number){
    if(!this.landingRamp)return this.ground
    return shape.ramp.h*clamp((this.distance-this.landingRamp.s-z)/shape.ramp.d)
  }
  private crash(block?:Obstacle){
    if(this.invincible>0)return
    if(this.shield>0){
      this.shield=0
      this.cooldown=this.coolingTime=10
      this.invincible=1.58
      this.shake=.86
      if(block)block.broken=true
      this.cue('break',block)
      return
    }
    // A ticket is spent only on a fatal hit, after any board protection.
    // It buys a clear exit, not a restart or a second settlement.
    if(this.chimes===3){
      this.chimes=this.stumble=this.justHit=0
      this.saves++
      this.invincible=2.08
      this.shake=.44
      if(block)block.broken=true
      this.cue('rescue',block)
      return
    }
    this.shake=1
    this.lean=this.roll=0
    // A spring-shoe jump from a roof can exceed a free fall of one beat.
    // Only then give the drop enough initial speed to land on the cue.
    this.vy=Math.min(0,.5*gravity*coda.sit-(this.y-this.ground)/coda.sit)
    this.jumped=this.diving=false
    this.collision=block
    if(this.ground>0)this.landingRamp=this.route.blocks.find(b=>
      b.kind==='ramp'&&!b.broken&&Math.abs(this.x-b.lane*pitch)<=shape.ramp.w/2+.07&&
      b.s<=this.distance&&this.distance-b.s<shape.ramp.d+1.78)
    this.mode='crash'
    this.elapsed=0
    this.cue('bump',block)
  }
  private collect(item:Pickup){
    item.got=true
    const type=this.prizeFor(item)
    if(item.skyCoin&&item.skyCoin!=='trail'&&type!=='coin'){
      this.skyPrizes++
      this.skySign=item.skyCoin
    }
    if(type==='coin'){
      this.coins++
      this.score+=5*this.multiplier
      this.streak=this.time-this.lastPickup<.56?this.streak+1:1
      if(this.streak%10===0)this.score+=10*this.multiplier
      this.lastPickup=this.time
      this.bestStreak=Math.max(this.bestStreak,this.streak)
    }else if(type==='box')this.boxes++
    else if(type==='letter')this.letters++
    else if(type==='flower')this.flowers++
    else if(type==='chime'){
      this.bellsFound++
      this.chimes=Math.min(3,this.chimes+1)
      this.score+=chimeBonus*this.multiplier
    }
    else{
      this.power[type]=duration[type]
      if(type==='jet')this.launch()
    }
    this.cue(type,item)
  }
  private launch() {
    this.skySign=undefined
    this.jetOrigin=this.y
    this.roll=this.vy=this.stumble=this.justHit=0
    this.diving=this.jumped=this.springJump=false
    // Trace the same eased path the runner will follow. The last ribbon
    // sweeps down onto the next open street instead of ending in midair.
    const arc:{s:number,y:number,t:number}[]=[]
    let s=this.distance,next=s
    for(let i=0;i<duration.jet*60;i++){
      const t=(i+.5)/60
      const up=span(0,ascent,t),down=span(0,descent,duration.jet-t)
      s+=speedAt(s)*(1+.36*up*down)/60
      if(t<ascent-.272||s<next||t>duration.jet-.19)continue
      arc.push({s,y:mix(this.jetOrigin,flight,up)*down+.964,t})
      next=s+2.375
    }
    const finish=this.route.runway(s)
    if(!this.route.seed){
      // Fixed marks for the recorded opening, not a second live course.
      const side=this.lane||((Math.floor(s/30)&1)?-1:1)
      const path=this.lane===0?[0,side,0,-side,0,0,finish]:[side,0,-side,0,side,0,finish]
      if(!finish&&this.lane===0)path[5]=side
      for(const p of arc){
        const k=clamp((p.t-1.704)/.924,0,6),i=Math.min(5,Math.floor(k))
        const lane=mix(path[i],path[i+1],span(.742,1,k-i))
        this.route.item('coin',lane,p.s,p.y).skyCoin='trail'
      }
      return
    }
    const {path,fork}=starTrail(this.route.seed,this.distance,this.lane,finish)
    const split=1.63+(fork+.32)*.832
    let offered=false
    for(const p of arc){
      const k=clamp((p.t-1.63)/.832,0,7)
      const i=Math.min(6,Math.floor(k))
      const lane=mix(path[i],path[i+1],span(.686,1,k-i))
      // Only duplicate coins once the two branches are far enough apart
      // that the centre lane cannot pick both prizes up at once.
      const choice=k>fork-1&&k<fork+1&&Math.abs(lane)>.53
      const prize=choice&&!offered&&p.t>=split
      this.route.item(prize?'chime':'coin',lane,p.s,p.y).skyCoin=choice?'crown':'trail'
      if(choice)this.route.item(prize?'letter':'coin',-lane,p.s,p.y).skyCoin='rose'
      if(prize)offered=true
    }
  }
  private fly(dt:number){
    const t=this.power.jet
    const up=span(0,ascent,duration.jet-t)
    const descend=span(0,descent,t)
    this.flightMix=up*descend
    this.climb=4*(up*(1-up)-descend*(1-descend))
    this.y=mix(this.jetOrigin,flight,up)*descend+Math.sin(this.time*3)*.18*this.flightMix
    this.ground=this.vy=0
    if(t<=dt){
      this.y=this.flightMix=this.climb=0
      this.landing=1
      this.invincible=.86
      this.cue('endJet')
    }
  }
  pickupHeight(p:Pickup){return p.y+(p.spring??0)*this.shoeLift}
  private checkItems(){
    for(const p of this.route.items){
      const dz=p.s-this.distance
      if(p.got || dz< -1.6 || dz>13)continue
      const dx=p.lane*pitch-this.x
      const dy=this.pickupHeight(p)-this.y-(this.sliding?.5:.98)
      if(p.kind==='coin'&&this.magnet&&Math.abs(dy)<7.5 && dz<9 && dz>-.6) {
        p.pull=Math.max(p.pull,span(9,0,dz))
        if(dz<.6)this.collect(p)
      }else if(Math.abs(dz)<.88 && Math.abs(dx)<(this.sky?1.378:1.02) && Math.abs(dy)<(p.kind==='coin'?1.22:1.48)){
        this.collect(p)
      }
    }
  }
  private physics(dt:number,previous:number){
    let floor=0
    let onTop:Obstacle|undefined
    const wasGrounded=!this.airborne
    for(const b of this.route.blocks){
      const {w,d,h}=shape[b.kind]
      const progress=this.distance-frontAt(b,this.distance)
      if(b.broken||progress<-.18||progress>d+.12||Math.abs(this.x-b.lane*pitch)>w/2+.07)continue
      if(b.kind==='ramp'){
        const height=clamp(progress/d)*h
        if(this.y>=height-.23){floor=Math.max(floor,height);onTop=b}
      }else if(b.kind!=='slide'&&b.kind!=='jump'&&this.y>=h-.2){
        floor=h; onTop=b
      }
    }
    this.ground=floor
    if(this.y>floor+.002 || this.vy>0) {
      this.vy-=gravity*dt
      this.y+=this.vy*dt
      if(wasGrounded&&this.y>floor+.22)this.coyote=.105
    }
    if(this.y<=floor+.002 && this.vy<=0) {
      if(onTop?.kind==='train'&&!onTop.ridden){
        onTop.ridden=true
        this.roofs++
      }
      if(this.vy<-4){
        this.landing=1
        this.cue('land')
      }
      this.y=floor
      this.vy=0
      this.jumped=this.diving=this.springJump=false
      if(this.jumpBuffer>0)this.jump()
    }
    for(const b of this.route.blocks) {
      if(b.broken || b===onTop)continue
      const {w,d,h}=shape[b.kind]
      const dz=this.distance-frontAt(b,this.distance)
      if(b.kind==='tram'&&dz>-21&&dz<-19&&this.distance-this.lastBell>48){
        this.lastBell=this.distance
        this.cue('bell',b)
      }
      // Only the centre rail, not the feet of the gate, crosses the
      // runner's path. Match the collision interval to the actual bar.
      const gate=b.kind==='jump'||b.kind==='slide'
      const dx=this.x-b.lane*pitch
      if(gate){
        // A fast board can travel .258 m in one tick, more than the
        // trailing half of the bar. Judge the instant we cross its centre,
        // independently of the narrower physical contact test below.
        const centre=b.s+d*.5
        if(previous<centre&&this.distance>=centre&&Math.abs(dx)<.8&&this.ground<.01&&!this.invincible){
          const late=(this.distance-centre)/this.speed
          const onBeat=b.kind==='jump'?this.jumped&&Math.abs(this.vy+gravity*late)<2.58:
            this.sliding&&Math.abs(this.rolling-late/rollTime-.5)<.146
          if(onBeat){
            this.beats++
            this.coins+=this.trickCoins
            this.score+=beatBonus*this.multiplier
            this.cue('beat',b)
          }
        }
        if(Math.abs(dz-d*.5)>.216)continue
      }else if(dz<-.2||dz>d+.06)continue
      if(!gate&&b.kind!=='ramp'&&!b.judged&&dz>=0){
        b.judged=true
        // The nose must cross the runner's old lane during the dodge.
        // Side contact, passing on a roof and simple proximity do not count.
        if(b.lane===this.leftLane&&this.time-this.switchedAt<.221&&this.y<.24&&
          !this.stumble&&!this.invincible&&Math.abs(dx)>w/2+.115){
          this.skims++
          this.coins+=this.trickCoins
          this.score+=beatBonus*this.multiplier
          this.cue('skim',b)
        }
      }
      if(Math.abs(dx)>w/2+.115)continue
      const top=b.kind==='ramp'?h*clamp(dz/d):h
      if(this.y>top-(b.kind==='jump'&&this.vy<0?.246:.15))continue
      // Round off the trailing corner: a lane change that only brushes
      // the last few centimetres of a departing vehicle is safe.
      if(!gate&&b.kind!=='ramp'&&d-dz<.44&&Math.abs(dx)>w/2-.08)continue
      if(b.kind==='slide'&&this.sliding)continue
      if(this.invincible>0){b.broken=true; continue}
      if(Math.abs(dx)>w/2-.34 && this.laneTime<1){
        // A double swipe may already be targeting the far side. Rebound
        // to the near lane before a glancing blow turns into a second,
        // frontal hit on the very same car. A departing runner stays free.
        const side=Math.sign(dx)
        if((this.lane-b.lane)*side<=0)this.changeLane(clamp(b.lane+side,-1,1))
        this.trip(-side,b)
        continue
      }
      this.crash(b)
      if(this.mode==='crash')break
    }
  }

  tick(dt:number){
    if(this.paused)return
    this.clock+=dt
    if(this.returning>0){
      this.returning=Math.max(0,this.returning-dt)
      dt*=1-.71*span(0,.46,this.returning)
    }
    // Replays keep the turn and the same entry distance, but get back
    // to full input faster. The final beats run at normal speed.
    if(this.mode==='intro'&&this.encore)dt*=1+.96*span(2.18,1.456,this.elapsed)
    this.elapsed+=dt
    this.shake=damp(this.shake,0,7.5,dt)
    if(this.mode==='menu'||this.mode==='result')return
    if(this.mode==='crash'){
      if(this.y>this.ground){
        this.vy-=gravity*dt
        this.y=Math.max(this.ground,this.y+this.vy*dt)
        if(this.y===this.ground)this.vy=0
      }
      this.stumble=Math.max(0,this.stumble-dt*7)
      this.chase=damp(this.chase,1,4,dt)
      if(this.elapsed>=coda.sit&&this.elapsed-dt<coda.sit)this.cue('sit')
      if(this.elapsed>=coda.perch&&this.elapsed-dt<coda.perch)this.cue('perch')
      if(this.elapsed>=coda.card){this.mode='result';this.elapsed-=coda.card;this.cue('finish')}
      return
    }
    if(this.mode==='intro'){
      this.chase=span(.28,.88,this.elapsed)
      this.speed=span(1.0,introDuration,this.elapsed)*speedAt(0)
      this.distance+=this.speed*dt
      this.step+=this.speed*dt*.78
      if(this.elapsed>=introDuration){
        this.mode='play'
        this.elapsed=0
        this.takeInputs()
      }
      return
    }
    this.time+=dt
    this.shoeLift=damp(this.shoeLift,this.power.shoes>0||this.springJump?1:0,18,dt)
    this.stumble=Math.max(0,this.stumble-dt)
    this.justHit=Math.max(0,this.justHit-dt)
    this.jumpBuffer=Math.max(0,this.jumpBuffer-dt)
    this.rollBuffer=Math.max(0,this.rollBuffer-dt)
    this.coyote=Math.max(0,this.coyote-dt)
    this.invincible=Math.max(0,this.invincible-dt)
    this.landing=Math.max(0,this.landing-dt*5.3)
    if(!this.diving)this.roll=Math.max(0,this.roll-dt)
    if(!this.roll&&this.rollBuffer>0){
      this.roll=rollTime
      this.rollBuffer=0
      this.cue('down')
    }
    if(!this.sky){
      if(this.shield>0) {
        this.shield=Math.max(0,this.shield-dt)
        if(this.shield<=0){
          this.cooldown=this.coolingTime=8
          this.cue('endBoard')
        }
      } else {
        this.cooldown=Math.max(0,this.cooldown-dt)
        if(this.pendingBoard&&!this.cooldown)this.action('board')
      }
    }
    this.chase=damp(this.chase,this.stumble>0?1:0,2.4,dt)
    this.speed=speedAt(this.distance)*(1+.36*this.flightMix+.132*this.dash-.3*span(3.8,4.72,this.stumble))
    const previous=this.distance
    this.distance+=this.speed*dt
    const next=this.stamp+1
    if(previous<milestones[next]&&this.distance>=milestones[next]){
      this.stamp=next
      this.cue('stamp')
    }
    this.score+=this.speed*dt*this.multiplier
    const zone=zoneAt(this.distance,lapLength,this.route.circuit)
    if(zone!==this.zone) {
      this.zone=zone
      this.cue('district')
    }
    this.step+=dt*(11.5+.29*(this.speed-14))
    this.route.prolong(this.distance)
    this.laneTime=Math.min(1,this.laneTime+dt/this.laneDur)
    const prev=this.x,t=this.laneTime
    this.x=mix(this.laneStart,this.lane*pitch,smooth(t)+this.pushOff*t*(1-t)**2)
    this.lateral=(this.x-prev)/dt
    this.lean=damp(this.lean,clamp(this.lateral/22,-1,1),18,dt)
    const flying=this.sky
    if(flying)this.fly(dt)
    else this.physics(dt,previous)
    for(const k of ['jet','double','shoes','magnet'] as Power[])this.power[k]=Math.max(0,this.power[k]-dt)
    if(flying&&!this.sky)this.takeInputs()
    if(this.mode==='play'){
      this.checkItems()
      if(!this.jobPoints&&this.route.seed&&this.jobProgress===this.job.goal){
        this.jobPoints=sealBonus*this.multiplier
        this.score+=this.jobPoints
        this.cue('seal')
      }
    }
  }
}
