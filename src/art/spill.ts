import {clamp,span} from '../math'
import {coda} from '../coda'

// A small hop, a much faster fall, then two successively softer contacts.
// Units are the original rig's one-unit standing height. The seat stays
// planted after the second contact; only shoulders and head keep swaying.
export class Spill {
  turn=0
  recoil=0
  brace=0
  reach=0
  sit=0
  bump=0
  bend=0
  slide=0
  kick=0
  sway=0
  peek=0
  tap=0
  lap=0
  time=-1

  sample(t:number,cheer:number){
    if(t<0&&this.time<0)return
    this.time=t
    const hit=t-coda.sit
    const drop=clamp(1+hit/.388)
    this.turn=span(.059,.443,t)
    this.recoil=span(.0,.098,t)*span(.307,.114,t)
    this.brace=span(.114,.334,t)*span(.618,.401,t)
    this.reach=span(.245,.677,t)
    this.kick=span(.129,.427,t)*span(.709,.454,t)
    this.sit=drop*drop
    const lift=(start:number,length:number)=>{
      const a=clamp((hit-start)/length)
      return 4*a*(1-a)
    }
    this.bump=.038*lift(0,.183)+.009*lift(.183,.104)
    this.slide=.706*span(.073,.667,t)+.173*span(.508,.956,t)
    this.lap=span(.305,.681,t)
    this.bend=span(-.08,.049,hit)*span(.297,.055,hit)
    const tilt=t-coda.perch
    this.tap=span(-.039,.058,tilt)*span(.247,.066,tilt)
    const w=span(.019,.264,hit)*span(coda.wake,coda.wake-1,t)
    this.sway=w*(.68*Math.sin(5.21*hit)+.46*Math.sin(3.656*hit))
    const look=t-coda.wake
    this.peek=span(.0,.284,look)*span(1.48,.872,look)
    if(cheer<1.13){
      this.tap=Math.max(this.tap,.56*span(.193,.278,cheer)*span(.472,.298,cheer))
      const again=span(.115,.403,cheer)*span(1.13,.668,cheer)
      this.peek=Math.max(this.peek,.78*again*span(.811,1.225,look))
    }
  }
}
