import {art,glyph,goodies,round} from './art'
import {word} from '../profile'
import {stub} from './ticket'
import {lapLength,lapsAt,lessonEnd,zones,type Power} from '../route'
import {beatBonus,chimeBonus,duration,type Run,type Cue} from '../run'
import {clamp} from '../math'
import {coach} from '../guide'

const powers:Power[]=['magnet','double','jet','shoes']
const districts=['MONG KOK','TEMPLE STREET','VICTORIA HARBOUR']

function write(e:HTMLElement,text:string){
  if(e.textContent!==text)e.textContent=text
}
function hint(dir:string,name:string,button:string){
  const icon=dir==='左右'?'across':'arrow'
  return `<kbd>${button}</kbd><span class="gesture" data-dir="${dir}">${glyph(icon)}${dir}滑</span>${name}`
}
const tips=[
  hint('上','跳跃','↑ W'),hint('下','翻滚','↓ S'),hint('左','向左变道','← A'),
  hint('右','向右变道','→ D'),hint('上','大跳','↑ W'),hint('左右','选一条星轨','← →'),
  hint('上','跳起拾取','↑ W'),hint('左','上车顶','← A'),hint('右','上车顶','→ D')
]
const boardCalls=['二段跳','流金加奖','磁吸','冲刺']

function destination(g:Run){
  const line=g.route.circuit
  return `<div class="rollsign"><b>${line.code}</b>
    ${line.names.slice(0,-1).join(glyph('arrow'))}
    <span>${line.job.title}</span></div>`
}

