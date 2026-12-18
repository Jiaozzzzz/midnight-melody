import type {Cue,Run} from '../run'
import {jadeDeck,type Save} from '../profile'
import type {Obstacle,Pickup} from '../route'
import {clamp} from '../math'
import {instruments,baseNote,type Bank,type Instrument} from './instruments'
import {score,signOff} from './score'
import {beats,coda,sixteenth} from '../coda'
import {Foley,loadFoley} from './foley'

export type Chime='tap'|'back'|'equip'|'pay'|'locked'|'prize'|'wave'|'rose'|'pause'|'resume'|'best'|'shutter'|'starlight'|'postmark'
  |'unwrap'|'ribbon'|'curl'|'setting'|'promise'
type Channel='music'|'effect'
const ratios=(notes:number)=>2**(notes/12)

function glide(param:AudioParam,level:number,now:number,response=.037){
  param.setTargetAtTime(level,now,response)
}
class Mixer {
  readonly ctx=new AudioContext({latencyHint:'interactive'})
  readonly master=this.ctx.createGain()
  private music=this.ctx.createGain()
  private effect=this.ctx.createGain()
  private echo=this.ctx.createGain()
  private presence=this.ctx.createBiquadFilter()
  private foley!:Foley
  private notes=new Map<AudioBufferSourceNode,AudioParam>()
  private record=false
  private next=0
  private tick=0
  private mixKey=''
  private mute=false
  constructor(private bank:Bank,settings:Save){
    const c=this.ctx
    const dynamics=c.createDynamicsCompressor()
    dynamics.threshold.value=-10.3
    dynamics.knee.value=9
    dynamics.ratio.value=4
    dynamics.attack.value=.004
    dynamics.release.value=.155
    // Leave a narrow pocket for the two attacks of a coin. Bass and
    // percussion keep their pulse, even through a full magnet sweep.
    this.presence.type='peaking'
    this.presence.frequency.value=1450
    this.presence.Q.value=.82
    this.music.gain.value=settings.music*.00496
    this.effect.gain.value=settings.effects*.01
    this.music.connect(this.presence).connect(this.master)
    this.effect.connect(this.master)
    this.master.gain.value=.788
    this.master.connect(dynamics)
    dynamics.connect(c.destination)
    // A dotted-eighth return darkens on each pass.
    const delay=c.createDelay(1),tone=c.createBiquadFilter(),loop=c.createGain()
    tone.type='lowpass';tone.frequency.value=2790
    delay.delayTime.value=3*sixteenth;loop.gain.value=.251
    this.echo.connect(delay).connect(tone).connect(loop).connect(delay)
    tone.connect(this.music)
  }
  // The first gesture should release the music, not open a sound device.
  // Start sources only here, so a newly opened tab is completely silent.
  start(reel:AudioBuffer){
    this.foley=new Foley(this.ctx,reel,this.effect)
    // A backgrounded tab can stop getting frames before the next mix.
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)glide(this.master.gain,0,this.ctx.currentTime,.015)
      this.mixKey=''
    })
  }
  private note(kind:Instrument,channel:Channel,at:number,pitch:number,level:number,duration?:number,pan=0,send=0){
    const c=this.ctx,o=c.createBufferSource(),amp=c.createGain()
    const sample=o.buffer=this.bank[kind]
    const root=baseNote[kind]??0
    const ratio=ratios(pitch-root)
    o.playbackRate.value=ratio
    const end=Math.min(sample.duration/ratio,duration??sample.duration/ratio)
    const attack=Math.min(end*.19,kind==='pad'?.239:kind==='lead'?.018:kind==='bass'?.006:.0022)
    const release=kind==='pad'?.478:kind==='lead'?.104:kind==='bass'?.026:.061
    amp.gain.value=0
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(level,at+attack)
    amp.gain.setValueAtTime(level,at+Math.max(attack,end-release))
    amp.gain.exponentialRampToValueAtTime(.0001,at+end)
    o.connect(amp)
    let last:AudioNode=amp
    if(pan!==0){
      const place=c.createStereoPanner()
      place.pan.value=clamp(pan,-1,1);amp.connect(place);last=place
    }
    last.connect(this[channel])
    if(send>0){
      const fx=c.createGain();fx.gain.value=send;last.connect(fx).connect(this.echo)
    }
    if(channel==='music'){
      this.notes.set(o,amp.gain)
      o.onended=()=>{this.notes.delete(o)}
    }
    o.start(at)
    o.stop(at+end+.003)
  }
  private downbeat(t:number,ending=false){
    // The sequencer looks ahead. Cancel unheard attacks and taper the
    // voices that are already ringing, including a held pad or bass.
    const out=t+(ending?.148:.033)
    for(const [source,gain] of this.notes){
      const level=gain.value
      gain.cancelScheduledValues(t)
      gain.setValueAtTime(level,t)
      if(level&&ending)source.playbackRate.exponentialRampToValueAtTime(source.playbackRate.value*.628,out)
      gain.linearRampToValueAtTime(0,out)
      source.stop(level?out:t)
    }
    this.notes.clear()
    this.record=false
    this.tick=ending?-beats.end:0
    this.next=t+.009
  }
  private play=(id:Instrument,t:number,n:number,v:number,len?:number,pan?:number,send?:number)=>{
    this.note(id,'music',t,n,v,len,pan,send)
  }
  private tone(hz:number,to:number,after:number,len:number,vol:number,type:OscillatorType='sine',pan=0){
    const c=this.ctx,at=c.currentTime+after
    const o=c.createOscillator(),amp=c.createGain()
    o.type=type
    o.frequency.setValueAtTime(hz,at)
    o.frequency.exponentialRampToValueAtTime(to,at+len)
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(vol,at+Math.min(.028,len*.12))
    amp.gain.exponentialRampToValueAtTime(.0001,at+len)
    const p=c.createStereoPanner();p.pan.value=pan
    o.connect(amp).connect(p).connect(this.effect)
    o.start(at);o.stop(at+len+.01)
  }
  private air(from:number,to:number,seconds:number,gain:number,travel=0,after=0){
    const c=this.ctx,at=c.currentTime+after
    const src=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain()
    src.buffer=this.bank.noise
    f.type='bandpass';f.Q.value=.84
    f.frequency.setValueAtTime(from,at)
    f.frequency.exponentialRampToValueAtTime(to,at+seconds)
    const p=c.createStereoPanner()
    p.pan.setValueAtTime(-travel*.55,at);p.pan.linearRampToValueAtTime(travel,at+seconds)
    v.gain.setValueAtTime(0,at)
    v.gain.linearRampToValueAtTime(gain,at+seconds*.236)
    v.gain.exponentialRampToValueAtTime(.0001,at+seconds)
    src.connect(f).connect(v).connect(p).connect(this.effect)
    src.start(at);src.stop(at+seconds+.01)
  }
  private chord(notes:number[],gap=.065,vol=.203,id:Instrument='glass',length=.447){
    const now=this.ctx.currentTime
    for(let i=0;i<notes.length;i++){
      this.note(id,'effect',now+i*gap,notes[i],vol,length,(i%2?.143:-.143))
    }
  }
  private ding(side:number,level=1){
    const t=this.ctx.currentTime
    this.note('bell','effect',t,0,.239*level,1.784,side)
    this.note('bell','effect',t+.207,.18,.189*level,1.569,side*.78)
  }
  ui(id:Chime){
    switch(id){
      case 'tap':this.foley.play('key',.174,0,1,0,true);break
      case 'back':this.foley.play('key',.143,0,.817,0,true);break
      case 'wave':this.chord([76,81,85],.089,.14);break
      case 'unwrap':
        this.foley.play('key',.155,0,.83,0,true)
        this.air(525,3847,.651,.097,.39)
        this.chord([57,64,73],.113,.125,'pluck',.784)
        break
      case 'ribbon':
        this.air(1322,5777,.738,.067,-.37)
        this.chord([76,73,69],.138,.094,'keys',.89)
        break
      case 'curl':
        this.chord([73,78,81,85],.165,.112,'glass',.871)
        break
      case 'setting':
        this.foley.play('key',.109,-.17,1.48,0,true)
        this.note('glass','effect',this.ctx.currentTime+.035,88,.16,.912,-.169)
        break
      case 'promise':
        this.chord([57,64,71,73],.064,.101,'keys',1.476)
        this.chord([76,81,85],.189,.123,'glass',1.172)
        break
      case 'starlight':
        this.foley.play('key',.124,-.35,1.17,0,true)
        for(const [i,n] of [73,76,78,85].entries()){
          this.note('glass','effect',this.ctx.currentTime+.059+i*.087,n,.116-i*.007,.586,-.44+i*.257)
        }
        break
      case 'rose':
        this.chord([69,73,80,83],.118,.127,'keys',.931)
        this.note('glass','effect',this.ctx.currentTime+1.69,88,.164,.73,-.156)
        break
      case 'shutter':this.foley.play('aperture',.285,0,1,0,true);break
      case 'postmark':
        this.foley.play('land',.251,.253,.747,0,true)
        this.foley.play('key',.183,.27,.843,.012,true)
        this.note('glass','effect',this.ctx.currentTime+.059,85,.104,.65,.196)
        break
      case 'equip':this.chord([69,73,76],.061,.151,'pluck');break
      case 'pay':this.chord([69,73,76,81,85,88],.058,.231);break
      case 'locked':this.chord([61,57],.088,.186,'keys',.263);break
      case 'pause':this.chord([78,73],.075,.196,'keys',.346);break
      case 'resume':this.chord([73,78],.056,.165,'keys',.277);break
      case 'prize':this.chord([69,73,76,81,85],.084,.232,'glass',.914);this.air(342,3611,.497,.144);break
      case 'best':
        // The high answer belongs to the score. Leave a short pair of
        // pinpricks on the effects slider, not a second victory jingle.
        this.record=true
        this.chord([81,85],.098,.112,'glass',.365)
        break
    }
  }
  ignite(id:number,full:boolean){
    const t=this.ctx.currentTime
    // Same latch at the workbench and on the street. The board's
    // signature follows the latch instead of covering the initial kick.
    this.foley.play('kickOn',full?.326:.258,0,1,0,!full)
    if(id===jadeDeck){
      // Two tiny porcelain taps split out from the keel. Resist the urge
      // to raise the whole effect: leave the low, short launch transient free.
      const level=full?1:.672
      this.tone(172,59,.014,.282,.221*level)
      this.air(307,2287,.498,.166*level,.64,.034)
      this.air(1691,441,.696,.101*level,-.591,.119)
      this.note('glass','effect',t+.09,81,.127*level,.512,-.427)
      this.note('glass','effect',t+.163,88,.12*level,.596,.427)
      this.note('keys','effect',t+.241,73,.114*level,.823)
    }else if(id===1){
      for(const [i,n] of [88,85,81].entries()){
        this.note('pluck','effect',t+.081+i*.058,n,.134-i*.016,.328,Math.cos(i*2.26)*.566)
      }
    }else if(id===2){
      this.tone(511,1197,.078,.124,.083,'sine',-.521)
      this.tone(685,1754,.173,.145,.072,'sine',.472)
      this.note('keys','effect',t+.115,69,.116,.576,-.146)
    }else{
      this.note('glass','effect',t+.157,83,.093,.411,.179)
    }
  }
  takeWing(winged:boolean,full:boolean){
    const t=this.ctx.currentTime
    if(winged){
      const level=full?1:.674
      this.foley.play('jump',.151*level,-.146,.764,0,!full)
      this.air(208,1741,.959,.216*level,-.56)
      this.air(2603,450,.822,.126*level,.62,.314)
      this.tone(132,339,.029,.361,.089*level)
      for(const [i,n] of [66,73,81,85].entries()){
        this.note(i>1?'glass':'pluck','effect',t+.063+[0,.154,.338,.585][i],n,
          (.166-.017*i)*level,.874,Math.sin(4.4*i)*.427)
      }
    }else{
      this.foley.play('lift',full?.395:.239,0,1,0,!full)
      this.note('pluck','effect',t+.311,73,.108,.413,-.23)
      this.note('glass','effect',t+.517,85,.098,.562,.29)
    }
  }
  cue(g:Run,id:Cue,source:Pickup|Obstacle|undefined,settings:Save){
    const t=this.ctx.currentTime
    const side=(source?.lane??0)*.52
    switch(id){
      case 'go':
        this.downbeat(t)
        this.foley.reset()
        this.ding(-.26)
        this.air(225,2481,1.2,.113,.46,.429)
        break
      case 'coin':
        if(source?.kind!=='coin')break
        this.foley.collect(g,source)
        if(this.effect.gain.value>.015){
          const dip=this.presence.gain
          dip.cancelScheduledValues(t)
          glide(dip,-1.65*this.effect.gain.value,t,.012)
          glide(dip,0,t+.057,.076)
        }
        break
      case 'left':case 'right':
        this.foley.play(g.sky||g.shield?'carve':'cut',g.sky?.178:.163,id==='left'?-.66:.66,g.sky?.823:1)
        break
      case 'up':this.foley.jump(g);break
      case 'down':this.foley.play(g.diving?'drop':'roll',g.diving?.191:.137);break
      case 'land':this.foley.land(g);break
      case 'skim':
        this.air(3462,257,.276,.167,Math.sign(side-g.x*.17)*.763)
        this.note('pluck','effect',t,79,.11,.246,side)
        this.note('glass','effect',t+.069,86,.153,.338,-side)
        break
      case 'seal':this.ui('postmark');break
      case 'beat':this.note('clap','effect',t,4,.072,.138,side);break
      case 'bell':this.ding(side);break
      case 'stumble':
        this.tone(359,94,0,.33,.17,'triangle')
        this.note('clap','effect',t,-4,.279)
        this.ding(-.43);break
      case 'bump':{
        this.downbeat(t,true)
        const gate=source?.kind==='jump'||source?.kind==='slide'
        this.note('felt','effect',t,0,.639)
        this.note('rail','effect',t+.006,gate?0:-6,gate?.314:.236,.262,side*.295)
        this.foley.play('key',.186,-.203,.691,.017)
        if(source&&!gate)this.note('bell','effect',t+.031,-12,.102,.638,side*.482)
        this.air(832,181,.44,.298,-.276,.023)
        this.foley.play('cut',.068,.34,.727,.287)
        this.air(2162,376,.447,.143,.38,.344)
        break
      }
      case 'sit':
        this.note('felt','effect',t,8,.293,.271)
        this.foley.play('land',.068,-.151,.82)
        this.foley.play('roll',.049,.174,.931,.036)
        this.foley.play('foot1',.101,.208,1.125,.178)
        break
      case 'perch':
        this.foley.play('deckPop',.127,.087,1.325)
        this.foley.play('key',.161,-.212,1.142,coda.hop-coda.perch)
        break
      case 'finish':
        this.foley.play('cut',.122,-.307,1.31)
        break
      case 'board':this.ignite(g.deck,true);break
      case 'rebound':this.chord([83,90],.06,.107,'glass',.452);break
      case 'chime':
        this.chord(g.chimes===3?[76,83,88,95]:g.chimes===2?[76,83,88]:[76,83],.092,.139,'glass',.645)
        break
      case 'rescue':
        this.ding(.204,.64)
        this.chord([71,76,78,83],.076,.161,'pluck',.539)
        break
      case 'endBoard':this.foley.play('freewheel',.174);break
      case 'break':this.foley.play('shell',.35,side*.51);break
      case 'jet':this.takeWing(settings.flight===0,true);break
      case 'endJet':
        this.foley.play('touch',.24)
        if(g.shield)this.foley.play('deckPop',.123,0,1,.063)
        break
      case 'letter':this.chord([73,76,81,85],.069,.215);break
      case 'stamp':this.chord([73,81,83,88,85],.116,.211,'glass',.969);break
      case 'flower':this.chord([76,81,88],.084,.224,'glass',.625);break
      case 'box':this.foley.play('box',.295,side*.48);break
      case 'magnet':this.foley.play('magnet',.308,side*.394);break
      case 'double':this.chord([73,85,76,88],.076,.217);break
      case 'shoes':this.chord([64,68,69,71,73],.048,.23,'pluck');break
      case 'district':
        if(g.zone===g.route.circuit.start){
          this.ding(.253,.78)
          this.note('pluck','effect',t+.36,73,.126,.47,-.22)
          this.note('glass','effect',t+.54,78,.12,.61,-.11)
        }else this.chord([66,73,78],.139,.152,'glass',.702)
        break
    }
  }
  frame(g:Run,settings:Save){
    const now=this.ctx.currentTime
    const muted=!settings.sound||document.hidden
    const moving=g.playing&&!g.paused
    const key=[muted,g.paused,g.mode,settings.music,settings.effects].join(':')
    if(key!==this.mixKey){
      this.mixKey=key
      this.mute=muted
      glide(this.master.gain,muted?0:.81,now)
      glide(this.music.gain,settings.music*.01*(g.paused?.134:moving?.96:.496),now,.099)
      glide(this.effect.gain,settings.effects*.01,now)
    }
    this.foley.frame(g,settings.flight===0)
    if(this.mute||g.paused||this.ctx.state!=='running')return
    if(this.tick<0&&g.finale<0)this.downbeat(now)
    if(this.next<now-.118){
      this.next=now+.014
      if(this.tick<0){
        // The tab may have been hidden. Resume on the visible gesture,
        // never play a backlog of landings or hold up a retry.
        const step=Math.ceil(g.finale/sixteenth)
        this.tick=Math.min(0,step-beats.end)
        this.next+=step*sixteenth-g.finale
      }
    }
    while(this.next<now+.183){
      if(this.tick<0)signOff(this.tick+beats.end,this.next,this.record,this.play)
      else score(this.tick,this.next,moving,g.zone,g.sky,this.play)
      this.tick++
      this.next+=sixteenth
    }
  }
}

