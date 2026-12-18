import {clamp, mix, random} from './math'
import {lapLength,lineFor,lines,zoneAt} from './circuit'
import {Timetable,lessonEnd,type Figure} from './timetable'
export {lessonEnd} from './timetable'
export * from './circuit'

export type Ride = 'train'|'tram'|'taxi'|'bus'
export type Solid = Ride|'jump'|'slide'|'ramp'
export type Power = 'magnet'|'shoes'|'double'|'jet'
export type Prize = Power|'coin'|'box'|'letter'|'flower'|'chime'
export const lanes=[-1,0,1] as const
export const pitch=3.05
// The street's rising ribbons follow the exact take-off speeds of Run.
export const jumpVelocity=11.26,springVelocity=15.85,gravity=29
export type Service='film'|'learn'|'live'
export const speedAt=(s:number)=>14.8+12.5*(1-Math.exp(-s/1250))
export const shape={
  train: {w:2.67,h:3.36,d:19.2}, tram: {w:2.43,h:4.8,d:10.4},
  bus: {w:2.54,h:4.48,d:11.3}, taxi: {w:2.15,h:1.52,d:4.62},
  jump: {w:2.57,h:1.06,d:0.68}, slide: {w:2.65,h:3.12,d:0.72}, ramp: {w:2.65,h:3.36,d:10.6}
}
export interface Obstacle {
  kind:Solid; section:number; lane:number; s:number; broken:boolean; approach?:number; judged?:boolean; ridden?:boolean; service?:number
}
// Each moving vehicle has an exact meeting point on the score line. The
// offset saturates inside its reserved block, so a tram cannot run through
// the pattern ahead, even during a speed change or an airborne boost.
export function frontAt(b:Obstacle,distance:number){
  const cap=b.approach
  if(!cap)return b.s
  const rate=b.kind==='train'?.59:b.kind==='taxi'?.472:b.kind==='bus'?.32:.242
  const ahead=(b.s-distance)*rate
  return b.s+cap*ahead/Math.sqrt(cap*cap+ahead*ahead)
}

export interface Pickup {
  kind:Prize; section:number; lane:number; s:number; y:number; spring?:number; got:boolean; pull:number
  arcStep?:number; skyCoin?:'trail'|'crown'|'rose'
}

// Markers are at the rail, not the input time. The coach can therefore
// follow a novice's actual speed, lane and shoes on any departure.
export interface Signal {
  section:number; at:number; lane:number
  move:'hop'|'duck'|'pass'|'roof'|'flight'
}
const traffic:Ride[][]=[
  ['taxi','taxi','bus','train','tram'],
  ['tram','bus','tram','taxi','bus'],
  ['train','bus','tram','train','taxi']
]
const powers=['shoes','double','box','magnet','box','double','shoes','magnet'] as const

export class Route {
  seed=0
  circuit=lines[0]
  blocks:Obstacle[]=[]
  items:Pickup[]=[]
  signals:Signal[]=[]
  private rng=random(1)
  private timetable!:Timetable
  private service:Service='live'
  private next=0
  private row=0
  private lead=0
  private tail=[0,0,0]
  private prize=0
  private nextPrize=0
  private letter=0
  private chime=0
  private nextFlight=0
  private gift=520
  private prune=0

  reset(seed:number,service:Service='live') {
    const film=service==='film'
    this.service=service
    this.seed=film?0:seed
    this.circuit=lineFor(this.seed)
    const r=this.rng=random(seed)
    this.timetable=new Timetable(this.seed,r,service==='learn')
    this.tail.fill(0)
    this.blocks.length=this.items.length=this.signals.length=0
    this.row=this.lead=this.prune=0
    this.prize=Math.floor(r()*powers.length)
    this.next=film?46:43+r()*10
    this.nextPrize=film?349:117+r()*35
    this.nextFlight=film?1230:381+r()*60
    this.letter=film?324:185+r()*29
    this.chime=film?690:68
    this.gift=520
    this.line(0,16,film?9:Math.floor((this.next-28)/2.42)+1)
    this.prolong(0)
  }

