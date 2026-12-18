import reelUrl from '../assets/night-foley.wav'
import {clamp,span} from '../math'
import {pitch,type Pickup} from '../route'
import {wingPhase,type Run} from '../run'

// The printed transients, resonators and wind beds share a mono PCM reel.
// Granular layers contain these CC0 field recordings (no game audio rips):
// syncopika — https://opengameart.org/content/coin-sounds
// GboxMikeFozzy — https://opengameart.org/content/footsteps-0
// Iochi Glaucus — https://opengameart.org/content/fabric-rustling
// TinyWorlds — https://opengameart.org/content/stove-switch
// [offset, length] in source seconds, with resampling space between cuts.
const clips={
  coin0:[0,0.245], coin1:[0.27,0.245], coin2:[0.54,0.245],
  cloud:[0.81,0.245], crown:[1.08,0.36], draw:[1.46,0.152],
  foot0:[1.63,0.166], foot1:[1.82,0.166], foot2:[2.01,0.166],
  foot3:[2.2,0.166], land:[2.39,0.293], cut:[2.7,0.233],
  jump:[2.95,0.33], roll:[3.3,0.495], drop:[3.82,0.262],
  spring:[4.1,0.523], kickOn:[4.64,0.593], deckPop:[5.25,0.34],
  carve:[5.61,0.309], freewheel:[5.94,0.59], shell:[6.55,0.891],
  skate:[7.46,2.68], lift:[10.16,1.62], fan:[11.8,3],
  swoop:[14.82,1.71], touch:[16.55,0.63], magnet:[17.2,0.596],
  field:[17.82,1.52], key:[19.36,0.142], aperture:[19.52,0.249],
  pavement:[19.79,2.56], pass:[22.37,0.88], box:[23.27,0.576]
} as const
type Clip=keyof typeof clips
type Loop='pavement'|'skate'|'fan'|'field'

export async function loadFoley(){
  const response=await fetch(reelUrl)
  if(!response.ok)throw Error('夜跑音效未载入：'+response.status)
  const decoder=new OfflineAudioContext(1,1,32000)
  return decoder.decodeAudioData(await response.arrayBuffer())
}

const hits=['coin0','coin1','coin2'] as const
const steps=['foot0','foot1','foot2','foot3'] as const
// F# minor pentatonic. The arch keeps going up even on the way down.
const rates=(notes:number[])=>notes.map(n=>2**(n/12))
const vault=rates([0,3,5,7,10,12,15])
// On the long flight, breathe in four taps at a time. A quiet answering
// phrase replaces the very bright hurdle chime at ten pickups a second.
const flight=rates([0,2,3,2,0,-2,-5,-2])
const airPulse=[1,.685,.821,.644,.914,.694,.729,.669]

export class Foley {
  private street:GainNode
  private road:Bed
  private board:Bed
  private jet:Bed
  private magnet:Bed
  private lastCoin=-1
  private lastDraw=-1
  private skyStrike=0
  private toe=-1
  private landing=-1
  private jumpSection=-1
  private nextPass=0
  private changeAt=0
  private lastJet=0
  private flap=-1
  private quiet=false

