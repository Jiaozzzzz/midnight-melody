import {decks} from '../art/decks'
import {prices,type Save} from '../profile'
import {art,cta,glyph,number,round,wallet} from '../ui/art'
import {tile} from '../ui/street'
import {gifts,roseId,type Gift} from './gifts'
import {dayOf,greeting,signature} from './letter'

function postage(cost:number,balance:number,buy:string){
  return `<div class="postage">
    <strong aria-label="${cost} 星币">${art('coin')}${number(cost)}</strong>
    ${cost>balance?cta('earn','去赚星币','sprint'):cta('ask',buy)}
  </div>`
}

function mail(s:Save,gift:Gift){
  const day=s.gifts[gift.id],ring=gift.id===roseId,worn=s.jewel===gift.id
  const parcels=gifts.length===1?'':`<nav class="parcels" aria-label="礼物">${gifts.map((g,i)=>
    `<button data-do="parcel" data-id="${i}" aria-pressed="${g===gift}">${s.gifts[g.id]?g.name:g.envelope}</button>`).join('')}</nav>`
  const stamp=`<div class="post-stamp" aria-hidden="true">${art('jiaozi')}</div>`
  if(!day)return `${stamp}
    <h2>${gift.envelope}</h2>
    ${parcels}
    ${postage(gift.price,s.balance,'拆开看看')}`
  return `${stamp}
    <h2>${gift.name}</h2>
    ${parcels}
    <div class="kept">${ring?`<button class="switch-jewel" data-do="wear">${worn?'摘下':'戴上'}</button>
      <button class="again" data-do="watch">${glyph('play')}重看</button>`:''}
      ${cta('read','明信片')}</div>`
}

function boards(s:Save,id:number){
  const owned=s.owned.board.includes(id)
  const picks=decks.map((d,i)=>{
    const on=s.board===i,have=s.owned.board.includes(i)
    return `<button data-do="deck" style="--a:#${d.paint.toString(16).padStart(6,'0')}" aria-label="${d.name}，${on?'已装备':have?'已拥有':prices.board[i]+' 星币'}"
      aria-pressed="${i===id}" data-id="${i}">${tile('board',i)}${on?glyph('done'):!have?glyph('lock'):''}</button>`
  })
  return `<h2>${decks[id].name}</h2>
    <div class="swatches">${picks.join('')}</div>
    ${owned?`<div class="postage"><div class="in-closet">${glyph('done')}已拥有</div>
      ${s.board===id?`<button class="fitted" disabled>已装备</button>`:cta('fit','装备滑板','done')}</div>`:
      postage(prices.board[id],s.balance,'解锁装备')}`
}

export function showroom(s:Save,gift:Gift,board:number){
  const post=board<0,ring=post&&gift.id===roseId&&!!s.gifts[gift.id]
  return `<main class="counter" data-counter="${post?'gifts':'boards'}">
    <header><div class="subnav">${round('close','back','返回')}<h1>金币商城</h1></div>${wallet(s.balance)}</header>
    <nav class="aisles" aria-label="柜台">
      <button data-do="gifts" aria-pressed="${post}">${art('gift')}礼物专递</button>
      <button data-do="boards" aria-pressed="${!post}">${art('board')}滑板</button>
    </nav>
    <div class="goods" aria-hidden="true"></div>
    <div class="inspect">
      <button class="turn" data-do="spin">${glyph('turn')}旋转</button>
      ${ring?`<button class="turn" data-do="zoom" aria-pressed="false">${glyph('detail')}特写</button>`:''}
      ${round('orient','reset','复位')}
    </div>
    <section class="slip" aria-live="polite">
      ${post?mail(s,gift):boards(s,board)}
    </section>
    <output class="store-notice" role="status" hidden></output>
  </main>`
}

export function confirm(gift:Gift,board:number){
  const post=board<0,price=post?gift.price:prices.board[board]
  return `<div class="curtain order"><section class="panel" role="dialog" aria-modal="true" aria-labelledby="order-name">
    ${post?art('gift'):tile('board',board)}
    <h2 id="order-name">${post?'拆开这份礼物？':'解锁「'+decks[board].name+'」？'}</h2>
    <div class="cost">${art('coin')}${number(price)} 星币</div>
    <output role="status"></output>
    <div class="choices"><button data-do="close">再想想</button>${cta('confirm',post?'确认拆开':'确认解锁','done')}</div>
  </section></div>`
}

export function card(gift:Gift,date:number){
  return `<div class="curtain mailroom"><section role="dialog" aria-modal="true" aria-label="香港环线纪念明信片">
    <div class="print-wrap">
      <div class="letter-text">
        <div class="letter-mark">${art('jiaozi')}${dayOf(date)}</div>
        <h2>${greeting}</h2>${gift.note.map(line=>`<p>${line}</p>`).join('')}
        <footer>${signature}</footer>
      </div>
      <img class="letter" alt="${greeting}${gift.note.join('')}　${signature}" hidden>
    </div>
    <div class="mail-tools">
      <button class="turn" data-do="close">${glyph('back')}看礼物</button>
      <button class="cta" data-do="print" disabled><span>保存明信片</span></button>
    </div>
  </section></div>`
}

export function controls(duration:number){
  return `<div class="story-tools" aria-label="佩戴动画">
    ${round('freeze','pause','暂停')}
    <input type="range" min="0" max="${duration}" step=".01" value="0" aria-label="动画进度" data-film>
    <button class="turn" data-do="skip">跳过${glyph('arrow')}</button>
  </div>`
}
