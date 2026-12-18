import * as T from 'three'
import {TAU,clamp,mix,span} from '../math'
import {Leg,Motion,type Bones,sides} from './stride'
import {Drape} from './drape'
import {Tailoring} from './tailoring'
import {Footprint} from './contact'

// A wrist goal and an elbow plane are posed independently. The swing is
// continuous through the passing position, even with a wide balloon sleeve.
const palmUp=new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(new T.Vector3(0,-1,0),new T.Vector3(0,0,-1),new T.Vector3(1,0,0))
)
const showing=new T.Quaternion().setFromEuler(new T.Euler(1.246,-.045,1.736,'ZXY'))
class Arm {
  private hand=new T.Vector3()
  private guide=new T.Vector3()
  private q=new T.Vector3()
  private along=new T.Vector3()
  private fore=new T.Vector3()
  private x=new T.Vector3()
  private y=new T.Vector3()
  private z=new T.Vector3()
  private frame=new T.Matrix4()
  private rotate=new T.Quaternion()
  private local=new T.Quaternion()
  private shoulder=new T.Quaternion()
  private fan=new T.Quaternion()
  private angle=new T.Euler()
  private prefix:string
  private chain:T.Bone[]
  constructor(private bones:Bones,private side:number){
    this.prefix=sides[side]
    this.chain=[bones.waist,bones.spine,bones.chest,bones['collar'+this.prefix]]
  }
  update(p:Motion,dt:number){
    const {t,step,home,stride,skate,jump,fly,lean,land,alert,tuck,fall,trip}=p
    const s=this.side?1:-1
    const k=this.prefix,b=this.bones
    const holding=p.rose&&!p.wearing&&!this.side
    const ring=this.side?p.showRing:0
    const free=p.rose?this.side:!this.side
    const wave=free?p.greet:0
    const lift=free?p.spill.brace:0
    const air=Math.max(jump,skate,fly)
    const x=this.x,y=this.y,z=this.z,h=this.hand,e=this.guide
    const phase=step+Math.PI*this.side
    const breath=Math.sin(t*2.577)
    const swing=.5-.5*Math.cos(phase+.651)
    const speed=Math.sin(phase+.651)
    const mid=4*swing*(1-swing)
    const sweep=Math.sin(t*12.08)
    // The forward hand has a high point and a lower passing arc. Carry
    // the other hand with the strap rather than swinging it through the bag.
    const held=this.side&&!p.rose?1-Math.max(air,trip,stride):0
    h.set(s*(.081+.007*breath),-.198+.005*breath,.061)
    e.set(s*.108,-.074,-.091)
    h.lerp(this.q.set(
      s*(.091-.046*swing+.012*mid+(this.side?.017*swing+.012*mid:0)),
      -.16+.168*swing-.048*mid,
      -.119+.293*swing+.068*mid),stride)
    e.lerp(this.q.set(s*(this.side?.073+.026*mid:.056),-.107-.016*mid,-.174+.201*swing),stride)
    const leap=this.side?p.bound:0
    h.lerp(this.q.set(s*(.181+.012*p.drop-.048*leap),-.028+s*.035-.077*p.rise-.067*p.drop+.165*leap,
      -.066+s*.094+.089*p.drop-.021*p.rise),jump)
    e.lerp(this.q.set(s*.119,-.117,-.129),jump)
    // Carve from the hips. Keep the leading elbow soft, with a deeper
    // bend in the trailing arm. Both wrists lag a change of direction.
    const carving=Math.sin(3.114*t+.713*s)
    const bank=lean*s
    const drift=.017*carving-.026*bank
    h.lerp(this.q.set(s*(.141+.018*s+.024*p.air+drift),
      -.096+s*.059-.067*bank-.024*carving+.058*p.air*s-.042*land,
      .038+.101*s+.028*Math.sin(t*2.733+.334*s)-.021*p.drop),skate)
    e.lerp(this.q.set(s*.105,-.102,-.123),skate)
    const liftPalm=free?p.flourish:0
    h.lerp(this.q.set(s*.149,-.031+.011*breath,.133),liftPalm)
    e.lerp(this.q.set(s*.151,-.204,.017),liftPalm)
    h.lerp(this.q.set(s*.218,.026+.025*Math.sin(3.16*t+s*.77),-.066),fly)
    e.lerp(this.q.set(s*.079,-.085,-.132),fly)
    h.lerp(this.q.set(s*.195,.046+.094*s*Math.sin(t*22),.021),trip)
    h.lerp(this.q.set(s*.122,-.072,.139),alert)
    e.lerp(this.q.set(s*.123,-.17,-.082),alert)
    h.lerp(this.q.set(s*.117,-.053,.16),tuck)
    e.lerp(this.q.set(s*.146,-.117,.062),tuck)
    const weight=Math.sin(step*2-.97)*stride
    h.lerp(this.q.set(.03-.008*stride-.011*tuck,-.024+.003*breath+.004*weight,
      .134+.008*stride+.016*tuck),held)
    e.lerp(this.q.set(.149+.01*speed*stride,-.081+.016*stride*speed,.034),held)
    if(p.rose&&this.side){
      const relax=Math.max(home,fall)
      h.lerp(this.q.set(.055+.01*breath,-.189+.008*breath,.063),relax)
      e.lerp(this.q.set(.124,-.151,-.074),relax)
      h.z+=.031*p.present+.013*p.scent
      e.x+=.021*p.present
      e.z+=.029*p.present
    }
    h.lerp(this.q.set(s*(.135+.014*sweep),.079+.009*Math.cos(12.08*t),.121),wave)
    e.lerp(this.q.set(s*.151,-.131,.032),wave)
    h.lerp(this.q.set(s*(.107+.019*sweep),.101+.007*breath,.109+.011*Math.sin(t*8.4)),lift)
    e.lerp(this.q.set(s*.148,-.117,.053),lift)
    const gift=free?p.gift:0
    const offer=p.toss
    h.lerp(this.q.set(s*(-.044+.127*offer),.064-.017*offer,.18+.048*offer),gift)
    const arc=gift*(1-gift)
    h.x+=s*.138*arc
    h.z+=.212*arc
    e.lerp(this.q.set(s*.203,-.086,.052),gift)
    if(holding){
      // Keep the flower to the outside of the face. Its stem stays between
      // thumb and curled index finger, even when she tucks for a roll.
      h.lerp(this.q.set(-.067+.006*breath,-.071+.009*breath,.158),Math.max(home,fall))
      e.lerp(this.q.set(-.179,-.141,-.034),Math.max(home,fall))
      h.lerp(this.q.set(-.119+.028*swing,-.141+.136*swing-.009*mid,-.116+.288*swing+.068*mid),stride)
      e.lerp(this.q.set(-.091,-.119,-.188+.162*swing),stride)
      h.lerp(this.q.set(-.148,-.077,.127),tuck)
      h.x-=.031*alert+.017*skate+.023*jump
      const {scent,present}=p
      // Brush her cheek, then extend the same hand towards the viewer.
      h.lerp(this.q.set(-.017,-.047+.006*breath,.164),scent)
      e.lerp(this.q.set(-.123,-.208,-.012),scent)
      h.lerp(this.q.set(-.003,-.088,.252),present)
      e.lerp(this.q.set(-.129,-.161,.034),present)
      if(p.lowerHand>0){
        h.lerp(this.q.set(-.061,-.184+.005*breath,.083),p.lowerHand)
        e.lerp(this.q.set(-.129,-.121,-.09),p.lowerHand)
      }
    }
    if(p.seat>0){
      // Left hand finds its balance above the wing; let the rose and the
      // satchel travel outside the gecko's head instead of across the eyes.
      const flutter=Math.sin(t*3.36+s*.6)
      const reach=held||(!p.rose&&this.side)
      if(reach)h.lerp(this.q.set(.032,-.018+.008*breath,.133),p.seat)
      else if(holding)h.lerp(this.q.set(-.181,-.014+.022*flutter,.076),p.seat)
      else h.lerp(this.q.set(s*(.196-.024*bank),.077+.031*flutter-.031*bank,.048+.025*flutter),p.seat)
      e.lerp(this.q.set(s*.13,-.126,-.056),p.seat)
    }
    const {reach:plant,bend:ouch,kick,peek,tap}=p.spill
    const collar=b['collar'+k],arm=b['upper'+k],pad=b['cap'+k]
    const brace=free?plant:0
    collar.position.y=.035-.011*brace
    collar.rotation.set(-.107*land+.024*breath,-s*(.092*stride*speed+.032*air),
      s*(.086*wave+.094*gift+.08*lift+.037*air+.021*stride-.152*brace))
    if(brace>0){
      // Solve against a stationary palm, not a fixed angle in a swaying
      // chest. Walk the short collar chain in unscaled model space.
      const origin=x.copy(b.pelvis.position),q=this.shoulder.copy(b.pelvis.quaternion)
      for(const bone of this.chain){
        origin.add(this.q.copy(bone.position).applyQuaternion(q))
        q.multiply(bone.quaternion)
      }
      origin.add(this.q.set(s*.073,-.023,-.004).applyQuaternion(q))
      const floor=(p.rose?.042:.044)+Math.max(0,b.pelvis.position.y-(p.rose?.074:.086))
      const goal=this.q.set(s*((p.rose?.21:.226)+.068*kick),floor+.041*kick,.044)
      h.lerp(goal.sub(origin).applyQuaternion(q.invert()),brace)
      e.lerp(this.q.set(s*.136,-.019,-.129),brace)
    }else if(holding){
      h.lerp(this.q.set(-.143-.032*kick,-.102+.021*breath+.026*tap+.064*peek,.12+.012*ouch),fall)
      e.lerp(this.q.set(-.146,-.087,-.121),fall)
    }else if(held){
      h.lerp(this.q.set(.022,-.021+.01*ouch,.15+.016*kick),fall)
      e.lerp(this.q.set(.173,-.073,.082),fall)
    }
    if(ring>0){
      h.lerp(this.q.set(.109,.032+.006*breath,.152),ring)
      e.lerp(this.q.set(.171,-.194,.108),ring)
    }
    // Ease into extension rather than locking the elbow at full reach.
    const wanted=h.length(),extra=Math.max(0,wanted-.207)
    const reach=Math.max(.066,mix(wanted-extra+.027*(1-Math.exp(-extra/.027)),Math.min(.235,wanted),brace))
    const upper=.120,lower=.116
    const u=(upper*upper-lower*lower+reach*reach)/(2*reach)
    const across=this.along.copy(h).normalize()
    const tip=this.fore.copy(across).multiplyScalar(reach)
    e.addScaledVector(across,-across.dot(e)).setLength(Math.sqrt(Math.max(0,upper*upper-u*u)))
    e.addScaledVector(across,u)
    tip.sub(e).normalize()
    x.copy(e).normalize().multiplyScalar(s)
    y.crossVectors(tip,x).normalize()
    z.crossVectors(x,y)
    const response=dt<=0?1:1-(1-brace)*Math.exp(-dt*(held?59:43))
    this.rotate.setFromRotationMatrix(this.frame.makeBasis(x,y,z))
    arm.quaternion.slerp(this.rotate,response)
    arm.position.x=s*(.073+.009*held+.006*(1-held)*stride-.003*air)
    pad.quaternion.identity().slerp(arm.quaternion,.52)
    pad.position.x=s*(.074+.009*held+.006*(1-held)*stride)
    const target=Math.acos(clamp(s*tip.dot(x),-1,1))
    const bend=mix(-s*b['elbow'+k].rotation.y,target,response),pivot=b['pivot'+k]
    b['elbow'+k].rotation.y=-s*bend
    pivot.rotation.y=-s*.5*bend
    const cushion=.028*Math.sin(bend*.5)**2
    pivot.position.set(s*(.059+cushion*Math.sin(.5*bend)),-.001,.001-cushion*Math.cos(.5*bend))
    b['radius'+k].rotation.x=-s*mix(.097-.312*stride+.391*wave+.245*lift-(1.535+.446*offer)*gift,.451,held)
    b['palm'+k].rotation.set(-s*mix(.049*stride+.077*wave,0,held),
      s*mix(.023-.096*stride+.165*sweep*wave-.061*air,-.575,held),
      -s*mix(.097+.084*stride+.079*wave*Math.sin(12.08*t+.93),.09,held))
    if(wave>0||gift>0||liftPalm>0||lift>0||holding){
      // Solve the palm in collar space, independently of the elbow. A
      // greeting shows the palm; a kiss turns it from lips towards the sky.
      this.local.copy(collar.quaternion).multiply(arm.quaternion)
        .multiply(b['elbow'+k].quaternion).multiply(b['radius'+k].quaternion).invert()
      if(holding){
        const bend=.288*skate+.182*jump-.179*fly-.124*tuck
        this.angle.set(-1.523-.512*stride*(1-swing)+.072*fly+.036*breath+.209*p.scent-.163*p.present,
          2.276-.412*stride+.26*jump+.306*skate+.057*breath,
          .337+.182*stride+.071*speed*stride+bend+.132*lean-.388*p.scent-.149*p.present,'ZYX')
        this.fan.setFromEuler(this.angle)
      }else{
        if(liftPalm>0)this.angle.set(-1.413,2.332,.073,'YXZ')
        else if(gift>0)this.angle.set(-.338+1.717*offer,Math.PI,-.653+.416*offer,'ZXY')
        else this.angle.set(-.046,.218+.117*sweep,.153+.374*Math.sin(12.08*t-.523),'ZXY')
        this.fan.setFromEuler(this.angle).multiply(palmUp)
        // Reflect the entire orientation about the vertical centre plane
        // when greeting with the other hand, not just its wrist angle.
        if(this.side){this.fan.y*=-1;this.fan.z*=-1}
      }
      this.fan.premultiply(this.local)
      if(holding){
        // The local Z axis runs along the stem. Preserve that direction,
        // letting the fingers roll around it rather than folding the hand
        // backwards when the elbow passes the wrist. Ease to neutral on
        // either side of the pi seam, so a high jump cannot flip the grip.
        const wrist=this.angle.setFromQuaternion(this.fan,'XYZ')
        const turn=Math.abs(wrist.z)
        wrist.y=clamp(wrist.y,-.58,.58)
        wrist.z=Math.sign(wrist.z)*Math.min(turn,.675)*(1-.74*span(.725,2.39,turn))*span(Math.PI,2.55,turn)
        this.fan.setFromEuler(wrist)
      }
      b['palm'+k].quaternion.slerp(this.fan,holding?1-p.lowerHand:Math.max(wave,gift,liftPalm,lift))
    }
    if(plant>0&&free){
      // A flat hand needs its own orientation, independent of the elbow's
      // bend plane; point the fingertips diagonally away from the knees.
      this.local.copy(arm.quaternion).multiply(b['elbow'+k].quaternion)
        .multiply(b['radius'+k].quaternion).invert().multiply(this.shoulder)
      this.fan.setFromEuler(this.angle.set(.014,-s*.578,-s*.369,'YXZ')).premultiply(this.local)
      b['palm'+k].quaternion.slerp(this.fan,plant)
    }
    if(ring>0){
      // Distribute pronation along the radius. Twisting only the palm
      // pinches the skin to a point at the edge of the knitted cuff.
      b.radius_l.rotation.x-=1.486*ring
      this.local.copy(collar.quaternion).multiply(arm.quaternion).multiply(b.elbow_l.quaternion)
        .multiply(b.radius_l.quaternion).invert().multiply(showing)
      b.palm_l.quaternion.slerp(this.local,ring)
    }
    const relax=p.rose&&this.side?.232*Math.max(home,fall)*(1-Math.max(wave,lift,gift)):0
    const grip=holding?mix(1.886,.146+.317*p.lowerHand,p.release):(1-ring)*(1-(free?.84*plant:0))*mix(.326+relax-.224*gift+1.016*stride+.193*tuck-.331*air-.332*Math.max(wave,lift)+.193*liftPalm+.097*wave*Math.sin(12.08*t-.981),1.274,held)
    b['fingers'+k].rotation.z=-s*.728*grip
    b['tips'+k].rotation.z=-s*.807*grip
    b['thumb'+k].rotation.set(.132*grip,s*.206*grip,-s*.258*grip)
    if(holding)b.thumb_r.rotation.set(mix(1.286,.074,p.release),-.031,.256*(1-p.release))
  }
}

