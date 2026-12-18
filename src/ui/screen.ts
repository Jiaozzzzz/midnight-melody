import {buttons,controls} from '../input'
import {Profile,milestones,prices,jadeDeck,giftUnlocked,type Shelf,type Settlement,type Quality} from '../profile'
import type {Run,Cue} from '../run'
import type {View} from '../view'
import type {Sound,Chime} from '../audio/sound'
import type {Display} from '../display'
import {Hud} from './hud'
import {glyph,number,round,art} from './art'
import type {Store} from '../market/store'
import type {Delivery} from '../market/delivery'
import {gifts} from '../market/gifts'
import {Marquee} from './marquee'
import {lessonEnd} from '../route'
import {looks} from '../art/wardrobe'
import {street,shop,stats,daily,trialLabel,detailLabel,darkroom,poseLabel,sealText} from './street'
import {ticket,renderTicket,keep,type Ticket} from './ticket'
import {card,options,manual,pause,leave,summary,prizes} from './cards'

type Dialog='ticket'|'settings'|'help'|'daily'|'stats'|'exit'|'prizes'
type Panel=Dialog|Shelf|'photo'|'store'
const isShelf=(name:string):name is Shelf=>name==='look'||name==='board'||name==='flight'
export class Screen {
  readonly marquee:Marquee
  private stack:Panel[]=[]
  private page=''
  private selection=0
  private borrowed=false
  private delivery?:Promise<Delivery|null>
  private arrival?:{parcel:Delivery;button:HTMLElement;icon:HTMLElement}
  private souvenir:Ticket=0
  private postcard=false
  private hud?:Hud
  private store?:Store
  private visit=0
  private settled?:Settlement
  private fps=document.createElement('output')
  private status=document.createElement('output')
  private hide=0
  private shooting=false
  private count?:HTMLElement
  private receiptSize:ResizeObserver
  constructor(private root:HTMLElement,world:HTMLCanvasElement,private run:Run,private view:View,
      private profile:Profile,private sound:Sound,private display:Display){
    this.marquee=new Marquee(()=>view.frameMenu())
    this.receiptSize=new ResizeObserver(()=>{
      const header=root.querySelector('header')
      const scores=root.querySelector<HTMLElement>('.results')
      // Measure the layout, not the scale/translate used by the reveal.
      if(header&&scores)view.frameResult(header.offsetTop+header.offsetHeight,scores.offsetTop)
    })
    this.fps.className='meter'
    this.status.className='toast'
    this.status.setAttribute('role','status')
    this.fps.hidden=this.status.hidden=true
    document.body.append(this.fps,this.status)
    const button=(b:HTMLButtonElement)=>{b.blur();this.action(b.dataset.do!,b)}
    buttons(root,button)
    root.addEventListener('input',e=>{
      const slider=e.target
      if(!(slider instanceof HTMLInputElement))return
      if(slider.hasAttribute('data-film')){this.store?.seek(slider.valueAsNumber);return}
      const key=slider.dataset.level as 'music'|'effects'
      profile.data[key]=slider.valueAsNumber
      slider.style.setProperty('--amount',slider.value+'%')
      slider.nextElementSibling!.textContent=slider.value
    })
    root.addEventListener('change',e=>{
      if(!(e.target instanceof HTMLInputElement)||!e.target.dataset.level)return
      profile.save()
      if((e.target as HTMLElement).dataset.level==='effects')sound.ui('tap')
    })
    controls(world,root,{
      canRide:()=>run.mode==='play'&&!run.paused&&!this.current&&run.boardReady,
      primary:()=>{
        if(this.store){this.store.act('freeze');return}
        if(this.current==='photo')void this.takePhoto()
        if(this.current)return
        if(run.mode==='menu'||run.mode==='result')this.start()
        else if(run.paused)this.pause()
      },
      move:a=>{
        if(this.store){
          if(a==='left'||a==='right')this.store.direction(a==='left'?-1:1)
          if(a==='board')this.store.act('freeze')
          return
        }
        if(this.current==='photo'){
          if(a==='left'||a==='right')view.turn+=(a==='left'?-1:1)*Math.PI/8
          if(a==='board')void this.takePhoto()
          return
        }
        if(this.current){
          if(view.preview&&(a==='left'||a==='right')){
            const n=prices[view.preview].length
            this.preview(view.preview,(this.selection+(a==='left'?n-1:1))%n)
            this.choiceSound()
            this.page=''
          }
        }else run.action(a)
      },
      pause:()=>this.current?this.action('close'):this.pause(),
      inactive:()=>{if(run.playing&&!run.paused)this.pause()},
      turn:(dx,dy)=>{
        if(this.store){this.store.turn(dx,dy);return true}
        if(!view.preview)return false
        view.rotateLook(dx,dy)
        return true
      },
      detail:active=>{
        if(this.store){this.store.zoom(active);return}
        if(view.preview==='look'&&active!==view.detail)this.action('detail')
      },
      hover:(x,y)=>{
        if(this.current==='store')return
        if(!view.studio.active)view.hero.gaze(x,y)
        this.marquee.follow(x,y)
      },
      tap:(x,y)=>{
        if(this.store){this.store.tap(x,y);return}
        if(run.mode==='result'&&!this.current){
          if(view.chaser.touched(x,y,view.camera)&&run.salute())sound.ui('postmark')
          return
        }
        if(run.mode!=='menu'||view.hero.trial||this.current&&view.preview!=='look')return
        if(!this.current&&this.arrival?.parcel.hit(x,y)){this.action('store');return}
        if(!this.current&&this.marquee.touch(x,y)){
          sound.ui('starlight')
          return
        }
        const keepsake=view.hero.touchedKeepsake(x,y,view.camera)
        const onModel=y>.076&&y<.9&&Math.abs(x-(innerWidth>innerHeight&&!view.studio.active?.667:.5))<.21
        if((keepsake||onModel)&&view.hero.hello(keepsake)){
          sound.ui(keepsake?(view.hero.wearing?'promise':'rose'):'wave')
        }
      }
    })
    this.equip()
    // Rasterise the two portrait tiles and camera controls behind the
    // loading curtain. The first visible page replaces this inert sheet.
    const s=profile.data
    root.innerHTML='<div inert>'+shop(s,'look',s.look,false,false)+
      shop(s,'board',s.board,false,false)+darkroom(true,false,s.look===1,false)+'</div>'
  }
  private get current(){return this.stack.at(-1)}
  private async deliver(){
    const ready=this.delivery
    this.delivery=undefined
    const button=this.root.querySelector<HTMLElement>('.dock [data-do=store]')
    if(!button)return
    const icon=button.querySelector<HTMLElement>('.art')!
    button.classList.add('incoming')
    const parcel=await ready
    if(!button.isConnected)return
    if(!parcel){this.land(button);return}
    this.sound.ui('starlight')
    this.arrival={parcel,button,icon}
  }
  private land(button?:HTMLElement){
    this.arrival=undefined
    this.root.style.removeProperty('--parcel-light')
    if(!button)return
    button.classList.replace('incoming','delivered')
    this.sound.ui('postmark')
  }
  drawDelivery(dt:number){
    if(!this.arrival)return
    const {parcel,button,icon}=this.arrival
    const light=parcel.draw(icon,dt)
    if(light)this.root.style.setProperty('--parcel-light',light)
    else this.land(button)
  }
  // Restore only after the opening has handed over its exact match frame.
  // A missing optional asset must neither block entry nor hide the rose.
  async restoreJewelry(){
    const s=this.profile.data
    if(!giftUnlocked(s))return
    const gift=gifts.find(g=>g.id===s.jewel&&s.gifts[g.id])
    if(!gift)return
    try{
      const {giftModel}=await import('../market/ring')
      const ring=await giftModel(gift)
      if(s.jewel===gift.id)this.view.hero.wear(ring)
    }catch{
      if(this.run.mode==='menu'&&!this.current)this.notify('戒指未载入')
    }
  }
  private async shopfront(){
    const visit=++this.visit
    const print=(failed=false)=>{
      this.root.innerHTML=`<div class="curtain"><section class="panel">
        ${round('close','back','返回')}<h2 role="status">${art('gift')} ${failed?'暂时无法打开':'正在开门…'}</h2>
        ${failed?'<button class="cta" data-do="reload"><span>重试</span></button>':''}
      </section></div>`
    }
    print()
    try{
      const {Store}=await import('../market/store')
      if(this.visit!==visit)return
      const counter=await Store.prepare(this.view)
      if(this.visit!==visit){counter.dispose();return}
      this.store=new Store(this.root,this.view,this.sound,this.profile,counter)
    }catch{
      if(this.visit===visit)print(true)
    }
  }
  // The album sheet covers a still of the last street frame. Only the
  // changing room, product trials and camera need a live 3D backdrop.
  get holdingScene(){
    const panel=this.current
    return this.run.paused||!!panel&&panel!=='photo'&&!isShelf(panel)
  }
  private equip(){
    const {view,profile:{data:s}}=this
    view.preview=undefined
    view.frameLook(false)
    view.hero.trial=false
    view.gear.select(s.board)
    view.gear.flight=s.flight
    view.hero.change(s.look)
    view.turn=view.turn%(2*Math.PI)
    if(Math.abs(view.turn)>Math.PI)view.turn-=Math.sign(view.turn)*2*Math.PI
  }
  private preview(key:Shelf,id:number){
    this.selection=id
    this.view.preview=key
    if(key==='look')this.view.hero.change(id)
    else if(key==='flight'){
      this.view.gear.flight=id
      if(this.view.hero.trial)this.view.turn=id===0?-.897:2.631
    }else this.view.gear.select(id)
  }
  private choiceSound(){
    const key=this.view.preview
    if(this.view.hero.trial&&(key==='board'||key==='flight'))this.sound.audition(key,this.selection)
    else this.sound.ui('tap')
  }
  private boardIcon(){
    const selected=this.borrowed?jadeDeck:this.profile.data.board
    this.root.dataset.jade=String(selected===jadeDeck)
    this.root.style.setProperty('--equipped',selected===jadeDeck?'0%':selected*50+'%')
  }
  private start(borrow=false){
    this.equip()
    this.borrowed=borrow
    if(borrow)this.view.gear.select(jadeDeck)
    const seed=this.profile.depart()
    this.settled=undefined
    this.stack.length=0
    const {letters,longest}=this.profile.data
    this.run.reset('intro',letters,seed,longest<lessonEnd?'learn':'live')
    this.run.deck=this.view.gear.selection
    if(borrow)this.run.action('board')
    this.status.hidden=true
  }
  private home(){
    this.borrowed=false
    this.equip()
    this.stack.length=0
    this.profile.refreshDate()
    this.run.reset('menu')
    this.view.hero.gaze(0,0)
  }
  private pause(){
    const g=this.run
    if(!g.playing)return
    g.togglePause()
    this.sound.ui(g.paused?'pause':'resume')
  }
  private action(name:string,button?:HTMLButtonElement){
    const {run:g,sound,profile,view}=this
    const s=profile.data
    if(name!=='settle')this.status.hidden=true
    if(this.current==='store'){
      if(!this.store&&name==='reload'){void this.shopfront();return}
      const route=this.store?this.store.act(name,button):name==='close'?'back':undefined
      if(!route)return
      this.visit++
      this.store?.dispose()
      this.store=undefined
      this.stack.pop()
      if(route==='run')this.start()
      else sound.ui('back')
      return
    }
    let effect:Chime='tap'
    switch(name){
      case 'close':
        if(this.current==='photo')view.studio.active=false
        else if(view.preview)this.equip()
        this.stack.pop()
        // Popping a panel already changes the page. Preserve its name for
        // the receipt, so closing a souvenir never restarts the reveal.
        sound.ui('back')
        return
      case 'start':this.start();return
      case 'borrow':this.start(true);return
      case 'home':this.home();effect='back';break
      case 'pause':case 'resume':
        this.stack.length=0
        this.pause()
        return
      case 'ride':g.action('board');return
      case 'settle':{
        const earned=profile.finish(g)
        this.home()
        this.notify(earned.issued?'全线通行证已解锁':earned.tickets.length?
          '新纪念票已收藏':'星币 +'+(earned.coins+earned.bonus))
        effect='pay'
        break
      }
      case 'mute':
        if(this.sound.status!=='ready'){
          if(this.sound.status==='retry')void this.retrySound()
          return
        }
        s.sound=!s.sound
        profile.save()
        sound.awaken()
        if(this.current==='settings'){
          button!.setAttribute('aria-checked',String(s.sound))
          sound.ui('tap')
          return
        }
        break
      case 'fps':
        s.showFps=!s.showFps
        profile.save()
        button!.setAttribute('aria-checked',String(s.showFps))
        sound.ui('tap')
        return
      case 'quality':
        s.quality=button!.dataset.quality as Quality
        profile.save()
        this.display.select(s.quality)
        this.root.querySelectorAll<HTMLButtonElement>('[data-quality]').forEach(el=>
          el.setAttribute('aria-pressed',String(el.dataset.quality===s.quality)))
        sound.ui('tap')
        return
      case 'seal':{
        this.root.querySelectorAll('.punch-book [data-do=seal]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
        this.root.querySelector('.punch-book output')!.textContent=sealText(Number(button!.dataset.index))
        sound.ui('tap')
        return
      }
      case 'passport':
        if(!s.nightPass)return
        this.souvenir=s.nightPass
        this.postcard=true
        this.stack.push('ticket')
        break
      case 'trip':{
        if(!s.lastRide)return
        this.souvenir=s.lastRide
        this.postcard=this.root.dataset.controls==='touch'&&innerHeight>innerWidth
        this.stack.push('ticket')
        break
      }
      case 'postcard':case 'pass':
        if(this.postcard===(name==='postcard'))return
        this.postcard=name==='postcard'
        break
      case 'ticket':{
        const id=Number(button!.dataset.index)
        if(!milestones[id]||s.longest<milestones[id])return
        this.souvenir=id
        this.postcard=false
        this.stack.push(name)
        break
      }
      case 'keep':
        keep(this.root.querySelector<HTMLImageElement>('.keepsake')!,this.souvenir)
        sound.ui('pay')
        return
      case 'store':case 'stats':case 'daily':case 'settings':case 'help':case 'exit':case 'prizes':
        if(name==='store'&&!giftUnlocked(s))return
        if(name==='daily')profile.refreshDate()
        if(name==='prizes')effect='prize'
        this.stack.push(name)
        break
      case 'look':case 'board':case 'flight':
        this.preview(name,s[name])
        this.stack.push(name)
        break
      case 'photo':
        if(!s.owned.look.includes(this.selection))return
        view.studio.active=true
        view.hero.trial=false
        view.hero.gaze(0,0)
        view.turn+=Math.atan2(-Math.sin(view.turn),Math.cos(view.turn))
        this.stack.push('photo')
        break
      case 'soft':case 'street':
        view.studio.silk=name==='soft'
        break
      case 'pose':{
        const held=view.hero.pose()
        button!.innerHTML=poseLabel(view.hero.denim,held,view.hero.wearing)
        button!.setAttribute('aria-pressed',String(held))
        sound.ui(held?(view.hero.wearing?'promise':view.hero.denim?'rose':'wave'):'back')
        return
      }
      case 'snap':void this.takePhoto();return
      case 'detail':{
        const active=!view.detail
        view.frameLook(active)
        if(active&&view.hero.trial){
          view.hero.trial=false
          view.turn+=Math.atan2(-Math.sin(view.turn),Math.cos(view.turn))
        }
        this.updateTools()
        sound.ui(active?'tap':'back')
        return
      }
      case 'trial':{
        const active=view.hero.trial=!view.hero.trial
        if(active)view.frameLook(false)
        const onBoard=view.preview==='board'
        const launch=view.preview==='flight'?(view.gear.winged?-.897:2.631):onBoard?-.481:-.966
        const angle=active?launch:0
        const delta=angle-view.turn
        view.turn+=Math.atan2(Math.sin(delta),Math.cos(delta))
        view.hero.wave=0
        this.updateTools()
        if(active&&(onBoard||view.preview==='flight'))this.choiceSound()
        else sound.ui(active?'equip':'back')
        return
      }
      case 'turn':
        view.turn+=Math.PI*.5
        sound.ui('tap')
        return
      case 'sample':
        this.preview(view.preview!,Number(button!.dataset.id))
        this.choiceSound()
        this.page=''
        return
      case 'buy':{
        const key=view.preview!,id=this.selection
        const unlocked=s.owned[key].includes(id)
        const before=giftUnlocked(s)
        if(!profile.select(key,id)){
          sound.ui('locked')
          const short=prices[key][id]-s.balance
          const label=this.root.querySelector('.cta strong')
          if(label)label.textContent=short>0?'还差 '+number(short)+' 枚':'无法保存，未扣款'
          else this.notify('装备未保存')
          return
        }
        if(!before&&giftUnlocked(s)){
          // Warm the wrapping behind the wardrobe. Only announce it on
          // returning to the street, never open the shop automatically.
          this.delivery=matchMedia('(prefers-reduced-motion:reduce)').matches?Promise.resolve(null):
            import('../market/delivery').then(({Delivery})=>Delivery.prepare(view.renderer)).catch(()=>null)
          if(s.jewel)void this.restoreJewelry()
        }
        effect=unlocked?'equip':'pay'
        if(key==='look'&&!view.hero.trial)view.hero.hello()
        break
      }
    }
    sound.ui(effect)
    this.page=''
  }
  private async retrySound(){
    const attempt=this.sound.load()
    this.showSoundIssue()
    await attempt
    const loaded=this.sound.status==='ready'
    if(loaded){
      this.profile.data.sound=true
      this.profile.save()
      this.sound.awaken()
      this.sound.ui('tap')
    }
    if(this.root.querySelector('[data-do=mute]')){
      this.page=''
      this.notify(loaded?'声音已恢复':'声音还没连上，稍后再试')
    }
  }
  private showSoundIssue(){
    const state=this.sound.status
    if(state==='ready')return
    const button=this.root.querySelector<HTMLButtonElement>('[data-do=mute]')
    if(!button)return
    const label=state==='loading'?'正在加载声音':state==='retry'?'重新加载声音':'浏览器不支持声音'
    button.disabled=state!=='retry'
    if(button.getAttribute('role')==='switch'){
      button.setAttribute('aria-checked','false')
      button.querySelector('span')!.textContent=label
    }else{
      button.innerHTML=glyph('mute')
      button.setAttribute('aria-label',label)
      button.title=label
    }
  }
  private async takePhoto(){
    if(this.shooting||this.current!=='photo')return
    this.shooting=true
    const {root,view}=this
    const shutter=root.querySelector<HTMLButtonElement>('.snap')!
    const name='大王 · '+looks[this.selection].name+' · '+(view.studio.silk?'柔光':'旺角')+'.png'
    shutter.disabled=true
    this.sound.ui('shutter')
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      root.querySelector('.finder i')!.animate([{opacity:.68},{opacity:0}],286)
    }
    try{
      const shot=await view.studio.expose(view)
      const link=document.createElement('a')
      link.href=URL.createObjectURL(shot)
      link.download=name
      link.click()
      requestAnimationFrame(()=>URL.revokeObjectURL(link.href))
    }catch{
      if(this.current==='photo')this.notify('未能生成照片，请再拍一次')
    }finally{
      shutter.disabled=false
      this.shooting=false
    }
  }
  private updateTools(){
    const {view,root}=this
    const zoom=root.querySelector<HTMLButtonElement>('[data-do=detail]')
    if(zoom){
      zoom.innerHTML=detailLabel(view.detail)
      zoom.setAttribute('aria-pressed',String(view.detail))
    }
    const trial=root.querySelector<HTMLButtonElement>('[data-do=trial]')
    if(!trial)return
    trial.innerHTML=trialLabel(view.hero.trial,view.preview!)
    trial.setAttribute('aria-pressed',String(view.hero.trial))
  }
  private notify(text:string){
    this.status.hidden=false
    this.status.textContent=text
    this.hide=this.run.clock+2.22
  }
  cue(id:Cue){
    if(id==='bump')this.settled=this.profile.finish(this.run)
    if(id==='finish'&&this.settled?.newBest)this.sound.ui('best')
    this.hud?.cue(id)
  }
  private dialog(dialog:Dialog){
    const s=this.profile.data
    switch(dialog){
      case 'ticket':return ticket(this.souvenir,this.postcard)
      case 'settings':return options(s,this.profile.persistent)
      case 'daily':return daily(s)
      case 'stats':return stats(s)
      case 'help':return manual(s.flight===0)
      case 'exit':return leave(this.run)
      case 'prizes':return prizes(this.settled!)
    }
  }
  private open(page:string){
    const {root,profile:{data:s},run:g}=this
    // A panel can hold the last street frame, so clear a parcel in flight.
    if(this.arrival){
      this.land()
      this.display.dirty=true
    }
    const print=root.querySelector<HTMLImageElement>('.keepsake[src]')
    if(print)URL.revokeObjectURL(print.src)
    this.receiptSize.disconnect()
    if(page!=='menu')this.marquee.hide()
    const handoff=page==='play'&&this.page==='intro'
    if(!handoff)this.hud=undefined
    this.count=undefined
    if(!root.dataset.page&&s.sound&&this.sound.status==='retry')this.notify('声音未载入 · 点喇叭重试')
    root.dataset.page=page
    this.boardIcon()
    if(page==='intro'||page==='play'){
      // Set up the dial and score during the turn, not on the first
      // playable frame. Reuse it when the starting platform rolls away.
      if(!handoff)this.hud=new Hud(root,g,s.longest<lessonEnd,s.flight===0)
      else root.querySelector('.rollsign')?.remove()
    }
    else if(page==='menu'){
      root.innerHTML=street(s)
      if(this.delivery)void this.deliver()
      this.marquee.mount(root.querySelector('.logo')!)
    }
    else if(page==='crash')root.replaceChildren()
    else if(page==='result'){
      root.innerHTML=summary(s,this.settled!,g)
      this.count=root.querySelector('[data-count]')!
      const receipt=root.querySelector('.results')!
      // Opening a reward or printing the ticket isn't a second finish.
      if(this.page==='prizes'||this.page==='ticket'||this.page==='store')receipt.classList.add('reprint')
      this.receiptSize.observe(root)
      this.receiptSize.observe(receipt)
      this.receiptSize.observe(root.querySelector('header')!)
    }
    else if(page==='pause')root.innerHTML=card('rest',pause(g),false)
    else if(page==='store')void this.shopfront()
    else if(page==='photo')root.innerHTML=darkroom(this.view.studio.silk,this.view.detail,this.view.hero.denim,this.view.hero.holding,this.view.hero.wearing)
    else if(isShelf(page))root.innerHTML=shop(s,page,this.selection,this.view.hero.trial,this.view.detail)
    else root.innerHTML=card(page,this.dialog(page as Dialog))
    if(page==='menu'||page==='settings')this.showSoundIssue()
    if(page==='ticket'){
      root.querySelector('.postmark')!.addEventListener('animationend',()=>this.sound.ui('postmark'),{once:true})
      void renderTicket(root.querySelector('canvas')!,this.souvenir).catch(()=>{
        if(this.current==='ticket')this.notify('票面插画未载入，请重新打开')
      })
    }
    this.page=page
  }
  frame(dt=0){
    const g=this.run
    const page=this.current??(g.paused?'pause':g.mode)
    if(page!==this.page)this.open(page)
    if(this.store){
      this.store.frame(dt,this.display.dirty)
      this.display.dirty=false
    }
    // A trial borrows one shield. Allow its last sparks to die away before
    // switching the model and the HUD back to the player's actual board.
    if(this.borrowed&&g.cooldown>0&&(g.sky||g.coolingTime-g.cooldown>.179)){
      this.borrowed=false
      this.view.gear.select(this.profile.data.board)
      g.deck=this.view.gear.selection
      this.boardIcon()
    }
    this.hud?.paint()
    if(this.count&&this.settled){
      const f=Math.min(1,g.elapsed/.72)
      const digits=number(Math.round(this.settled.score*(1-(1-f)**3)))
      if(this.count.dataset.foil!==digits){
        this.count.textContent=digits
        this.count.dataset.foil=digits
      }
      if(f===1)this.count=undefined
    }
    if(!this.status.hidden&&(g.clock>this.hide||this.store?.unwrapping))this.status.hidden=true
    const show=this.profile.data.showFps&&!this.store?.unwrapping
    if(this.fps.hidden===show)this.fps.hidden=!show
    if(show){
      const rate=(this.display.fps||'—')+' FPS · '+this.display.levelName
      if(this.fps.textContent!==rate)this.fps.textContent=rate
    }
  }
}