  constructor(private c:AudioContext,private reel:AudioBuffer,private effects:AudioNode){
    this.street=c.createGain()
    this.street.connect(effects)
    this.road=new Bed(c,reel,this.street,'pavement')
    this.board=new Bed(c,reel,this.street,'skate')
    this.jet=new Bed(c,reel,this.street,'fan')
    this.magnet=new Bed(c,reel,this.street,'field')
  }
  // Offset is a delay, rate is a ratio. Cut on the sample clock, not a
  // setTimeout; fast pickups mustn't read into the next strike on the reel.
  play(name:Exclude<Clip,Loop>,gain:number,pan=0,rate=1,delay=0,ui=false){
    const c=this.c,[start,len]=clips[name],t=c.currentTime+delay
    const source=c.createBufferSource(),level=c.createGain()
    source.buffer=this.reel
    source.playbackRate.value=rate
    level.gain.value=gain
    source.connect(level)
    const bus=ui?this.effects:this.street
    if(pan){
      const place=c.createStereoPanner()
      place.pan.setValueAtTime(clamp(pan,-1,1),t)
      if(name==='draw')place.pan.linearRampToValueAtTime(pan*.1,t+.116)
      level.connect(place).connect(bus)
    }else level.connect(bus)
    source.start(t,start)
    source.stop(t+len/rate)
  }
  reset(){
    this.lastCoin=this.lastDraw=this.landing=this.toe=this.jumpSection=-1
    this.skyStrike=this.lastJet=this.changeAt=this.nextPass=0
  }
  collect(g:Run,p:Pickup){
    // The magnet moves a coin visually. Never classify it by the hand,
    // player Y, transformed Y, score streak or a train roof's altitude.
    const now=this.c.currentTime
    const gap=now-this.lastCoin
    this.lastCoin=now
    const side=.225*p.lane
    // A magnet can sweep two ribbons on the same frame. Separate attacks
    // on the audio clock without changing score or pickup timing.
    const clustered=gap<.034
    const scale=clustered?.56:1,delay=clustered?.014:0
    if(p.skyCoin){
      if(gap>.255)this.skyStrike=0
      const n=this.skyStrike++
      this.play('cloud',.256*scale*airPulse[n%8],side,flight[(n>>2)%8],delay)
      return
    }
    const step=p.arcStep
    if(step!==undefined&&g.jumped)this.jumpSection=p.section
    const jumping=step!==undefined&&this.jumpSection===p.section
    const tap=hits[g.coins%hits.length]
    this.play(tap,(jumping?.341:.282)*scale,p.pull>0?side*.57:side,jumping?vault[step]:1,delay)
    if(jumping&&step===6)this.play('crown',.081,-side,1,.038)
  }
  // A short inward pull leads the contact, only for off-lane or distant
  // coins. One draw per cluster leaves the metal attack intelligible.
  private draw(g:Run,now:number){
    if(!g.power.magnet||now-this.lastDraw<.237)return
    for(const p of g.route.items){
      if(!p.pull||p.got||p.s-g.distance>.6+.103*g.speed)continue
      const dx=p.lane*pitch-g.x
      if(Math.abs(dx)<1.1&&Math.abs(g.pickupHeight(p)-g.y-.97)<1.62)continue
      this.play('draw',.062,clamp(dx*.171,-.72,.72))
      this.lastDraw=now
      return
    }
  }
  jump(g:Run){
    this.play(g.shield?'deckPop':'jump',g.shield?.257:.213,g.lane*.121,g.power.shoes?1.095:1)
    if(g.power.shoes)this.play('spring',.152,g.lane*.21,1,.023)
  }
  land(g:Run){
    this.landing=g.time
    const force=span(4,15,-g.vy)
    this.play(g.shield?'deckPop':'land',(g.shield?.133:.083)+force*.074,g.lane*.15,g.ground>1?1.145:.947)
    if(g.shield)this.play('land',.062,0,.861)
    // A down-swipe aloft makes the body tuck only after ground contact.
    if(g.diving)this.play('roll',.121,0,1.114,.018)
  }
  step(g:Run){
    const heel=Math.floor((g.step-.193)/Math.PI)
    if(this.toe!==heel&&!g.sky&&!g.shield&&!g.airborne&&!g.sliding&&g.time-this.landing>.115){
      const i=(heel+4)%4
      const rate=(g.ground>1?1.167:1)+.027*(i%2)-.012
      this.play(steps[i],i<2?.071:.058,i%2?.107:-.107,rate)
    }
    this.toe=heel
    if(!g.sky&&g.distance>this.nextPass){
      for(const b of g.route.blocks){
        if(!b.approach||b.broken||Math.abs(b.s-g.distance-5)>1||b.lane===g.lane)continue
        this.nextPass=g.distance+28
        this.play('pass',.102,b.lane<g.lane?-.703:.703,b.kind==='taxi'?1.24:.971)
        break
      }
    }
  }
  frame(g:Run,winged:boolean){
    const now=this.c.currentTime
    const moving=g.mode==='play'&&!g.paused
    if(this.quiet!==g.paused){
      this.quiet=g.paused
      this.street.gain.setTargetAtTime(g.paused?0:1,now,.017)
      this.changeAt=0
    }
    if(moving){
      if(this.lastJet>1.69&&g.sky&&g.power.jet<=1.69)this.play('swoop',.138)
      // A single short, stereo fold of fabric at the midpoint of each
      // downstroke. Do not replay missed strokes on resume.
      const stroke=winged&&g.sky?Math.floor((wingPhase(g.clock)+Math.PI+.37)/(Math.PI*2)):-1
      if(stroke>=0&&this.flap>=0&&stroke!==this.flap){
        const gain=.048+.049*Math.abs(g.climb)+.019*Math.abs(g.lean)
        this.play('cut',gain,-.49,.686+.071*g.lean)
        this.play('cut',gain*.75,.49,.736-.071*g.lean,.036)
      }
      this.flap=stroke
      this.step(g)
      this.draw(g,now)
      this.lastJet=g.power.jet
    }
    if(now<this.changeAt)return
    this.changeAt=now+.026
    const idle=g.mode==='menu'||g.mode==='result'
    const speed=span(14.8,28,g.speed)
    const turn=Math.abs(g.lean)
    const riding=moving&&!g.sky&&g.shield>0
    const flying=moving&&g.sky
    const cruise=g.flightMix
    const steer=g.lean*.28+g.lane*.096
    const lift=g.climb
    const warning=span(2.86,.14,g.shield)*(.5+.5*Math.sin(g.clock*15))
    this.road.set(idle?.024:moving?(.049+.027*speed)*(1.-.86*cruise):0,
      .847+.357*speed+turn*.103,-.46*steer,now)
    this.board.set(riding?.091+.054*turn+.058*warning+.027*speed+.046*g.dash:0,
      .91+.097*speed+.13*turn+.083*warning+(g.airborne?.084:0)+.281*g.dash,steer,now)
    const breeze=winged?.254+.102*Math.cos(wingPhase(g.clock)):1
    this.jet.set(flying?(.069+.073*cruise+.046*lift+.041*turn)*span(0,.38,g.power.jet)*breeze:0,
      (winged?.617:.861)+.149*cruise+.221*lift+.064*turn,steer*.74,now)
    this.magnet.set(moving&&g.power.magnet>0?.044*(1.-.88*cruise)*span(0,.33,g.power.magnet):0,
      1.+.066*speed+.07*turn,-.41*steer,now)
  }
}

