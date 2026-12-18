import {firstMove} from './circuit'
import {random} from './math'

// Pull whole phrases, not independent obstacles. All three districts have
// the basic vocabulary; the weighted half of the bag is local to the stop.
const basics=['hop','duck','pass','roof','fork','express'] as const
const specials=[
  ['weave','taxi','relay','weave','fork','hurdle'],        // Mong Kok junctions
  ['duet','fork','hurdle','duet','arch','pass'],          // night-market arches
  ['relay','leap','arch','leap','roof','express']         // waterfront trains
] as const
export type Figure=typeof basics[number]|typeof specials[number][number]|'flight'
export const lessonEnd=265

// The two star trails fork from the middle and meet again in the middle.
// Every leg, including the descent, requires at most one swipe. A different
// stream of random numbers keeps flying from re-dealing the road below.
export function starTrail(seed:number,at:number,start:number,end:number){
  const r=random(seed^Math.imul(1+Math.floor(at/100),0x65d200ce))
  const fork=r()<.5?3:4
  const path=[start]
  const side=()=>r()<.5?-1:1
  for(let i=1;i<7;i++){
    const old=path[i-1]
    if(i===fork-1||i===fork+1)path.push(0)
    else if(i===fork)path.push(side())
    else if(i===6&&end!==0)path.push(0)
    else path.push(old===0?side():r()<.24?old:0)
  }
  path.push(end)
  return {fork,path}
}

// Every first trip teaches jump, roll, sidestep and boarding, but the order,
// the side of the street and the scenery are not locked behind a high score.
export class Timetable {
  readonly firstSide:number
  private queue:Figure[]=[]
  private district=-1
  private recent:Figure[]=[]
  constructor(seed:number,private draw:()=>number,private learning:boolean){
    const move=firstMove(seed)
    this.firstSide=move===2?-1:1
    const first=move===0?'hop':move===1?'duck':draw()<.5?'pass':'roof'
    const rest:Figure[]=['hop','duck','pass','roof']
    rest.splice(rest.indexOf(first),1)
    this.queue.push(first)
    if(learning)while(rest.length)this.queue.push(...rest.splice(Math.floor(draw()*rest.length),1))
  }

  take(zone:number,s:number):Figure {
    if(!this.queue.length||this.district!==-1&&zone!==this.district){
      this.district=zone
      this.queue=s<lessonEnd&&this.learning?[...basics]:[...basics,...specials[zone]]
      for(let n=this.queue.length-1;n>0;n--){
        const k=Math.floor(this.draw()*(n+1)),card=this.queue[n]
        this.queue[n]=this.queue[k]
        this.queue[k]=card
      }
    }
    const choice=this.queue.findIndex(f=>!this.recent.includes(f))
    const [card]=this.queue.splice(Math.max(0,choice),1)
    this.recent.unshift(card)
    if(this.recent.length>2)this.recent.pop()
    return card
  }
}
