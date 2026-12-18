import type {Run} from './run'
import {departure,lapLength,lapsAt,lines} from './circuit'
import {gifts,roseId} from './market/gifts'

export type Shelf='look'|'board'|'flight'
export type Quality='auto'|'high'|'medium'
export const jadeDeck=3
export const roseLook=1
export const prices={look:[0,520],board:[0,260,520,1314],flight:[388,0]}
export const word='MELODY'
export const milestones=[520,1314] as const
const storeKey='hk.midnight-melody.save.v1'
export const dailyPrize=180
export type RideTicket={meters:number;score:number;look:number;day:number;races:number;lapLength:number;line?:number;earned?:boolean}
export type NightPass={all:true;look:number;day:number;races:number}
const originalLoop=1350

function nowKey() {
  const d=new Date()
  return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()
}
function initial() {
  return {
    best:0, longest:0, bestLaps:0, balance:0, races:0, flowers:0,
    day:nowKey(), letters:0, lastRide:null as RideTicket|null, lastSeed:0,upcoming:[] as number[],seals:0,
    nightPass:null as NightPass|null,gifts:{} as Record<string,number>,jewel:'',
    closet:3,owned:{look:[0],board:[0],flight:[1]},
    look:0,board:0,flight:1,sound:true,music:71,effects:83,showFps:false,quality:'auto' as Quality
  }
}
export type Save=ReturnType<typeof initial>
// Neither the model on the turntable nor a borrowed board is a purchase.
export function giftUnlocked(s:Save){
  return s.owned.look.includes(roseLook)&&s.owned.board.includes(jadeDeck)
}
export function waitingGift(s:Save){
  return giftUnlocked(s)&&gifts.some(g=>!s.gifts[g.id]&&s.balance>=g.price)
}
export interface Settlement {
  score:number; meters:number; coins:number; boxes:number[];flowers:number;bonus:number;newBest:boolean;complete:boolean
  tickets:number[];issued:boolean
}

