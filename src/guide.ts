import type {Run} from './run'
import {lessonEnd} from './timetable'

// Keep the prompt inside the move's usable window. It must still work
// if the player reacts to the first frame, not just to the colour change:
// a roll only lasts .64 s, and a previous train can still occupy a turn.
const quiet={tip:-1,respond:false}
const duck={tip:1,respond:true},jump={tip:0,respond:true},spring={tip:4,respond:true}
export function coach(g:Run){
  const s=g.distance
  if(s>lessonEnd||g.sky||g.mode!=='play')return quiet
  const sign=g.route.signals.find(a=>a.at>s)
  if(!sign||sign.at>lessonEnd)return quiet
  const t=(sign.at-s)/g.speed
  if(g.lane!==sign.lane){
    if(t>=.897||t<.093)return quiet
    const tip=(sign.move==='roof'?7:2)+Number(sign.lane>g.lane)
    return {tip,respond:t<.754}
  }
  if(t<.05)return quiet
  if(sign.move==='duck'&&!g.sliding&&t<.59)return duck
  if(sign.move==='hop'&&!g.airborne){
    if(g.power.shoes>.35&&t<.78)return spring
    if(t<.65)return jump
  }
  return quiet
}
