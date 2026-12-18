import type {Prize} from '../route'

const atlas=['look','letter','coin','magnet','shoes','jet','double','box','flower','trophy'] as const
export type Sticker=typeof atlas[number]|'jiaozi'|'board'|'wing'|'gift'|'chime'
export const goodies:Record<Prize|'board',string>={
  coin:'星币',magnet:'磁铁',shoes:'超级跑鞋',jet:'喷气背包',double:'双倍积分',
  flower:'洋紫荆',letter:'每日集字',box:'神秘宝箱',board:'悬浮滑板',chime:'叮叮铃'
}
export function art(type:Sticker){
  if(type==='jiaozi'||type==='board'||type==='wing'||type==='gift'||type==='chime')return `<i class="art art-${type}" aria-hidden="true"></i>`
  const i=atlas.indexOf(type)
  return `<i class="art art-${type}" aria-hidden="true" style="background-position:${(i%5)*25}% ${i<5?0:100}%"></i>`
}
const paths={
  sound:'<path d="M3 8h4l5-4v16l-5-4H3z"/><path d="M15.7 8.6c2 2.2 2 4.6 0 6.8M18.8 5.7c3.8 3.8 3.8 8.8 0 12.6"/>',
  mute:'<path d="M3 8h4l5-4v16l-5-4H3z"/><path d="m16 9 5 6m-5 0 5-6"/>',
  settings:'<path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  close:'<path stroke-width="1.9" d="M5.6 5.6l12.8 12.8m0-12.8L5.6 18.4"/>',
  back:'<path stroke-width="1.9" d="m12 4-8 8 8 8M5 12h16"/>',
  play:'<path fill="currentColor" d="M6.4 4 20 12 6.4 20Z"/>',
  sprint:'<path d="m4 5 6 7-6 7m9-14 6 7-6 7" stroke-width="3.5"/>',
  pause:'<path stroke-width="3.3" d="M7.6 5.7v12.6m8.8 0V5.7"/>',
  arrow:'<path d="M3.5 12h16M12 4l8 8-8 8"/>',
  across:'<path stroke-width="1.9" d="m7.5 6.8-5 5.2 5 5.2M3 12h18m-4.5-5.2 5 5.2-5 5.2"/>',
  tram:'<g stroke-width="1.6"><path d="M11.7 4.1 15 1H9M7.6 18.7l-3.1 3.5m11.9-3.5 3.1 3.5M6 21h12"/><rect x="4.5" y="4" width="15" height="14.8" rx="2.3"/><path d="M5 9.1h14M5 14h14M12 5v8M8 16.4h.1m7.8 0h.1" /></g>',
  reset:'<path d="M4.5 10.1A7.9 7.9 0 1 1 6 17M3 4.8v6h6" stroke-width="1.9"/>',
  pin:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 10a9 9 0 1 1 18 0c0 5-6.5 11.3-9 13C9.5 21.3 3 15 3 10m5.6 0a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0-6.8 0"/>',
  done:'<path d="m4 12 5 5L20 6" stroke-width="1.9"/>',
  camera:'<path d="M2 9a3 3 0 0 1 3-3h2.1l1.8-2.4h6.2L17 6h2a3 3 0 0 1 3 3v8.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3Z"/><circle cx="12" cy="13" r="4.35"/><path d="M19 9.5h.01"/>',
  heart:'<path d="M12 20.7c-2.3-2.1-9.8-6.3-9.8-12A5.4 5.4 0 0 1 12 5.6a5.4 5.4 0 0 1 9.8 3.1c0 5.7-7.5 9.9-9.8 12Z"/>',
  detail:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  turn:'<path d="M4 14c-5-6 8-8 13-6 8 3 4 8-5 9m4-4-4 4 4 4"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  help:'<path d="M7 8a5 5 0 1 1 7.7 4c-2 1.2-2.7 1.3-2.7 3" stroke-width="1.9"/><circle cx="12" cy="20" r=".9" fill="currentColor"/>',
  hand:'<path d="M8.5 13V4.5a1.9 1.9 0 0 1 3.8 0v5.8l1-.5a2.3 2.3 0 0 1 3 1.2c1-.6 2.3-.4 3 .4 1.3 0 2 1.1 2 2.2 0 5.4-3.2 8.2-7.3 8.2-2.8 0-4.7-.9-6.8-3.8l-3.4-4.4c-1.5-2.5.8-4 2.7-2.6z" fill="currentColor"/>'
}
export type Glyph=keyof typeof paths
export function glyph(id:Glyph){
  return `<svg class="icon i-${id}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">${paths[id]}</svg>`
}
export function round(action:string,icon:Glyph,title:string){
  return `<button type="button" class="round" data-do="${action}" aria-label="${title}" title="${title}">${glyph(icon)}</button>`
}
export function cta(action:string,text:string,icon:Glyph='arrow'){
  return `<button type="button" class="cta" data-do="${action}"><span>${text}${glyph(icon)}</span></button>`
}
export function number(value:number){return Math.floor(value).toLocaleString('en-US')}
export function wallet(balance:number,link=false,parcel=false){
  const amount=art('coin')+(balance>=10000?'<b data-long>':'<b>')+number(balance)+'</b>'
  const arrived=parcel?' <span class="arrived">'+art('gift')+'</span>':''
  return link?`<button class="money" data-do="store" aria-label="星币 ${balance}，打开金币商城${parcel?'，礼物可拆':''}">${amount}${arrived}${glyph('arrow')}</button>`:
    `<span class="money" aria-label="星币 ${balance}">${amount}</span>`
}