export class Profile {
  data:Save
  persistent=true
  constructor(){
    const defaults=initial()
    this.data=defaults
    let migrated=false
    try {
      const content=localStorage.getItem(storeKey)
      if(content) {
        const save:Save=JSON.parse(content)
        if(Array.isArray(save.owned?.look)&&Array.isArray(save.owned?.board)){
          this.data={...defaults,...save,owned:{...defaults.owned,...save.owned}}
          // A longer line must not take a lap or a stamp away from a rider.
          const s=this.data
          s.bestLaps=save.bestLaps??lapsAt(s.longest,originalLoop)
          if(s.lastRide)s.lastRide.lapLength??=originalLoop
          if(!save.closet){
            // Old palettes were retired before complete outfits were sold.
            if(save.owned.look.includes(1))s.balance+=380
            if(save.owned.look.includes(2))s.balance+=760
          }
          if(!save.closet||save.closet<defaults.closet){
            // v2 wrote both looks and mounts into *every* save for free.
            // Keep paid decks, signed receipts, coins and ride history.
            s.closet=defaults.closet
            s.owned.look=defaults.owned.look
            s.owned.flight=defaults.owned.flight
            migrated=true
          }
          for(const key of ['look','board','flight'] as const){
            const ids=s.owned[key]
            const unlocked=Array.isArray(ids)?ids:[]
            s.owned[key]=prices[key].flatMap((cost,id)=>cost===0||unlocked.includes(id)?[id]:[])
            if(!s.owned[key].includes(s[key]))s[key]=defaults[key]
          }
        }
      }
    }catch{this.persistent=false}
    const s=this.data
    if(!Array.isArray(s.upcoming)||!s.upcoming.every(id=>Number.isInteger(id)&&lines[id]))s.upcoming=[]
    if(s.lastRide&&!lines[s.lastRide.line??0])s.lastRide.line=0
    if(!s.gifts||typeof s.gifts!=='object'||Array.isArray(s.gifts))s.gifts={}
    if(s.jewel!==roseId||!s.gifts[s.jewel])s.jewel=''
    if(migrated)this.save()
    this.refreshDate()
  }
  refreshDate(){
    if(this.data.day!==nowKey()){
      this.data.day=nowKey()
      this.data.letters=0
      this.save()
    }
  }
  private write(next:Save){
    try {localStorage.setItem(storeKey,JSON.stringify(next));this.persistent=true}
    catch {this.persistent=false}
    return this.persistent
  }
  save(){this.write(this.data)}
  depart(){
    this.refreshDate()
    this.data.lastSeed=departure(this.data.lastSeed,this.data.upcoming)
    this.save()
    return this.data.lastSeed
  }
  // Do not debit a parcel until the receipt and the balance have both been
  // written. The mixer holds a reference to data, so keep that object alive.
  redeem(id:string){
    const gift=gifts.find(g=>g.id===id),s=this.data
    if(!gift)return 'missing'
    if(s.gifts[id])return 'owned'
    if(!giftUnlocked(s))return 'locked'
    if(!Number.isSafeInteger(s.balance)||s.balance<gift.price)return 'short'
    const next={balance:s.balance-gift.price,gifts:{...s.gifts,[id]:nowKey()},jewel:id===roseId?id:s.jewel}
    if(!this.write({...s,...next}))return 'unsaved'
    Object.assign(s,next)
    return 'opened'
  }
  wear(id:string){
    const s=this.data
    if(id&&(id!==roseId||!s.gifts[id]||!giftUnlocked(s)))return false
    if(!this.write({...s,jewel:id}))return false
    s.jewel=id
    return true
  }
  select(shelf:Shelf,id:number){
    const s=this.data
    const cost=prices[shelf][id]
    if(!Number.isInteger(id)||cost==null)return false
    if(!s.owned[shelf].includes(id)){
      if(!Number.isSafeInteger(s.balance)||cost>s.balance)return false
      const owned={...s.owned,[shelf]:[...s.owned[shelf],id].sort((a,b)=>a-b)}
      const next={balance:s.balance-cost,owned,[shelf]:id}
      if(!this.write({...s,...next}))return false
      Object.assign(s,next)
      return true
    }
    if(s[shelf]===id)return true
    if(!this.write({...s,[shelf]:id}))return false
    s[shelf]=id
    return true
  }
  finish(g:Run):Settlement {
    const s=this.data
    const score=Math.floor(g.score), meters=Math.floor(g.distance)
    const newBest=score>s.best
    const boxes=Array.from({length:g.boxes},()=>{
      const r=Math.random()
      return r<.07?128:r<.33?68:38
    })
    const complete=s.letters<word.length&&s.letters+g.letters>=word.length
    const bonus=(complete?dailyPrize:0)+g.flowers*15+boxes.reduce((a,b)=>a+b,0)
    s.letters=Math.min(word.length,s.letters+g.letters)
    s.best=Math.max(s.best,score)
    const tickets=milestones.filter(m=>s.longest<m&&meters>=m)
    s.longest=Math.max(s.longest,meters)
    s.bestLaps=Math.max(s.bestLaps,lapsAt(meters))
    s.races++
    // One small print record, not a PNG. It survives a change of outfit,
    // a new day, and choosing to settle from the pause menu.
    const line=g.route.circuit.id,earned=g.jobPoints>0
    if(earned)s.seals|=1<<line
    s.lastRide={meters,score,look:s.look,day:nowKey(),races:s.races,lapLength,line,earned}
    // Keep the portrait, issue number and date of the sixth distinct
    // punch. A later ride or wardrobe change must not reissue the pass.
    const issued=!s.nightPass&&s.seals===(1<<lines.length)-1
    if(issued)s.nightPass={all:true,look:s.look,day:s.lastRide.day,races:s.races}
    s.balance+=g.coins+bonus
    s.flowers+=g.flowers
    this.save()
    return {score,meters,coins:g.coins,boxes,flowers:g.flowers,bonus,newBest,complete,tickets,issued}
  }
}
