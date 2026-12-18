import {damp,span,clamp} from '../math'
import {type Bones,type Motion,type Leg,sides} from './stride'

// The coat is open. Drive its two edges from their own thighs and the
// centre seam from the trailing leg instead of making a skirt-shaped cone.
export class Tailoring {
  private lag=0
  private twist=0
  private lift=0
  private lastYaw=0
  private rose=0
  private wind=0
  constructor(private b:Bones){}

  update(m:Motion,legs:Leg[],dt:number){
    const {t,step,stride,skate,jump,tuck,lean,fly,land,trip,home,fall}=m
    const b=this.b
    const beat=Math.cos(step*2-1.29)*stride
    const breeze=.82*stride+.764*skate+.886*jump+fly
    const yaw=b.neck.rotation.y+b.head.rotation.y
    const target=clamp((yaw-this.lastYaw)/Math.max(.001,dt),-2,2)
    this.lastYaw=yaw
    this.twist=damp(this.twist,target,10,dt)
    this.lag=damp(this.lag,lean,7.7,dt)
    this.wind=damp(this.wind,breeze,9,dt)
    this.rose=damp(this.rose,.097*beat+.108*land+.147*trip+.072*lean+.048*Math.sin(3.41*t),13,dt)
    const pace=this.wind
    const air=m.air*(1-tuck)
    const rear=span(-.041,-.144,Math.min(legs[0].knee.z,legs[1].knee.z))
    this.lift=damp(this.lift,.163*pace+.169*rear+.166*air+.362*tuck,19,dt)
    b.coatBack.rotation.set(this.lift+.838*m.seat+.811*m.skim+1.154*m.spill.lap,.048*Math.cos(2.04*t)+.129*this.lag,.083*this.lag)
    b.coatEdge.rotation.set(.18*pace-.087*m.seat+.125*tuck+.048*Math.sin(6.12*t)+.066*beat,
      .162*this.lag+.067*stride*Math.sin(step),.107*lean)
    for(let i=0;i<2;i++){
      const sign=i?1:-1,k=sides[i]
      const knee=legs[i].knee.z
      const leading=span(.001,.132,knee)
      const trailing=span(-.02,-.128,knee)
      const swing=sign*Math.cos(step+.537)*stride
      const wave=Math.sin(t*3.382+1.51*i)
      const wing=b['tail'+k],edge=b['flare'+k]
      // Lay the free coat ends behind the hands, then curl the front
      // corners up so their stitched edge, not the lining, touches down.
      wing.position.y=.001+.024*m.spill.lap
      wing.position.z=.004-.046*m.seat-.084*m.spill.lap
      edge.position.y=-.079+.044*m.spill.lap
      edge.position.z=.008-.034*m.spill.lap
      wing.rotation.set(
        -.327*leading+.079*pace+.102*trailing+.061*swing+.105*tuck+1.264*m.seat+.969*m.skim+1.231*m.spill.lap,
        sign*(.036+.17*pace+.216*tuck-.391*m.seat)+.161*this.lag,
        sign*(.063+.182*pace+.113*leading+.037*wave+.128*tuck+.147*m.seat+.808*m.spill.lap)+.077*lean)
      edge.rotation.set(
        .071*pace+.136*trailing-.256*leading+.052*wave+.037*beat+.275*tuck+.073*m.seat+.293*m.skim,
        sign*(.048+.117*pace)+.068*this.lag,.052*wave+.06*sign*pace)
      // Keep the first curl behind the ear; the lower curl reacts to
      // acceleration and to a turn a fraction of a step later.
      // Turning to offer the rose carries the left lock toward her
      // free elbow. Lift at the root, before the delayed curl motion.
      const sweep=i?(.218*m.present+.079*m.scent+.093*m.glance):.067*m.gift
      for(let j=0;j<4;j++){
        const curl=b['wave'+j+k],free=.273+.228*j
        const bounce=.033*Math.sin(t*3.007-.63*j+.53*sign)+.045*stride*Math.cos(2*step-.73*j-.61)
        curl.rotation.set((.091*pace+.107*fly-.081*tuck+.043*land+bounce+.076*m.spill.kick-.127*m.spill.bend)*free+sweep*(j===0?.786:j===1?.514:.071),
          -.183*yaw-.041*this.twist*free+.018*sign*pace,
          .051*this.lag+.015*wave+.021*sign*pace+.037*stride*Math.sin(step-.52*j))
      }
    }
    const breath=Math.sin(2.577*t)
    b.knot.rotation.set(-.044*pace-.006*beat,.102*this.lag,.038*stride)
    b.kerchief.rotation.set(-.109*pace-.05*beat-.116*fly,
      -.101*this.lag+.031*breath,.032+.186*pace+.147*beat-.101*lean)
    b.bobble.rotation.set(.114*pace-.079*beat,-.22*lean,.177*stride*Math.sin(step-.77))
    b.coatEdge.rotation.x-=.059*m.spill.lap
    b.bobble.position.y=.005+.0041*beat+.0032*home*breath+.057*m.spill.lap
    b.bobble.position.x=.083+.02*m.spill.lap
    b.bobble.position.z=.073-.022*m.spill.lap
    // Roll the flower between her fingers on the board; rotating around
    // its own stem keeps the grip fixed as the bloom turns to face us.
    b.rose.rotation.z=2.076*skate+.668*jump+.286*stride+.477*m.spill.kick+.164*m.spill.tap
    b.corolla.rotation.set(.018+.044*breath+this.rose,.084*this.lag+.056*beat,.082*this.rose)
    b.satin.rotation.set(.25*this.rose,.201*lean+.082*Math.sin(4.268*t),
      .138*this.rose+.043*breath)
    b.streamer.rotation.set(.046*breath-.239*pace+.107*beat,.193*pace+.071*waveRibbon(t,step,stride),
      .24*this.lag+.169*stride*Math.cos(step-.87)+.2*tuck-.076*fall)
  }
}
function waveRibbon(t:number,step:number,stride:number){
  return Math.sin(t*4.6)+1.04*stride*Math.sin(step-.98)
}