  private obstacle(kind:Solid,lane:number,s:number,approach=0){
    // Reserve the swept volume, including the oncoming vehicle's far
    // position. A train can neither clip its neighbour nor hide a gate.
    this.tail[lane+1]=Math.max(this.tail[lane+1],s+shape[kind].d+approach)
    const service=(this.row+lane+(this.seed>>>6))%3
    this.blocks.push({kind,section:this.row,lane,s,broken:false,approach,service})
  }
  item(kind:Prize,lane:number,s:number,y=1.04,spring=0) {
    if(kind==='jet')this.nextFlight=s+800
    const p:Pickup={kind,section:this.row,lane,s,y,spring,got:false,pull:0}
    this.items.push(p)
    return p
  }
  private line(lane:number,s:number,n:number,y=.97,step=2.42) {
    for(let i=0;i<n;i++)this.item('coin',lane,s+i*step,y)
  }
  private arc(lane:number,s:number,peak:Prize='coin') {
    const step=clamp(speedAt(s)*.108,1.64,2.52)
    for(let i=-3;i<=3;i++){
      if(i===0&&peak!=='coin')this.item(peak,lane,s,3.24,2.108)
      else this.item('coin',lane,s+i*step,2.94-.205*i*i,2.108+.024*i*i).arcStep=i+3
    }
  }
  private vehicle(zone:number,lane:number,s:number){
    const fleet=traffic[zone]
    const k=fleet[Math.floor(this.rng()*fleet.length)]
    this.obstacle(k,lane,s,this.rng()<.39?0:Math.max(0,23-shape[k].d))
  }
  private viaduct(lane:number,s:number,prize?:Prize){
    const front=s+shape.ramp.d
    this.obstacle('ramp',lane,s)
    this.obstacle('train',lane,front)
    for(let i=0;i<5;i++)this.item('coin',lane,s+2*i,.94+shape.ramp.h*i*2/shape.ramp.d)
    for(let i=0;i<7;i++)this.item(i===3&&prize?prize:'coin',lane,front+1+2.42*i,shape.train.h+.92)
  }
  private leap(lane:number,to:number,end:number,front:number,pace:number,prize:Prize){
    // A jump off the last strip of roof lands midway down the second
    // train. Trace both parabolas so a shoe pickup doesn't bury this arc.
    const mark=(s:number,track:number,kind:Prize='coin')=>{
      const t=(s-end)/pace+.213
      const lift=Math.max(0,t*(jumpVelocity-gravity*.5*t))
      const spring=Math.max(0,t*(springVelocity-gravity*.5*t))-lift
      this.item(kind,track,s,shape.train.h+.93+lift,spring)
    }
    mark(end-1.55,lane)
    mark(end+pace*.114,to)
    for(let i=0;i<6;i++)mark(front+.83+i*2.42,to)
    mark(front+15.85,to,prize)
  }
  private sign(at:number,lane:number,move:Signal['move']){
    this.signals.push({at,lane,move,section:this.row})
    this.lead=lane
  }
  private reward(s:number):Prize|undefined {
    if(this.row===1)return this.rng()<.68?'magnet':'double'
    if(s>=this.letter){
      this.letter=s+132
      return 'letter'
    }
    if(s>=this.chime){
      this.chime=s+126+this.rng()*55
      return 'chime'
    }
    if(s>=this.gift){
      this.gift+=lapLength
      return 'flower'
    }
    if(s>=this.nextPrize){
      this.nextPrize=s+69+this.rng()*46
      return powers[this.prize++%powers.length]
    }
  }

