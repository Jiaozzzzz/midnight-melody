import type {Save,Settlement} from '../profile'
import {dailyPrize,giftUnlocked,milestones,waitingGift} from '../profile'
import {beatBonus,type Run} from '../run'
import {zones,lapsAt,lapLength,lapProgress} from '../route'
import {nextSight} from '../itinerary'
import {circuit} from './ticket'
import {art,cta,round,glyph,number,wallet,type Sticker} from './art'

export function card(name:string,content:string,canClose=true){
  const label=content.includes('<h2>')?'aria-labelledby="sheet-title"':'aria-label="香港环线票"'
  return `<div class="curtain"><section class="panel ${name}" role="dialog" aria-modal="true" ${label}>
    ${canClose?round('close','close','关闭'):''}${content.replace('<h2>','<h2 id="sheet-title">')}
  </section></div>`
}

export function options(s:Save,persistent:boolean){
  const slider=(id:'effects'|'music',title:string)=>
    `<label class="slide"><span>${title}</span><input min="0" max="100" value="${s[id]}" data-level="${id}" type="range" style="--amount:${s[id]}%"><output>${s[id]}</output></label>`
  const toggle=(id:'mute'|'fps',name:string,on:boolean)=>
    `<button class="row" data-do="${id}" role="switch" aria-checked="${on}"><span>${name}</span><i></i></button>`
  return `<h2>设置</h2>
  ${toggle('mute','游戏声音',s.sound)}
  ${slider('music','音乐')}${slider('effects','音效')}
  <hr>
  <div class="row"><span>画质</span>
    <div class="segmented">${['auto','high','medium'].map((id,i)=>`<button data-do="quality" data-quality="${id}" aria-pressed="${s.quality===id}">${['自动','高','中'][i]}</button>`).join('')}</div>
  </div>
  ${toggle('fps','显示帧率',s.showFps)}
  <button class="row" data-do="help"><span>怎么玩</span>${glyph('arrow')}</button>
  ${persistent?'':'<div role="alert">存档不可用</div>'}`
}

const details:[Sticker,string,string][]=[
  ['chime','叮叮铃','3 枚护身'],
  ['board','滑板','抵挡一次'],
  ['magnet','磁铁','三轨吸币'],
  ['shoes','超级跑鞋','高跳'],
  ['jet','喷气背包','空中岔路'],
  ['double','双倍积分','分数 ×2'],
  ['box','宝箱','38 / 68 / 128 星币'],
  ['flower','洋紫荆','15 星币'],
  ['letter','MELODY',dailyPrize+' 星币']
]
export function manual(winged:boolean){
  const verbs=[
    ['变道','左右滑',glyph('across'),'← →','A / D'],
    ['跳跃','向上滑',glyph('arrow'),'↑','W'],
    ['翻滚 / 空中急坠','向下滑',glyph('arrow'),'↓','S'],
    ['使用滑板','双击跑道或点滑板',art('board'),'空格','双击跑道'],
    ['暂停','点左上角',glyph('pause'),'Esc','P']
  ]
  return `<h2>怎么玩</h2>
  <div class="instructions">${verbs.map(([title,gesture,icon,key,alt])=>
    `<div><span>${title}</span>
      <b>${gesture}<i>${icon}</i></b>
      <kbd>${key}</kbd>${alt?`<em>${alt}</em>`:''}</div>`).join('')}</div>
  <div class="catalog">
    ${details.map(([id,title,desc])=>`<div>${art(winged&&id==='jet'?'wing':id)}<b>${winged&&id==='jet'?'月白小翼':title}</b><span>${desc}</span></div>`).join('')}
    <div>${art('trophy')}<b>正拍 / 擦身</b><span>+${beatBonus} 分</span></div>
  </div>`
}

export function pause(g:Run){
  const distance=Math.floor(g.distance),laps=lapsAt(distance),progress=lapProgress(distance)
  const {circuit:line}=g.route
  const {next,sights,ahead}=nextSight(distance,line)
  return `<h2>暂停</h2>
    <div class="stop-map">
      <div class="line-name"><b>${glyph('tram')}${number(distance)} m</b>
        <span>${laps?'已绕港 '+number(laps)+' 圈':'香港环线 · '+number(lapLength)+' m'}</span>
      </div>
      <div class="stop-list" style="--travel:${progress*100}%">
        ${sights.map(s=>`<i aria-hidden="true" style="left:${s.at/lapLength*100}%" class="${s.at/lapLength<=progress?'passed':''}"></i>`).join('')}
        ${line.names.map((name,i)=>`<span class="${i<=progress*zones.length?'passed':''}">${name}</span>`).join('')}
      </div>
      <div class="next-view">
        <span>${!next?'回到起点':ahead?'下一处':'途经'}<b>${next?.name??line.names[0]}</b></span>
        ${ahead?`<strong>${ahead} m</strong>`:''}
      </div>
      <div class="punch-goal">
        <span><i>${line.code}</i>${g.jobPoints?'已盖上'+g.job.seal+'章':g.job.title}</span>
        <strong>${g.jobPoints?'+'+g.jobPoints+' 分':g.jobProgress+' / '+g.job.goal}</strong>
      </div>
    </div>
    <div class="bell-note">${art('chime')}${g.chimes===3?'护身铃已就绪':'叮叮铃 '+g.chimes+' / 3'}</div>
    <div class="rest-tools">${round('help','help','玩法说明')}${round('settings','settings','设置')}</div>
    ${cta('resume','继续夜跑','play')}
    <button class="text-btn" data-do="exit">结束本局</button>`
}
export function leave(g:Run){
  return `<h2>结束这趟夜跑？</h2>
    <div class="prize">${glyph('pin')} ${number(g.distance)} m</div>
    ${cta('resume','继续夜跑','play')}
    <button class="text-btn" data-do="settle">结算并离开</button>`
}