export class Hud {
  private zone:HTMLElement
  private meters:HTMLElement
  private score:HTMLElement
  private coins:HTMLElement
  private board:HTMLButtonElement
  private bells:HTMLElement
  private shield:HTMLElement
  private hint:HTMLElement
  private hintId=-1
  private ticket:HTMLElement
  private punchUntil=0
  private bonus:HTMLElement
  private beatUntil=0
  private sealUntil=0
  private bonusUntil=0
  private streak:HTMLElement
  private charge:CanvasRenderingContext2D
  private arc=-1
  private announcement:HTMLElement
  private expires=0
  private station:HTMLElement
  private stationUntil=0
  private double:HTMLElement
  private powers:{id:Power;root:HTMLElement;strip:HTMLElement;seconds:HTMLElement}[]=[]
  constructor(private root:HTMLElement,private g:Run,private novice:boolean,private winged:boolean){
    root.innerHTML=`${g.mode==='intro'?destination(g):''}<header class="run-bar">
      <div class="track">${round('pause','pause','暂停')}
        <div class="place"><span>${glyph('pin')}<b id="area"></b></span><strong id="meters"></strong></div>
      </div>
      <div class="points"><span><em id="x2" hidden>×2</em><b id="score">000000</b></span>
        <span class="amount">${art('coin')}<b id="coins">0</b></span>
        <span class="streak" hidden></span>
      </div>
    </header>
    <aside class="powers">${powers.map(id=>`<div id="p-${id}" hidden>${art(winged&&id==='jet'?'wing':id)}<div class="rail"><span></span></div><b></b></div>`).join('')}</aside>
    <button class="board-btn" data-do="ride" aria-label="使用滑板">
      <canvas class="orbit" width="240" height="240" aria-hidden="true"></canvas>${art('board')}
      <span class="shield"></span>
    </button>
    <div class="bell-pass" role="img" hidden>${art('chime')}<span></span><span></span><span></span></div>
    <div class="guide" hidden></div>
    <div class="punch" aria-live="polite" hidden></div>
    <div class="news" aria-live="polite">
      <section class="station" hidden></section>
      <section class="pickup" hidden></section>
    </div>
    <div class="extra"></div>`
    const get=(sel:string)=>root.querySelector<HTMLElement>(sel)!
    this.zone=get('#area');this.meters=get('#meters')
    this.score=get('#score');this.coins=get('#coins')
    this.double=get('#x2')
    this.board=get('.board-btn') as HTMLButtonElement
    this.bells=get('.bell-pass')
    this.shield=get('.shield')
    this.charge=root.querySelector<HTMLCanvasElement>('canvas.orbit')!.getContext('2d')!
    this.hint=get('.guide')
    this.ticket=get('.punch')
    this.streak=get('.streak')
    this.station=get('.news .station')
    this.announcement=get('.news .pickup')
    this.bonus=get('.extra')
    for(const id of powers) {
      this.powers.push({id,root:get('#p-'+id),strip:get('#p-'+id+' span'),seconds:get('#p-'+id+' b')})
    }
    this.paint()
  }
  private dial(progress:number,active:boolean){
    const units=Math.round(720*clamp(progress))
    const arc=active?-units:units
    if(arc===this.arc)return
    this.arc=arc
    const c=this.charge
    const start=-Math.PI/2
    c.clearRect(0,0,240,240)
    c.lineWidth=7
    c.lineCap='round'
    c.strokeStyle='#ffffff35'
    c.beginPath();c.arc(120,120,112,0,2*Math.PI);c.stroke()
    if(units===0)return
    c.strokeStyle=active?'#ffcf63':'#7cf5e5'
    c.beginPath();c.arc(120,120,112,start,start+units*Math.PI/360);c.stroke()
  }
  private post(content:string,seconds=1.34,kind=''){
    const box=this.announcement
    box.innerHTML=`<div class="${kind}">${content}</div>`
    box.hidden=false
    this.expires=this.g.time+seconds
  }
  cue(id:Cue){
    const g=this.g
    switch(id){
      case 'seal':
        this.bonus.innerHTML=`<span class="sealed">${g.job.seal}章 <em>+${g.jobPoints}</em></span>`
        this.bonusUntil=this.sealUntil=this.beatUntil=g.time+1.88
        break
      case 'beat':case 'skim':
        if(g.time<this.sealUntil)break
        this.bonus.innerHTML=`<span class="beat">${id==='skim'?'擦身':'正拍'} <em>+${beatBonus*g.multiplier}</em>${g.trickCoins?'<i>+'+g.trickCoins+' 星币</i>':''}</span>`
        this.beatUntil=g.time+.78
        this.bonusUntil=g.time+1.13
        break
      case 'coin':
        if(g.streak%10===0&&g.time>this.beatUntil){
          this.bonus.innerHTML=`<span>奖励 <em>+${10*g.multiplier}</em></span>`
          this.bonusUntil=g.time+1.13
        }
        break
      case 'stamp':
        this.ticket.replaceChildren(stub(g.stamp))
        this.ticket.hidden=false
        this.punchUntil=g.time+2.53
        break
      case 'district':
        // A flower or a power-up on the line must not erase the lap call.
        this.station.innerHTML=g.zone===g.route.circuit.start?
          `<div class="district loop"><span>${glyph('tram')} 香港环线 · ${zones[g.zone]}</span>绕港 ${lapsAt(g.distance)} 圈</div>`:
          `<div class="district"><span>${districts[g.zone]}</span>${zones[g.zone]}</div>`
        this.station.hidden=false
        this.stationUntil=g.time+(g.zone===g.route.circuit.start?2.45:2.12)
        break
      case 'jet':
        this.post(this.winged?art('wing')+'小翼，起飞！':art('jet')+goodies.jet,1.17)
        break
      case 'double':case 'magnet':case 'shoes':case 'board':
        this.post(art(id)+(id==='board'?boardCalls[g.deck]:goodies[id]),1.17)
        break
      case 'chime':{
        const full=this.bells.dataset.n==='3'
        const text=full?'叮叮铃 +'+chimeBonus*g.multiplier:
          g.chimes===3?'护身铃已就绪':'叮叮铃 '+g.chimes+' / 3'
        this.post(art('chime')+text,full?1.02:1.68,'chimed')
        break
      }
      case 'rescue':this.post(art('chime')+'叮叮！接住你了',1.75,'chimed');break
      case 'break':this.post(art('board')+'滑板帮你挡了一次！',1.61);break
      case 'stumble':this.post(art('jiaozi')+'车长追上来了！',1.67,'warning');break
      case 'flower':this.post(art(id)+goodies[id]+' +15');break
      case 'box':this.post(art(id)+'宝箱 ×'+g.boxes);break
      case 'letter':{
        const n=g.daily+g.letters
        this.post(art('letter')+`<b class="word">${word.slice(0,n)}<i>${word.slice(n)}</i></b>`+(n===word.length?' +180':''),1.96)
        break
      }
    }
  }
  paint(){
    const g=this.g
    if(this.bells.dataset.n!==String(g.chimes)){
      this.bells.dataset.n=String(g.chimes)
      this.bells.hidden=!g.chimes
      this.bells.setAttribute('aria-label',g.chimes===3?'叮叮铃已集满，可护身一次':'叮叮铃 '+g.chimes+' / 3')
    }
    const laps=lapsAt(g.distance)
    write(this.zone,laps?zones[g.zone]+' · '+laps+' 圈':zones[g.zone])
    write(this.meters,Math.floor(g.distance)+' m')
    write(this.score,Math.floor(g.score).toString().padStart(6,'0'))
    if(this.double.hidden!==(g.multiplier===1))this.double.hidden=g.multiplier===1
    if(this.coins.textContent!==''+g.coins){
      write(this.coins,''+g.coins)
      this.coins.classList.toggle('pulse',g.coins%2!==0)
    }
    const chain=g.chain
    if(chain>=5)write(this.streak,'连收 ×'+chain)
    if(this.streak.hidden!==(chain<5))this.streak.hidden=chain<5
    for(const p of this.powers){
      const t=g.power[p.id]
      if(p.root.hidden!==(t<=0))p.root.hidden=t<=0
      if(t<=0)continue
      const width=Math.round(100*t/duration[p.id])
      p.strip.style.transform='scaleX('+width*.01+')'
      write(p.seconds,''+Math.ceil(t))
    }
    const active=g.shield>0,cool=g.cooldown>0
    const state=g.sky?'sky':active?'on':cool?'cool':'ready'
    if(this.board.dataset.state!==state){
      this.board.dataset.state=state
      this.board.setAttribute('aria-label',active?'滑板生效中':cool?'滑板冷却中':'使用滑板')
    }
    if(this.board.disabled===g.boardReady)this.board.disabled=!g.boardReady
    const fraction=active?g.shield/18:cool?1-g.cooldown/g.coolingTime:1
    this.dial(fraction,active)
    write(this.shield,active||cool?Math.ceil(g.shield+g.cooldown)+'s':'')
    if(!this.announcement.hidden&&this.expires<g.time)this.announcement.hidden=true
    if(!this.station.hidden&&this.stationUntil<g.time)this.station.hidden=true
    if(this.bonusUntil&&g.time>=this.bonusUntil){this.bonus.replaceChildren();this.bonusUntil=0}
    if(!this.ticket.hidden&&g.time>=this.punchUntil)this.ticket.hidden=true
    let tip=-1,respond=false
    const s=g.distance
    if(g.mode==='play'){
      if(this.novice&&s<=lessonEnd){
        const hint=coach(g)
        tip=hint.tip;respond=hint.respond
      }
      const starBridge=g.job.key==='skyPrizes'&&!g.jobPoints
      if((this.novice||starBridge)&&s>lessonEnd&&s<lapLength&&this.ticket.hidden){
        if(g.sky&&g.power.jet>5.31&&g.power.jet<7.52)tip=5
        else if(!g.sky&&!g.airborne&&g.route.items.some(p=>p.kind==='jet'&&!p.got&&
          p.lane===g.lane&&p.s>s+g.speed*.12&&p.s<s+g.speed*.72))tip=6
      }
    }
    if(tip!==this.hintId){
      this.hintId=tip
      this.hint.hidden=tip===-1
      this.hint.innerHTML=tips[tip]??''
    }
    if(tip>=0)this.hint.classList.toggle('now',respond)
  }
}