// Reuse a continuous, phase-matched loop per layer. Steer the pitch, stereo
// image and pressure together; pauses and power transitions don't retrigger it.
class Bed {
  private voice:AudioBufferSourceNode
  private volume:GainNode
  private place:StereoPannerNode
  private level=0
  private rate=1
  private pan=0
  constructor(c:AudioContext,reel:AudioBuffer,sink:AudioNode,id:Loop){
    const [start,length]=clips[id]
    const v=this.voice=c.createBufferSource()
    this.volume=c.createGain()
    this.volume.gain.value=0
    this.place=c.createStereoPanner()
    v.buffer=reel
    v.loop=true;v.loopStart=start;v.loopEnd=start+length
    v.connect(this.volume).connect(this.place).connect(sink)
    v.start(0,start)
  }
  set(gain:number,rate:number,pan:number,t:number){
    if(gain!==this.level){
      this.level=gain
      this.volume.gain.setTargetAtTime(gain,t,gain?.074:.041)
    }
    if(!gain)return
    if(Math.abs(rate-this.rate)>.0025){
      this.rate=rate
      this.voice.playbackRate.setTargetAtTime(rate,t,.068)
    }
    if(Math.abs(pan-this.pan)>.006){
      this.pan=pan
      this.place.pan.setTargetAtTime(pan,t,.053)
    }
  }
}