export class Sound {
  private bank=typeof AudioBuffer!=='undefined'?instruments():null
  private mixer?:Mixer
  private started=false
  private reel?:AudioBuffer
  private state:'ready'|'loading'|'retry'|'unsupported'='loading'
  get status(){return this.state}
  readonly ready:Promise<void>
  constructor(private settings:Save){
    this.ready=this.load()
  }
  private device(){
    return this.mixer??=new Mixer(this.bank!,this.settings)
  }
  private unlock(){
    const mixer=this.device()
    if(mixer.ctx.state!=='running')void mixer.ctx.resume()
    return mixer
  }
  async load(){
    if(!this.available){this.state='unsupported';return}
    const retry=this.state==='retry'
    this.state='loading'
    try{
      // A retry is a fresh touch gesture. Open the device before any
      // network wait; the phone may withdraw activation before it ends.
      if(retry)this.unlock()
      const reel=await loadFoley()
      if(this.settings.sound)this.device()
      this.reel=reel
      this.state='ready'
    }catch(error){
      // A dropped sound download must not reject the 3D loading curtain.
      this.state='retry'
      console.warn('声音未载入，可点喇叭重试',error)
    }
  }
  awaken=()=>{
    if(!this.settings.sound||!this.bank||!this.reel)return
    const mixer=this.unlock()
    if(!this.started){
      mixer.start(this.reel)
      this.started=true
    }
  }
  get available(){return !!this.bank&&typeof AudioContext!=='undefined'&&typeof OfflineAudioContext!=='undefined'}
  frame(g:Run){if(this.started)this.mixer?.frame(g,this.settings)}
  cue(g:Run,id:Cue,source?:Pickup|Obstacle){
    if(this.settings.sound&&this.started)this.mixer?.cue(g,id,source,this.settings)
  }
  audition(key:'board'|'flight',id:number){
    if(!this.settings.sound||!this.started)return
    if(key==='flight')this.mixer?.takeWing(id===0,false)
    else this.mixer?.ignite(id,false)
  }
  ui(id:Chime){if(this.settings.sound&&this.started)this.mixer?.ui(id)}
}