  private pattern(){
    if(this.service==='film'&&this.row<8){this.filmPhrase();return}
    const r=this.rng
    const n=this.row++,v=speedAt(this.next)
    const zone=zoneAt(this.next,lapLength,this.circuit)
    const type:Figure=this.next>=this.nextFlight?'flight':this.timetable.take(zone,this.next)
    const early=this.service==='learn'&&this.next<lessonEnd
    const roof=type==='roof'||type==='relay'||type==='leap'
    const shift=type==='pass'||type==='express'||type==='weave'||roof
    const side=n===0&&shift?this.timetable.firstSide:r()<.5?-1:1
    // Never require a two-lane change. A first lesson has only one
    // command per phrase. Later on, let the ends of ramps lead into gates.
    const entry=this.lead
    let lane=entry
    if(shift||(!early&&n>0&&r()<.31))lane=lane===0?side:0
    // On a centre ramp after a sidestep, put the optional second train
    // on the far side. Staying on the approach kerb remains a full bypass.
    const back=entry?(type==='leap'||type==='relay'?-entry:entry):side
    const [a,b]=lane===0?[back,-back]:[0,-lane]
    const cross=lane!==this.lead
    const last=Math.max(...this.tail)
    const gate=type==='hop'||type==='duck'||type==='duet'||type==='hurdle'
    const before=cross?Math.max(13.2,v*(gate?1.04:.91)):10.6
    let s=Math.max(this.next,last+1.6,this.tail[lane+1]+before)
    // Where two ribbons diverge both entries must be clear, not just
    // the cheaper one. All moving stock is outside the approach zone.
    if(roof)s=Math.max(s,last+before)
    if(type==='fork'||type==='taxi'||type==='arch'){
      // Even when the main lane stays straight, entering the alternate
      // lane is a turn followed by a jump or roll. Clear its entire lead-in.
      s=Math.max(s,this.tail[a+1]+v*1.04)
    }

    // The first uncoached nose must still be a full decision away when
    // the lesson ends. A vehicle at 265.2 m can already hit at 265 m.
    // Extend the last known lane instead of cutting off a live cue.
    if(this.service==='learn'&&s>lessonEnd&&s<lessonEnd+18){
      this.line(entry,s,4)
      s+=20
    }
    const pace=speedAt(s)
    const interval=clamp(mix(2.04,1.19,clamp((s-138)/1490))*pace,28.6,36.4)+(r()-.5)*3.8
    let gift=type==='flight'?undefined:this.reward(s)
    let finish=s
    let rewardAt=s+13.5
    let rewardLane=lane,rewardHeight=1.04
    let after=interval
    switch(type){
      case 'pass':
      case 'express':{
        this.sign(s,lane,'pass')
        // Let a last-second dodge pass the *front* of the old lane.
        const old=entry
        const other=old===a?b:a
        if(type==='express'){
          this.obstacle('train',old,s,8.8)
          this.obstacle(zone===1?'tram':'bus',other,s+5.4,9.5)
        }else{
          this.vehicle(zone,old,s)
          this.vehicle(zone,other,s+1+r()*3.5)
        }
        this.line(lane,s-9.4,9)
        break
      }
      case 'hop':
      case 'duck':
      case 'hurdle':
      case 'duet':{
        const low=type==='duck'||type==='duet'
        this.sign(s,lane,low?'duck':'hop')
        this.obstacle(low?'slide':'jump',lane,s)
        if(type==='hurdle'){
          this.obstacle('jump',a,s)
          this.obstacle('jump',b,s)
        }else{
          this.vehicle(zone,a,s+1)
          if(!early)this.obstacle(low?'jump':'slide',b,s)
        }
        if(low)this.line(lane,s-7.6,7,.55)
        if(type==='duet'){
          finish=s+pace*1.09
          this.sign(finish,lane,'hop')
          this.obstacle('jump',lane,finish)
        }
        if(!low||type==='duet'){
          this.arc(lane,finish)
          after=Math.max(after,pace*1.415)
        }
        if(type!=='duck')rewardAt=finish+Math.max(13,pace*.84)
        break
      }
      case 'weave':{
        // Two cabs part, then close behind us. The taxi in the exit lane
        // has fully cleared before the second decision even at base speed.
        this.sign(s,lane,'pass')
        this.obstacle('taxi',a,s,5)
        this.obstacle('taxi',b,s+1.3,4)
        this.line(lane,s-8,6)
        const out=lane===0?(r()<.5?-1:1):0
        finish=s+Math.max(21.3,pace*1.067)
        this.sign(finish,out,'pass')
        this.vehicle(zone,lane,finish)
        this.obstacle('jump',-lane-out,finish)
        this.line(out,finish-7.4,7)
        rewardAt=finish+11
        rewardLane=out
        break
      }
      case 'fork':
      case 'taxi':
      case 'arch':{
        // The street stays open. Bank a few easy coins, or take the
        // adjacent skill line for the prize. Both rejoin on bare asphalt.
        this.sign(s,lane,'pass')
        this.line(lane,s-8,8)
        this.vehicle(zone,b,s+2)
        const tip=gift==='chime'?'chime':'flower'
        if(type==='arch'){
          this.obstacle('slide',a,s)
          this.line(a,s-7,6,.55)
          this.item(tip,a,s+8)
        }else{
          const cab=type==='taxi'
          this.obstacle(cab?'taxi':'jump',a,s,cab?11:0)
          this.arc(a,s+(cab?1.86:0),tip)
          after=Math.max(after,pace*1.44)
        }
        if(tip==='chime')gift=undefined
        break
      }
      case 'roof':
      case 'relay':
      case 'leap':{
        this.sign(s,lane,'roof')
        const leap=type==='leap'
        this.viaduct(lane,s,leap&&gift!=='chime'?gift:undefined)
        this.line(lane,s-10.4,4)
        const deck=shape.train.h+.93
        const end=s+shape.ramp.d+shape.train.d
        if(type==='roof'){
          // One ground bypass, with a shorter ribbon than the rooftop.
          const bypass=lane===0?a:b
          this.obstacle('train',bypass===a?b:a,s+4.2)
          this.line(bypass,s+4,7)
        }else{
          // A roof transfer can be taken with a sidestep or, across the
          // longer gap, a jump and a mid-air turn. Missing the turn is
          // harmless: the line straight ahead is always left empty.
          const front=leap?end+pace*.223:s+17.5
          this.obstacle('train',a,front)
          this.line(b,s+2,7)
          const prize=gift==='chime'?'chime':r()<.32?'box':'flower'
          if(leap)this.leap(lane,a,end,front,pace,prize)
          else{
            this.line(a,front+2.5,5,deck)
            this.item(prize,a,front+15.85,deck)
          }
          if(leap||gift==='chime')gift=undefined
        }
        finish=Math.max(...this.tail)
        // From 3.36 m the natural fall takes .48 s. Leave enough time
        // to spot a new lane and take off again after the landing.
        after=pace*1.27
        rewardAt=end-1.18
        rewardHeight=deck
        break
      }
      case 'flight':{
        // An optional take-off, not an automatic power-up on the ground.
        this.sign(s,lane,'flight')
        this.vehicle(zone,a,s)
        this.obstacle('jump',b,s+1)
        this.line(lane,s-10.5,2)
        this.arc(lane,s+3,'jet')
        after=Math.max(after,pace*1.42)
        break
      }
    }
    this.next=finish+after
    if(gift)this.item(gift,rewardLane,rewardAt,rewardHeight)
  }

