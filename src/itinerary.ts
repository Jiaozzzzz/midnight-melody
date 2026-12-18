import {blockLength,blocksPerZone,lapLength,lines} from './circuit'

// The pause card and 3D placement read the same station centres. Small
// street details (flower baskets, lights, etc.) do not count as stops.
const districts=[
  [['station','旺角天桥'],['flowers','花墟拱门'],['cinema','霓虹夜映']],
  [['temple','廟街牌楼'],['river','双鱼花灯'],['jordan','佐敦天桥']],
  [['beacon','海滨灯塔'],['clock','尖沙咀钟楼'],['pier','小轮码头']]
] as const
const centres=[3,12,21]
const journeys=lines.map(line=>line.stops.flatMap((zone,index)=>districts[zone].map(([id,name],i)=>{
  const block=centres[i]
  return {id,name,zone,block,at:(index*blocksPerZone+block+.5)*blockLength}
})))
export const sights=journeys[0]

export function nextSight(meters:number,line=lines[0]){
  const m=Math.floor(meters)%lapLength
  const sights=journeys[line.id]
  const next=sights.find(stop=>stop.at>=m)
  return {next,sights,ahead:(next?.at??lapLength)-m}
}
