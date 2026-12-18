import './store.css'
import type * as T from 'three'
import type {Sound} from '../audio/sound'
import type {View} from '../view'
import type {Profile} from '../profile'
import {decks} from '../art/decks'
import {glyph} from '../ui/art'
import {Counter,curtain} from './counter'
import {chimes,ending} from './ceremony'
import {giftModel} from './ring'
import {gifts,roseId} from './gifts'
import {nightWindow} from './window'
import {card,confirm,controls,showroom} from './slip'
import {letter} from './letter'

type Sheet='show'|'ask'|'story'|'letter'

export class Store {
  private board=-1
  private index:number
  private sheet:Sheet='show'
  private product?:T.Group
  private serial=0
  private busy=false
  private print=''
  private keepsake?:{id:string,date:number,printing:Promise<Blob|null>}
  private dirty=true
  private paused=false
  private time=0
  private first=false
  private opening=false
  private track?:HTMLInputElement
  private get gift(){return gifts[this.index]}
  private get duration(){return ending+(this.opening?curtain:0)}
  private get owned(){return !!this.profile.data.gifts[this.gift.id]}
  get unwrapping(){return this.sheet==='story'&&this.first}

  constructor(private root:HTMLElement,private view:View,private sound:Sound,
    private profile:Profile,private counter:Counter){
    const s=profile.data
    this.index=Math.max(0,gifts.findIndex(g=>!s.gifts[g.id]&&s.balance>=g.price))
    this.show()
  }
  static async prepare(view:View){
    return new Counter(view,await nightWindow())
  }
  private show(){
    this.serial++
    this.busy=false
    this.dirty=true
    this.sheet='show'
    this.track=undefined
    if(this.print)URL.revokeObjectURL(this.print)
    this.print=''
    const {root,counter,board}=this
    root.innerHTML=showroom(this.profile.data,this.gift,board)
    counter.frameIn(root.querySelector('.goods')!)
    counter.display(board,board===-1?this.product:undefined,this.gift.id===roseId)
    if(board<0&&this.owned&&!this.product)void this.retrieve()
  }
  private centreParcel(){
    const {root}=this
    const tab=root.querySelector<HTMLElement>('.parcels [aria-pressed=true]')
    if(tab){
      const row=tab.parentElement!
      row.scrollLeft=tab.offsetLeft-(row.clientWidth-tab.offsetWidth)/2
    }
  }

  private message(text:string,retry=false){
    const output=this.root.querySelector<HTMLOutputElement>('.store-notice')!
    output.hidden=false
    output.textContent=text
    if(retry)output.insertAdjacentHTML('beforeend','<button data-do="retry">重试</button>')
  }
  private async retrieve(){
    const n=++this.serial
    this.message('正在取出礼物…')
    try{
      const model=await giftModel(this.gift)
      if(n!==this.serial)return
      this.product=model
      this.counter.display(-1,model,this.gift.id===roseId)
      this.root.querySelector<HTMLElement>('.store-notice')!.hidden=true
      if(this.profile.data.jewel===this.gift.id)this.view.hero.wear(model)
    }catch{
      if(n===this.serial)this.message('礼物还在，模型没载入。',true)
    }
  }
  private ask(){
    this.sheet='ask'
    this.root.querySelector('main')!.inert=true
    this.root.insertAdjacentHTML('beforeend',confirm(this.gift,this.board))
    this.root.querySelector<HTMLButtonElement>('.order [data-do=close]')!.focus({preventScroll:true})
    this.sound.ui('tap')
    // Do the large canvas readback behind the order sheet, not in the
    // first few frames of the unwrapping. This is not a signed receipt.
    if(this.board===-1)void this.printLetter(this.profile.data.day)
    if(this.board===-1&&this.gift.id===roseId){
      const n=this.serial
      void giftModel(this.gift).then(model=>{
        if(this.serial===n&&this.sheet==='ask')return this.counter.rehearse(model)
      }).catch(()=>{
        if(n===this.serial&&this.sheet==='ask')this.orderStatus('连接中断，未扣款')
      })
    }
  }
  private cancel(){
    this.serial++
    this.busy=false
    this.sheet='show'
    this.root.querySelector('.order')!.remove()
    this.root.querySelector('main')!.inert=false
    this.sound.ui('back')
  }
  private orderStatus(text:string,busy=false){
    this.busy=busy
    this.root.querySelector<HTMLButtonElement>('.order [data-do=confirm]')!.disabled=busy
    this.root.querySelector<HTMLElement>('.order [role=status]')!.textContent=text
    if(!busy)this.sound.ui('locked')
  }
  private boardOrder(){
    const id=this.board
    if(!this.profile.select('board',id)){
      if(this.sheet==='ask')this.orderStatus('没能保存，未扣款')
      return
    }
    this.view.gear.select(id)
    this.sound.ui(this.sheet==='ask'?'pay':'equip')
    this.show()
  }