  // The opening film was timed to these eight bars. Keep its marks separate
  // from the rotating live timetable, including when re-recording the film.
  private filmPhrase(){
    const n=this.row++,s=this.next
    this.next=s+clamp(mix(2.12,1.14,s/1700)*speedAt(s),28,36)
    switch(n){
      case 0:
        this.obstacle('jump',0,s);this.obstacle('tram',-1,s+1,12)
        this.arc(0,s);this.item('magnet',0,s+12)
        break
      case 1:
        this.obstacle('slide',0,s);this.obstacle('bus',1,s,9)
        this.line(0,s-7,6,.55)
        break
      case 2:
        this.viaduct(-1,s);this.line(-1,s-12.5,4)
        this.obstacle('train',0,s+4)
        this.next=Math.max(this.next+14,s+shape.ramp.d+shape.train.d+speedAt(this.next+14))
        break
      case 3:
        this.obstacle('taxi',1,s+2,13)
        this.line(0,s,7);this.item('double',0,s-6)
        break
      case 4:
        this.obstacle('taxi',-1,s);this.obstacle('bus',1,s+3,11.7)
        this.line(0,s-8,8);this.item('letter',0,s+14)
        break
      case 5:
        this.obstacle('taxi',-1,s);this.obstacle('slide',1,s+3)
        this.line(0,s-8,8);this.item('shoes',0,s+14)
        break
      case 6:
        this.obstacle('jump',0,s);this.obstacle('train',1,s+1,3.8)
        this.arc(0,s);this.item('box',0,s+14)
        break
      case 7:
        this.obstacle('tram',-1,s);this.obstacle('tram',1,s+3)
        this.line(0,s-8,8)
        break
    }
  }

  runway(at:number){
    const end=at+Math.max(28,speedAt(at)*1.47)
    while(this.next<end+104)this.pattern()
    // Cancel whole phrases. Half a ramp, a hanging arc or a second cab
    // from a weave must never survive on the approach to the landing.
    const clear=new Set<number>()
    for(const b of this.blocks)if(b.s+shape[b.kind].d>at-18&&b.s<end)clear.add(b.section)
    for(const b of this.blocks)if(clear.has(b.section))b.broken=true
    this.signals=this.signals.filter(s=>!clear.has(s.section))
    const first=this.signals.find(s=>s.at>=end)
    const lane=first?.lane??0
    for(const p of this.items)if(clear.has(p.section))p.got=true
    // Guide the final turn towards the *open* lane of the first intact
    // phrase, rather than an optional prize on a different roof.
    const length=Math.min(52,(first?.at??end)-at-13)
    this.line(lane,at+2.7,Math.floor(length/2.42))
    return lane
  }

  prolong(s:number){
    while(this.next<s+178)this.pattern()
    while(this.blocks.length&&this.blocks[0].s+shape[this.blocks[0].kind].d<s-16)this.blocks.shift()
    if(s>=this.prune){
      this.items=this.items.filter(i=>i.s>s-9&&!i.got)
      this.signals=this.signals.filter(a=>a.at>s-12)
      this.prune=s+24
    }
  }
}
