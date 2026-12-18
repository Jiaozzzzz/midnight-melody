import {passes} from './ticket'
import {lapLength,lines} from '../route'
import {prices,word,dailyPrize,jadeDeck,giftUnlocked,waitingGift,type Shelf,type Save} from '../profile'
import {decks} from '../art/decks'
import {looks} from '../art/wardrobe'
import {art,cta,glyph,round,number,wallet} from './art'

function audio(on:boolean){
  return round('mute',on?'sound':'mute',on?'静音':'打开声音')
}
function avatar(look:number){
  return `<i aria-hidden="true" class="avatar" style="background-position:${look*100}% 50%"></i>`
}
function me(s:Save){
  return `<button class="me" data-do="stats" aria-label="大王的夜跑记录">
    ${avatar(s.look)}<span><b>大王 <em>Melody</em></b>
    <strong>${art('trophy')}${number(s.best)}</strong></span>
  </button>`
}
function top(s:Save){
  return `<div class="tools">${wallet(s.balance,giftUnlocked(s))}${audio(s.sound)}${round('settings','settings','设置')}</div>`
}
export function street(s:Save){
  const daily=s.letters===word.length
  const gift=giftUnlocked(s)?`<button data-do="store">${art('gift')}<span>${Object.keys(s.gifts).length?'我的礼物':'神秘礼物'}</span>${waitingGift(s)?'<i class="delivery" aria-label="可拆"></i>':''}</button>`:''
  return `<header>${me(s)}${top(s)}</header>
  <main class="start">
    <div class="logo" role="img" aria-label="霓虹夜跑 · Midnight Melody"></div>
    <div class="imprint">霓虹夜跑 <i></i> 香港环线</div>
    ${cta('start','开始夜跑','sprint')}
  </main>
  <footer class="dock">
    <button data-do="look">${art('look')}<span>衣橱</span></button>
    <button data-do="board">${art('board')}<span>滑板</span></button>
    <button data-do="flight">${art(s.flight===0?'wing':'jet')}<span>飞行</span></button>
    <button data-do="daily">${art('letter')}<span>每日集字</span><b class="badge ${daily?'clear':''}">${daily?glyph('done'):s.letters+'/6'}</b></button>
    ${gift}
  </footer>
  <div class="how">${round('help','help','玩法说明')}</div>`
}
export function trialLabel(running:boolean,key:Shelf){
  if(key==='flight')return running?glyph('back')+'看全貌':glyph('play')+'试飞'
  if(key==='board')return running?glyph('back')+'看板面':glyph('play')+'试滑'
  return running?glyph('pause')+'站好':glyph('play')+'试跑'
}
export function detailLabel(close:boolean){
  return close?glyph('full')+'全身':glyph('detail')+'特写'
}
export function poseLabel(denim:boolean,held:boolean,wearing=false){
  return glyph('heart')+(held?'放下':wearing?'秀戒指':denim?'献花':'互动')
}
export function darkroom(soft:boolean,detail:boolean,denim:boolean,held:boolean,wearing=false){
  return `<header class="finder-top">
      <button class="toMenu" data-do="close">${glyph('back')}衣橱</button>
      <div class="stocks" aria-label="拍摄场景">
        <button data-do="soft" aria-pressed="${soft}">柔光</button>
        <button data-do="street" aria-pressed="${!soft}">旺角</button>
      </div>
      ${round('turn','turn','旋转')}
    </header>
    <div class="finder" aria-hidden="true"><i></i></div>
    <footer class="shutter">
      <button class="turn" data-do="detail" aria-pressed="${detail}">${detailLabel(detail)}</button>
      <button class="snap" data-do="snap">${glyph('camera')}拍照保存</button>
      <button class="turn" data-do="pose" aria-pressed="${held}">${poseLabel(denim,held,wearing)}</button>
    </footer>`
}
const flightStyles=[
  {name:'月白小翼',paint:0x477879,strip:0xacf9e9},
  {name:'喷气背包',paint:0x26547f,strip:0x90deff}
]
export function tile(key:Shelf,id:number){
  if(key==='look')return avatar(id)
  if(key==='flight')return art(id===0?'wing':'jet')
  if(id===jadeDeck)return '<i class="deck-pic jade"></i>'
  return `<i class="deck-pic" style="background-position:${id*50}% 50%"></i>`
}
export function shop(s:Save,key:Shelf,id:number,running:boolean,detail:boolean){
  const isLook=key==='look',owned=s.owned[key].includes(id),current=id===s[key]
  const flying=key==='flight',rare=key==='board'&&id===jadeDeck
  const cost=prices[key][id],list=isLook?looks:flying?flightStyles:decks
  const tool=isLook&&owned?`<button class="turn" data-do="photo">${glyph('camera')}拍照</button>`:wallet(s.balance)
  const order=flying?[1,0]:list.map((_,i)=>i)
  return `<header><div class="subnav">${round('close','back','返回街头')}<h1>${isLook?'大王的衣橱':flying?'飞行伙伴':'滑板工房'}</h1></div>${tool}</header>
    <div class="preview-tools">
      ${isLook?`<button class="turn" data-do="detail" aria-pressed="${detail}">${detailLabel(detail)}</button>`:''}
      <button class="turn" data-do="turn">${glyph('turn')}旋转</button>
      <button class="turn" data-do="trial" aria-pressed="${running}">${trialLabel(running,key)}</button>
    </div>
    <section class="showcase">
      <h2><span class="gold-type">${list[id].name}</span><i class="foil-star" aria-hidden="true"></i></h2>
      <div class="swatches">${order.map(i=>{
        const item=list[i]
        const {paint:a,strip:b}=item
        const product=tile(key,i)
        const state=s[key]===i?'已装备':s.owned[key].includes(i)?'已拥有':prices[key][i]+' 星币'
        return `<button type="button" data-do="sample" data-id="${i}" aria-label="${item.name}，${state}" aria-pressed="${i===id}" style="--a:#${a.toString(16).padStart(6,'0')};--b:#${b.toString(16).padStart(6,'0')}">
          ${product}<span></span>${s[key]===i?glyph('done'):s.owned[key].includes(i)?'':glyph('lock')}
        </button>`
      }).join('')}</div>
      ${current?`<button class="cta equipped" data-do="close"><span>${glyph('done')}${isLook?'已穿上':'已装备'}</span></button>`:
         owned?cta('buy',isLook?'穿上这套':flying?'装备':'装备滑板','done'):
         `<button class="cta" data-do="buy"><span>${art('coin')}<strong role="status">${cost}　解锁并${isLook?'穿上':'装备'}</strong></span></button>`}
      ${rare&&!owned?'<button class="borrow" data-do="borrow">上路试滑 '+glyph('arrow')+'</button>':''}
    </section>`
}
export function daily(s:Save){
  const complete=s.letters===word.length
  return `<div class="envelope">${art('letter')}</div>
    <h2>${complete?'集齐啦！':'每日集字'}</h2>
    <div class="letters">${[...word].map((ch,i)=>`<b class="${s.letters>i?'on':s.letters===i?'next':''}">${ch}</b>`).join('')}</div>
    <div class="prize">${complete?'已获得':'集齐奖励'} ${art('coin')} <b>+${dailyPrize}</b></div>
    ${cta(complete?'close':'start',complete?'回到街头':'去集字')}`
}
export function sealText(index:number){
  const {names,job}=lines[index]
  return names[0]+' → '+names[1]+' · '+job.title
}
function register(s:Save){
  const selected=s.lastRide?.line??0
  const earned=(id:number)=>!!(s.seals&(1<<id))
  return `<div class="punch-book">
    <div class="punch-title">环线印章${s.nightPass?
      `<button data-do="passport">全线通行证 ${glyph('arrow')}</button>`:
      `<b>${lines.filter(l=>earned(l.id)).length} / ${lines.length}</b>`}</div>
    <div>${lines.map(({id,job,code})=>`<button data-do="seal" data-index="${id}" aria-pressed="${id===selected}"
      aria-label="${code} · ${job.seal}章 · ${earned(id)?'已收集':'未收集'}" class="${earned(id)?'inked':''}">
      <i>${code}</i>${job.seal}</button>`).join('')}</div>
    <output>${sealText(selected)}</output>
  </div>`
}
export function stats(s:Save){
  return `${avatar(s.look)}
    <h2>大王 <em>Melody</em></h2>
    <div class="best">${art('trophy')}<div>最高分<b>${number(s.best)}</b></div></div>
    <div class="lifetime">
      <label>最远距离<b>${number(s.longest)} m</b></label>
      ${s.bestLaps?`<label>单局绕港纪录<b>${number(s.bestLaps)} 圈</b></label>`:''}
      <label>累计夜跑<b>${number(s.races)} 次</b></label>
      <label>收集洋紫荆<b>${number(s.flowers)} 朵</b></label>
      ${register(s)}
    </div>
    ${s.lastRide?`<div class="trip"><button data-do="trip">${glyph('tram')}${s.lastRide.lapLength===lapLength?'上趟环线票':'上趟旧线票'} · ${number(s.lastRide.meters)} m ${glyph('arrow')}</button></div>`:''}
    ${passes(s)}
    ${cta('start','开始夜跑')}`
}