export class Dance {
  readonly b:Bones={}
  private denim:boolean
  private arms:Arm[]
  private legs:Leg[]
  private cloth:Drape|Tailoring
  private support:Footprint
  constructor(model:T.Object3D,readonly motion=new Motion()){
    model.traverse(o=>{if(o instanceof T.Bone)this.b[o.name]=o})
    this.arms=[new Arm(this.b,0),new Arm(this.b,1)]
    this.legs=[new Leg(this.b,0),new Leg(this.b,1)]
    this.denim=Boolean(this.b.rose)
    this.cloth=this.denim?new Tailoring(this.b):new Drape(this.b)
    this.support=new Footprint(model)
  }
  pose(dt:number){
    const m=this.motion,b=this.b
    m.rose=this.denim
    const {t,step,stride,home,skate,jump,fly,trip,alert,launch,lean,greet,land,roll,tuck,fall}=m
    const breath=Math.sin(2.577*t)
    const counter=Math.cos(step+.535)*stride
    const bob=Math.cos(step*2-1.27)
    const wobble=trip*Math.sin(t*21.167)
    const turn=home*((this.denim?-.268:-.383)+.043*Math.sin(.77*t))
    const hips=b.pelvis
    const rest=.428-.004*home+.0011*breath
    let height=mix(rest,.411-.016*bob,stride)
    height=mix(height,.398-.029*m.air+.006*Math.cos(t*4.17),skate)
    const spill=m.spill
    height-=.031*land+.032*launch+.052*spill.recoil
    height=mix(height,.452,fall)
    height=mix(height,this.denim?.074:.086,spill.sit)+spill.bump
    const low=m.skim
    height=mix(height,.232+.003*breath,low)
    hips.position.set(.009*home+.005*Math.sin(t*1.534)*home-.014*stride*Math.cos(step-.58),
      height,.005+.012*home-.012*skate-.077*low)
    hips.rotation.set(TAU*roll+.017*home+.127*launch+.021*stride,
      +.127*counter+.037*home+.041*fly,
      -.032*home+(.202-.17*skate)*lean+.147*wobble+.023*Math.sin(step)*stride+.167*tuck,'ZXY')
    const seat=m.seat,sideSeat=this.denim?0:seat
    hips.rotation.y+=1.34*sideSeat-.041*seat
    hips.rotation.z-=.176*lean*seat
    const pitch=.032*home+.083*m.scent+.123*m.present+.094*m.gift+(.173+.058*m.pace)*stride+(.161+.079*m.drop-.113*m.rise)*jump+(.142+.118*m.air)*skate+.291*fly-.178*seat+.126*land+.021*breath+1.089*tuck+1.152*low+
      .36*spill.recoil-.257*fall+.11*spill.reach+.35*spill.bend+.051*spill.tap+.044*spill.peek
    const twist=-.851*sideSeat-.339*counter+.22*m.present+.17*home-(.353+.146*m.air)*skate+.187*alert-.143*jump-.047*fall+.112*m.glance+.054*spill.sway+.137*low
    const side=(.116+.17*skate)*lean+.04*home-.077*stride*Math.sin(step+.17)-.041*greet+.126*spill.brace+(this.denim?-.163:.163)*spill.reach+.037*spill.sway-.045*m.glance+.011*fall*breath
    b.waist.rotation.set(.339*pitch,.227*twist,.278*side)
    b.spine.rotation.set(.382*pitch,.364*twist,.397*side)
    b.chest.rotation.set(.279*pitch,.409*twist,.325*side)
    const nod=-.032+.171*m.scent-.164*m.present-(.134+.044*m.pace)*stride-.17*fly+seat*(.066+.051*Math.sin(2.41*t))+(.039+.136*m.drop-.099*m.rise)*jump-.13*skate*m.air+.39*tuck+.131*m.flourish+.119*alert-.397*low+.154*spill.brace+.085*spill.reach-.068*spill.bend+
      .037*spill.sway-.149*m.glance+.113*spill.tap+
      home*(.027*Math.sin(2.415*t)+.121*m.gaze.y)+.016*bob*stride-.096*greet+(.05-.239*m.toss)*m.gift
    const angle=-.414*sideSeat+.103*seat*Math.sin(1.63*t)-turn*.974-.211*m.scent-.172*m.present+home*(-.296+.046*Math.sin(t*1.142)+.196*m.gaze.x)+
      .731*alert+.136*counter+.112*lean+(-.481+(m.fitting?.295+.091*Math.cos(t*2.01):0))*skate-.087*jump+.212*low+.077*fall+.278*spill.brace+.091*m.glance+.094*spill.sway+.027*fall*breath+(this.denim?.461:-.39)*m.flourish
    const cant=.055*seat*Math.sin(2.978*t)-.083*home+.207*m.scent+.213*m.present+.036*alert-.094*lean+.118*greet+.141*m.gift+.106*m.flourish+(this.denim?.093:-.205)*fall+.152*spill.sway+.147*m.glance+.061*spill.tap-.021*stride*Math.cos(step)
    b.neck.rotation.set(.366*nod,.371*angle,.432*cant,'YXZ')
    b.head.rotation.set(.634*nod,.629*angle,.568*cant,'YXZ')
    for(const arm of this.arms)arm.update(m,dt)
    for(const leg of this.legs)leg.update(m,hips)
    this.cloth.update(m,this.legs,dt)
    if(roll>0){
      const planted=span(0,.053,roll)*span(1,.949,roll)
      hips.position.y+=(.002-this.support.lowest())*planted
    }
    return Math.PI+turn-.249*lean*(1-skate)*(1-seat)+.364*alert+.908*skate-.462*low+(.276+.138*m.rise-.194*m.drop)*jump+2.93*fall+.141*spill.kick+.744*tuck*Math.sin(Math.PI*roll)
  }
}
