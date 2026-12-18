import * as T from 'three'
import {TAU,span,mix,damp,clamp} from '../math'
import {type Leg,type Motion,type Bones,sides} from './stride'

const heights=[0.456,0.409,0.362,0.315,0.268,0.221,0.174,0.127]
const columns=12
interface Node {bone:T.Bone;s:number;c:number}
const wrap=(t:number)=>Math.atan2(Math.sin(t),Math.cos(t))

// The garment is part of the original mesh. The eight control rings are
// attached by angle, so both layers of a pleat move together and keep
// their painted highlights. Work relative to the pelvis before the flip.
export class Drape {
  private rows:Node[][]=[]
  private lag=0
  private wake=0
  private roll=0
  private sideswing=0
  private lastYaw=0
  private twist=0
  constructor(private bones:Bones){
    for(let n=0;n<heights.length;n++){
      this.rows.push(Array.from({length:columns},(_,i)=>{
        const angle=TAU*i/columns
        return {bone:bones['drape'+n+'_'+i],s:Math.sin(angle),c:Math.cos(angle)}
      }))
    }
  }
  update(m:Motion,legs:Leg[],dt:number){
    const {t,step,stride,skate,jump,fly,tuck,land,fall,lean}=m
    const b=this.bones
    this.wake=damp(this.wake,.641*stride+.77*skate+.86*jump+fly,8,dt)
    this.lag=damp(this.lag,lean,9.1,dt)
    this.roll=damp(this.roll,tuck,21,dt)
    this.sideswing=damp(this.sideswing,Math.sin(step-.491)*stride,14,dt)
    const speed=this.wake
    const wind=speed*(1-tuck)
    // A fitted y-section would create a sharp corner directly over the
    // knee. Tension travels up to the belt, then relaxes towards the hem.
    // The complete pleat is displaced along one continuous arched path.
    const k0=legs[0].knee,k1=legs[1].knee
    const a0=legs[0].ankle,a1=legs[1].ankle
    const lead=Math.max(k0.z,k1.z)
    const open=Math.max(0,lead-.042,Math.max(a0.z,a1.z)-.067)
    const rear=Math.max(0,-Math.min(a0.z,a1.z)-.019)
    const lifted=span(-.285,-.16,Math.max(a0.y,a1.y))
    const raised=span(-.176,-.074,Math.max(k0.y,k1.y))
    const corner=Math.max(Math.abs(this.lag),Math.abs(lean))*stride
    const flounce=clamp((a0.z-a1.z)*4.4,-1,1)
    const spring=.034*land+.034*m.launch
    const lift=.027*stride+.028*skate+.047*jump+.039*fly+spring+.011*m.trip
    const ripple=Math.sin(step-.37)
    for(let j=0;j<this.rows.length;j++){
      const row=this.rows[j]
      const v=(.477-heights[j])/.35, sway=v*v
      const bias=Math.pow(v,1.61)*stride
      const arch=Math.sin(Math.min(1,v*(.997+.097*raised))*2.04)
      const extension=span(0,.541-.183*raised,v)
      const bow=(.347*arch+(.732+.191*raised)*extension)*open+.024*sway*stride
      const ease=span(0,.846-.234*lifted,v)
      const train=rear*(.289*v+.629*ease)+(.019+.071*lifted)*Math.sin(2.969*v)*stride+.037*jump*m.rise*ease
      const beat=Math.cos(step*2-1.97*v)
      const raise=lift*v+(.012*stride+.024*fly+.016*jump)*sway
      const y=heights[j]-.436+raise+(.007*beat*stride+.004*Math.sin(t*2.4-v))*sway
      for(const {bone,s,c} of row){
        const wave=Math.sin(5.16*t+3.017*s+v*3.1+2.44*c)
        const flutter=sway*(.0035*wave+.011*wind*Math.sin(t*10.35+4.33*s+3.08*c-v*2.145))
        const dx=(.006*wave+.019*this.sideswing+.043*this.lag*(1-.596*stride))*sway
        const flared=s*(.017*wind+.011*skate)*v+flutter*.34
        const draft=(1-c)*.5*(.026+.043*fly)*wind*sway
        const twist=(k1.z-k0.z)*s*.112*extension
        const edge=c>0?bow+.01*wind*v:train+.022*wind*v
        const dz=(c*edge+twist)*(1-stride*(c<0?.233:.163*span(.323,.813,v)))
        const trail=(.018*stride+.021*(1-c)*wind+.012*lifted*(1-c)*stride+.008*s*ripple*stride)*sway
        const wake=span(.247,-.863,c)*stride*(.071+.043*lifted)*v
        // The trailing ankle catches the hem. Let the opposite side
        // hang loose rather than lifting the entire dress like a cone.
        const heel=Math.max(0,-c)
        const taper=.014-.006*lifted
        const slack=bias*(taper*heel+.014*(1-flounce*s)*(.24+.76*heel))
        const targetY=y+trail+wake+flutter-slack+.007*heel*v*corner
        const targetZ=-.008+dz-draft+.023*corner*c*v+.018*stride*sway*span(-.03,-.78,c)
        const foldY=heights[j]-.436+v*.124+.044*v*(1-v)*c
        const foldZ=-.008+span(0,.314,v)*(.111+.073*c)-.082*sway
        bone.position.set(
          mix(dx+flared,-.03*s*sway,tuck),
          mix(targetY,foldY,tuck)+v*.005*fall,
          mix(targetZ,foldZ,tuck)
        )
        if(m.skim>0){
          const f=j/7
          // Gather the two tiers over the forward knee. Keep a longer
          // fold behind the trailing shoe, away from the hot sockets.
          bone.position.y+=(.165*f+.102*Math.max(0,c)*Math.sin(f*Math.PI)-.011*f*s)*m.skim
          bone.position.z+=(.024+.022*Math.max(0,-c))*f*m.skim
        }
        if(m.spill.lap>0){
          // Gather the front over her raised knees, spill the two side
          // panels outward, and leave a fan of pleats behind her on the road.
          const {lap,bump}=m.spill
          const f=j/7
          const front=span(.005,.874,c)
          const over=.039+.091*span(.0,.327,f)-.087*span(.578,1,f)
          const under=.024-.101*span(0,.624,f)
          const swish=flutter*.57+bump*(.146+.232*f)
          const pool=.019*span(.047,.949,f)
          bone.position.x=mix(bone.position.x,s*pool+.021*f*front*s+.028*f*span(-.79,-.962,s),lap)
          // The knees arrive at the waist before the waistband comes
          // down. Give the pleats space during this passing pose as well.
          const passing=m.spill.kick*span(-.14,.684,c)*Math.sin(Math.PI*(.1+.793*f))
          bone.position.y=mix(bone.position.y,mix(under,over,front)+swish,lap)+.092*passing
          bone.position.z=mix(bone.position.z,-.008+(.038*span(0,.42,f)+.165*f)*front+
            pool*Math.min(0,c)+.004*wave*f,lap)
        }
        if(m.seat>0){
          // Side saddle. Spread the back panels over her seat while the
          // front drops over both knees; keep the original pleat radii.
          const f=span(.028,.668,c),v0=j/7
          const knee=span(.023,.507,v0)
          const over=.024-.054*span(0,.481,v0)-.004*v0+.009*span(.0,-.65,s)*v0
          const tuckUnder=.069*Math.pow(v0,1.24)*span(.556,-.876,c)*(.134+.866*span(-1,-.614,s))
          const fall=.033+.014*span(0,.231,v0)-.049*span(.231,.479,v0)-.176*span(.443,1.04,v0)
          const side=(s<0?.032:.017)*s*v0
          const hem=flutter*.41+.007*Math.sin(t*3.88+s)*v0
          bone.position.x=mix(bone.position.x,-side+.009*v0,m.seat)
          bone.position.y=mix(bone.position.y,mix(over-tuckUnder,fall,f)+hem,m.seat)
          bone.position.z=mix(bone.position.z,-.008+v0*(.018*f-.039*(1-f))+.132*knee*f+hem*.53,m.seat)
        }
      }
    }
    // The curls lag a glance and a lane change. A shorter response at
    // the roots keeps the original hairline fixed to the skull.
    const yaw=b.neck.rotation.y+b.head.rotation.y
    const rate=wrap(yaw-this.lastYaw)/Math.max(dt,.001)
    this.lastYaw=yaw
    this.twist=damp(this.twist,clamp(rate,-2,2),10,dt)
    for(let i=0;i<2;i++){
      const s=i?1:-1
      for(let j=0;j<4;j++){
        const k=sides[i],swing=t*3.137-.568*j+.275*s
        const wave=Math.sin(swing)*.019+speed*.043*Math.sin(step*1.964-j*.87+.416*s)
        const free=.3+.233*j
        b['wave'+j+k].rotation.set(
          (.087*speed+.065*fly+.021*land-.122*this.roll+wave+.103*m.spill.kick-.127*m.spill.bend)*free,
          -yaw*.182-this.twist*.043*free+s*.012*speed,
          .043*this.lag+wave*.43+s*.018*speed+.033*stride*Math.sin(step-.54*j-.162))
      }
    }
    for(let j=0;j<4;j++){
      const a=.43+j*.19
      const curl=.031*Math.sin(t*2.63-.47*j)+stride*.054*Math.cos(step*2-.66*j)
      b['lock'+j].rotation.set(
        a*(-.031-.072*jump-.093*m.launch+.051*fly+curl),
        -.245*yaw-.039*this.twist,a*(.049*this.lag+.018*Math.sin(t*3.6-j*.9))-.021*stride)
    }
    // Brush the loose curl back as her hand rises to her face.
    const brush=m.gift*(1-.741*m.toss)
    b.lock0.rotation.x+=.297*brush
    b.lock0.rotation.z+=.164*brush
    b.lock1.position.x=.014+.011*brush
    b.lock1.position.z=.045-.009*brush
    const jog=Math.sin(step*2-.97)*stride
    const sway=Math.sin(t*1.63)
    b.satchel.rotation.set(-.062*stride-.124*jump-.03*jog-.167*tuck-.037*land,
      .02*sway+.045*stride*Math.sin(step)+.078*this.lag,
      .024-.137*stride+.153*jump+.112*skate+.017*sway-.058*this.lag)
    b.satchel.position.set(.097-.039*stride-.012*tuck,.57-.616+.008*jog+.014*jump,.117+.016*stride+.027*tuck)
    b.bow.rotation.set(-.081*speed+.1*jog,-.09*speed,.082*this.lag)
    b.satchel.position.y+=.022*m.seat+.029*m.spill.lap
    b.satchel.rotation.z+=.397*m.spill.lap
    b.satchel.rotation.x+=.244*m.spill.lap-.294*m.spill.kick
    b.satchel.position.x+=.019*m.spill.lap
    b.silk.rotation.set(.401*speed+.16*fly+.111*jog,.08*sway-.13*lean,.069+.18*wind+.091*Math.sin(step-.273)*stride)
    b.ribbon.rotation.set(.083*sway+.217*speed+.135*stride*Math.sin(step*2-.77),-.157*speed,.114*wind+.107*this.lag)
    b.tie.rotation.set(.47*wind-.16*land,.1*sway,.14*wind)
  }
}