  // Resolve the model AND the first pose before taking any coins. Closing
  // the confirmation or changing a shelf invalidates the outstanding order.
  private async perform(first:boolean,wear:boolean){
    if(this.busy)return
    const {gift,counter,profile,view}=this
    const n=++this.serial
    let model:T.Group
    this.busy=true
    if(first)this.orderStatus('正在准备礼物…',true)
    try{
      model=await giftModel(gift)
      if(n!==this.serial)return
      if(gift.id===roseId)await counter.rehearse(model)
      if(n!==this.serial)return
    }catch{
      if(n!==this.serial)return
      this.busy=false
      if(first)this.orderStatus('礼物没载入，未扣款')
      else this.message('模型没载入，请再试一次。',true)
      return
    }
    this.busy=false
    if(first){
      const result=profile.redeem(gift.id)
      if(result==='owned'){this.show();return}
      if(result!=='opened'){
        this.orderStatus(result==='short'?'星币不足':result==='locked'?'尚未解锁':'没能保存，未扣款')
        return
      }
    }else if(wear&&!profile.wear(gift.id)){
      this.message('没能保存佩戴状态，请重试。')
      return
    }
    // A failed write must leave the box sealed even after switching aisles.
    this.product=model
    if(profile.data.jewel===gift.id)view.hero.wear(model)
    if(gift.id!==roseId){this.show();this.read();return}
    this.first=first
    this.opening=first&&!matchMedia('(prefers-reduced-motion:reduce)').matches
    this.sheet='story'
    // The first opening runs straight into the letter, even with reduced
    // motion. Only repeat viewings have a timeline or accept pause input.
    this.root.innerHTML=first?'':controls(this.duration)
    this.track=this.root.querySelector<HTMLInputElement>('[data-film]')??undefined
    this.time=0
    this.paused=false
    this.dirty=true
    if(this.opening)this.sound.ui('unwrap')
  }
  private freeze(active:boolean){
    if(!this.track)return
    this.paused=active
    const toggle=this.root.querySelector<HTMLButtonElement>('button[data-do=freeze]')!
    toggle.innerHTML=glyph(active?'play':'pause')
    toggle.setAttribute('aria-label',toggle.title=active?'继续':'暂停')
    this.track.parentElement!.classList.toggle('stopped',active)
  }
  seek(t:number){
    if(!this.track)return
    this.freeze(true)
    this.time=t
    this.dirty=true
  }
  private end(){
    this.show()
    if(this.first)this.read()
  }
  private read(){
    this.serial++
    this.busy=false
    this.sheet='letter'
    this.root.querySelector('main')!.inert=true
    const date=this.profile.data.gifts[this.gift.id]
    this.root.insertAdjacentHTML('beforeend',card(this.gift,date))
    this.sound.ui('postmark')
    this.root.querySelector<HTMLButtonElement>('.mail-tools [data-do=close]')!.focus({preventScroll:true})
    void this.develop()
  }
  private printLetter(date:number){
    const {gift,keepsake}=this
    // If midnight passed between confirmation and payment, use the date
    // actually signed in the save. Reprints during this visit can reuse it.
    if(keepsake?.id===gift.id&&keepsake.date===date)return keepsake.printing
    const printing=letter(gift,date).catch(()=>null)
    this.keepsake={id:gift.id,date,printing}
    return printing
  }
  private async develop(){
    const n=++this.serial
    const button=this.root.querySelector<HTMLButtonElement>('[data-do=print]')!
    button.disabled=true
    try{
      const blob=await this.printLetter(this.profile.data.gifts[this.gift.id])
      if(n!==this.serial)return
      if(!blob)throw Error('Postcard unavailable')
      const photo=this.root.querySelector<HTMLImageElement>('.letter')!
      photo.src=this.print=URL.createObjectURL(blob)
      photo.hidden=false
      photo.previousElementSibling!.setAttribute('hidden','')
      button.innerHTML='<span>保存明信片</span>'
    }catch{
      this.keepsake=undefined
      button.innerHTML='<span>重新印制</span>'
    }finally{button.disabled=false}
  }
  private collect(){
    if(!this.print){void this.develop();return}
    const link=document.createElement('a')
    link.href=this.print
    link.download='环线纪念礼 · '+this.gift.name+'.png'
    link.click()
    this.sound.ui('pay')
  }
  private browse(id:number){
    if(id===this.board)return
    this.board=id
    this.sound.ui('tap')
    this.show()
  }
  zoom(close=!this.counter.detail){
    if(this.sheet!=='show'||this.board!==-1||this.gift.id!==roseId||!this.owned||!this.product)return
    if(close===this.counter.detail)return
    this.counter.detail=close
    const toggle=this.root.querySelector<HTMLElement>('[data-do=zoom]')!
    toggle.innerHTML=close?glyph('full')+'全貌':glyph('detail')+'特写'
    toggle.setAttribute('aria-pressed',String(close))
    this.sound.ui('tap')
  }
  turn(dx:number,dy:number){
    if(this.sheet==='show')this.counter.turn(dx,dy)
  }
  tap(x:number,y:number){
    if(this.sheet!=='show'||this.busy||!this.counter.hit(x,y))return
    if(this.board>=0||this.owned&&this.gift.id!==roseId){this.act('spin');return}
    if(this.owned){this.zoom();return}
    // Even a direct tap on the gift stops at confirmation. If short,
    // point to the price rather than starting a run without asking.
    if(this.profile.data.balance>=this.gift.price){this.ask();return}
    this.sound.ui('locked')
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      this.root.querySelector('.postage strong')?.animate(
        [{scale:'1'},{scale:'1.12'},{scale:'1'}],{duration:486,easing:'ease-in-out'})
    }
  }
  direction(dx:number){
    if(this.sheet!=='show')return
    if(this.board===-1)this.turn(dx*.136,0)
    else this.browse((this.board+dx+decks.length)%decks.length)
  }
  act(name:string,button?:HTMLButtonElement):'back'|'run'|void{
    if(this.sheet==='story'){
      if(name==='freeze')this.freeze(!this.paused)
      if(name==='skip'||name==='close')this.end()
      return
    }
    if(this.sheet==='letter'){
      if(name==='close'){this.show();this.sound.ui('back')}
      if(name==='print')this.collect()
      return
    }
    if(this.sheet==='ask'){
      if(name==='close')this.cancel()
      if(name==='confirm'&&!this.busy){
        if(this.board===-1)void this.perform(true,true)
        else this.boardOrder()
      }
      return
    }
    switch(name){
      case 'close':return 'back'
      case 'earn':return 'run'
      case 'ask':this.ask();break
      case 'retry':void this.retrieve();break
      case 'gifts':this.browse(-1);break
      case 'boards':if(this.board===-1)this.browse(this.profile.data.board);break
      case 'deck':this.browse(Number(button!.dataset.id));break
      case 'fit':this.boardOrder();break
      case 'parcel':
        if(this.index===Number(button!.dataset.id))break
        this.index=Number(button!.dataset.id)
        this.product=undefined
        this.sound.ui('tap')
        this.show()
        break
      case 'spin':this.turn(.25,0);this.sound.ui('tap');break
      case 'zoom':this.zoom();break
      case 'orient':
        if(this.counter.detail)this.zoom()
        this.counter.reset()
        break
      case 'watch':if(this.owned)void this.perform(false,false);break
      case 'wear':
        if(this.profile.data.jewel===this.gift.id){
          if(!this.profile.wear('')){this.message('没能保存，请重试。');return}
          this.view.hero.wear()
          this.sound.ui('equip')
          this.show()
        }else if(this.owned)void this.perform(false,true)
        break
      case 'read':if(this.owned)this.read();break
    }
  }
  frame(dt:number,resize:boolean){
    if(this.sheet!=='story'){
      if((resize||this.dirty)&&gifts.length>1)this.centreParcel()
      if(this.sheet==='show'||resize||this.dirty)this.counter.draw(dt)
      this.dirty=false
      return
    }
    if(this.paused&&!resize&&!this.dirty)return
    const last=this.time
    if(!this.paused)this.time+=dt
    if(this.time>this.duration){this.end();return}
    if(!this.paused){
      for(const [s,cue] of chimes){
        const at=s+(this.opening?curtain:0)
        if(last<at&&this.time>=at)this.sound.ui(cue)
      }
    }
    if(this.track){
      this.track.value=String(this.time)
      this.track.style.setProperty('--played',(100*this.time/this.duration)+'%')
    }
    this.counter.play(this.time,this.dirty?0:dt,this.opening)
    this.dirty=false
  }
  dispose(){
    this.serial++
    if(this.print)URL.revokeObjectURL(this.print)
    this.counter.dispose()
  }
}
