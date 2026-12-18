import {random} from './math'

export const zones=['旺角','廟街','維港'] as const
// All civil works sit on whole 24 m blocks. A departure permutes the
// districts, never the metre marks or a previous ticket's lap length.
export const blockLength=24, blocksPerZone=25
export const zoneLength=blocksPerZone*blockLength
export const harbourStart=zoneLength*2
export const lapLength=zoneLength*zones.length

// Each night service has its own two-character ticket punch. The first
// three travel in one direction, the last three in the other.
const jobs=[
  {seal:'连星',title:'连收 12 枚星币',key:'bestStreak',goal:12},
  {seal:'合拍',title:'正拍过栏 2 次',key:'beats',goal:2},
  {seal:'凌空',title:'登上 2 节车顶',key:'roofs',goal:2},
  {seal:'花信',title:'拾取一朵洋紫荆',key:'flowers',goal:1},
  {seal:'双响',title:'收集 2 枚叮叮铃',key:'bellsFound',goal:2},
  {seal:'星桥',title:'拿到空中岔路奖励',key:'skyPrizes',goal:1}
] as const
// Keep the water in a continuous 600 m strip even across the lap seam.
export const lines=[
  [0,1,2],[1,2,0],[2,0,1],
  [0,2,1],[1,0,2],[2,1,0]
].map((stops,id)=>{
  const coastOffset=(2-stops.indexOf(2))*zoneLength
  return {id,code:'N0'+(id+1),job:jobs[id],stops,start:stops[0],names:[...stops,stops[0]].map(i=>zones[i]),
    coastOffset,marketAt:(stops.indexOf(1)*zoneLength+coastOffset)%lapLength}
})
export type Line=typeof lines[number]
export const lineFor=(seed:number)=>lines[seed%3+(seed&128?3:0)]
export const firstMove=(seed:number)=>Math.floor(seed/3)%4
export function departure(lastSeed:number,upcoming:number[]=[]){
  const entropy=crypto.getRandomValues(new Uint32Array(1))[0]>>>1
  const draw=random(entropy)
  if(!upcoming.length){
    // Deal each service once per six starts, including across reloads.
    // Visit each district as the terminus before drawing it again.
    const order=(last:number)=>{
      const start=last<0?Math.floor(draw()*3):(last+1+Math.floor(draw()*2))%3
      const second=(start+1+Math.floor(draw()*2))%3
      return [start,second,3-start-second]
    }
    const first=order(lastSeed?lastSeed%3:-1)
    const way=zones.map(()=>draw()<.5?0:3)
    upcoming.push(...first.map(i=>i+way[i]),...order(first[2]).map(i=>i+3-way[i]))
  }
  const id=upcoming.shift()!
  // Bit 7 encodes the direction, the residue mod 12 the station and the
  // opening action. Keep the correction inside this half of the byte.
  // A mirrored roof is still a roof. After a turn open with a vertical
  // move; otherwise choose any of the three actions not just used.
  const last=lastSeed?firstMove(lastSeed):-1
  const move=last<0?Math.floor(draw()*4):last>=2?Math.floor(draw()*2):(last+1+Math.floor(draw()*3))%4
  let seed=Math.floor(entropy/256)*256+(id>=3?128:0)+1+entropy%116
  seed+=(move*3+id%3+12-seed%12)%12
  return seed
}

export const lapsAt=(d:number,length=lapLength)=>Math.floor(Math.max(0,d)/length)
// The reverse view of the starting platform is always the original street.
export const zoneAt=(d:number,length=lapLength,line=lines[0])=>
  d<0?0:line.stops[Math.floor(d/(length/zones.length))%zones.length]
// On the exact crossing print the arrival dot, not an empty new line.
export const lapProgress=(d:number,length=lapLength)=>d>0&&d%length===0?1:d%length/length