export function summary(s:Save,result:Settlement,g:Run){
  const {meters,boxes,flowers,coins,score,newBest,bonus,complete,tickets,issued}=result
  const trip=circuit(meters,lapLength,g.route.circuit.id)
  const feats=[
    g.bestStreak>=5?'最长连收 ×'+g.bestStreak:'',
    g.beats?'正拍 ×'+g.beats:'',
    g.skims?'擦身 ×'+g.skims:'',
    g.saves?'护身 ×'+g.saves:g.bellsFound?'叮叮铃 ×'+g.bellsFound:''
  ].filter(Boolean)
  if(!newBest||!feats.length)feats.unshift('最高分 '+number(s.best))
  return `<header><button class="toMenu" data-do="home">${glyph('back')}街头</button>${wallet(s.balance,giftUnlocked(s),waitingGift(s))}</header>
    <section class="results">
      <div class="result-emblem ${newBest?'record':''}">${art(newBest?'trophy':'jiaozi')}<span>${newBest?'新纪录！':'本次得分'}</span><i class="foil-star" aria-hidden="true"></i></div>
      <strong class="gold-type" data-count="${score}">${number(score)}</strong>
      <ul class="feats">${feats.map(title=>'<li>'+title+'</li>').join('')}</ul>
      <div class="receipt">
        <span>${glyph('pin')}${number(meters)} <em>m</em></span>
        <span>${art('coin')}+${number(coins+bonus)}</span>
      </div>
      <div class="trip"><button data-do="trip" class="${lapsAt(meters)?'stamped':''}" aria-label="${trip}，查看本趟环线票${g.jobPoints?'及'+g.job.seal+'章':''}">
        ${glyph('tram')}${trip}${g.jobPoints?`<em>${g.job.seal}</em>`:''}${glyph('arrow')}
      </button></div>
      ${g.letters||flowers||boxes.length?`<div class="rewards">
        ${g.letters?`<span>${art('letter')}${complete?'+'+dailyPrize:s.letters+'/6'}</span>`:''}
        ${flowers?`<span>${art('flower')}+${flowers*15}</span>`:''}
        ${boxes.length?`<button data-do="prizes" aria-label="查看宝箱奖励">${art('box')}×${boxes.length}${glyph('arrow')}</button>`:''}
      </div>`:''}
      ${tickets.length||issued?`<div class="souvenirs">
        ${milestones.map((m,i)=>tickets.includes(m)?`<button data-do="ticket" data-index="${i}">${m} m${issued?'':' 纪念票'} ${glyph('arrow')}</button>`:'').join('')}
        ${issued?`<button data-do="passport">全线通行证 ${glyph('arrow')}</button>`:''}
      </div>`:''}
      ${cta('start','再跑一次','reset')}
    </section>`
}
export function prizes(p:Settlement){
  const bag=new Map<number,number>()
  for(const value of p.boxes)bag.set(value,(bag.get(value)??0)+1)
  const stacks=[...bag].sort(([a],[b])=>b-a)
  const shower=Array.from({length:11},(_,i)=>{
    const a=Math.PI*(.054+i*.089)
    const length=6.73+(i%3)*.73
    return `<b style="--x:${(Math.cos(a)*length).toFixed(2)}rem;--y:${(-Math.sin(a)*length).toFixed(2)}rem;--lag:${.33+(i%4)*.032}s">${art('coin')}</b>`
  }).join('')
  return `<div class="unbox">${art('box')}${shower}</div>
    <h2>${bag.has(128)?'开出大奖啦！':'神秘宝箱 × '+p.boxes.length}</h2>
    <div class="jackpot">${art('coin')} +${number(p.boxes.reduce((a,b)=>a+b,0))}</div>
    ${p.boxes.length>1?`<div class="stacks">${stacks.map(([value,count])=>`<span>${value} <em>× ${count}</em></span>`).join('')}</div>`:''}
    ${cta('close','收下','done')}`
}
