import * as T from 'three'
import {clamp,random,TAU} from '../math'
import type {Melody} from './actor'
import type {Run,Cue} from '../run'
import {mesh} from './model'

const max=384
const frost=0x76f3ff,honey=0xffac1b,pink=0xff3583,cream=0xffed91,white=0xeef5ff
const renderVertex=`
  attribute vec4 where, shape, tint;
  varying vec4 color;
  varying vec3 uvw;
  void main(){
    float age=clamp(where.w,0.,1.);
    float a=shape.z+shape.w*age;
    vec2 v=position.xy;
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    float size=shape.x;
    float mode=shape.y;
    if(mode==5.)size*=smoothstep(0.,.172,age)*(1.+.1*sin(13.*age))*(1.-smoothstep(.65,1.,age));
    else if(mode==2.||mode==4.)size*=1.-pow(1.-age,3.);
    else size*=1.-age*age;
    vec4 p=modelViewMatrix*vec4(where.xyz,1.);
    if(mode==4.) {
      p+=viewMatrix*vec4(size*v.x,-shape.z*size*v.y,size*v.y,0.);
    }else{
      if(mode==3.)v.x*=.184;
      p.xy+=turn*v*size;
    }
    color=tint;
    color.a*=1.-smoothstep(.22,1.,age);
    uvw=vec3(position.xy,mode);
    gl_Position=projectionMatrix*p;
  }`
const renderFragment=`
  varying vec4 color;
  varying vec3 uvw;
  void main(){
    vec2 c=abs(uvw.xy);
    float d=length(c);
    float mask=0.;
    float white=.0;
    if(uvw.z<.5){
      float beam=pow(max(0.,1.-min(c.x,c.y)*8.),1.58)*max(.0,1.-max(c.x,c.y));
      float flare=length(sqrt(c));
      mask=1.2*beam+.65*(1.-smoothstep(.22,.68,flare))+.11*max(.0,1.-d);
      white=1.-smoothstep(.033,.118,d);
    }else if(uvw.z<1.5){
      mask=1.-smoothstep(.041,.717,d);
      white=1.-smoothstep(.0,.292,d);
    }else if(uvw.z>4.5){
      float heart=length(vec2(c.x*1.055,uvw.y+.221-.711*sqrt(c.x)));
      float rim=abs(heart-.589);
      mask=.73*(1.-smoothstep(.571,.662,heart))+.39*(1.-smoothstep(.02,.215,rim));
      float shine=length((uvw.xy-vec2(-.287,.367))*vec2(.85,1.33));
      white=.43*(1.-smoothstep(.023,.128,shine))+.168*(1.-smoothstep(.01,.077,rim));
    }else if(uvw.z==3.){
      float diamond=c.x+c.y;
      mask=1.-smoothstep(.621,.96,diamond);
      white=(1.-smoothstep(.143,.586,diamond))*.47;
    }else{
      float r=abs(d-.835);
      mask=1.-smoothstep(.004,.03,r)+.29*(1.-smoothstep(.016,.103,r));
    }
    gl_FragColor=vec4(mix(color.rgb,vec3(3.),white),color.a*mask);
  }`

type Grain={life:number;ttl:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;
  wind:number;gravity:number;scale:number;alpha:number;shape:number;angle:number;twist:number;color:T.Color}
const seed=():Grain=>({life:0,ttl:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,wind:0,gravity:0,
  scale:0,alpha:0,shape:0,angle:0,twist:0,color:new T.Color()})
function buffer(){
  return new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
}
export class Sparks {
  readonly pulse=new T.Color(0)
  private particles=Array.from({length:max},seed)
  private cursor=0
  private where=buffer()
  private shape=buffer()
  private tint=buffer()
  private geometry=new T.InstancedBufferGeometry()
  private r=random(851)
  private heel=-1
  private trail=0
  private magnet=0
  private lastStep=0
  private active=0
  private wasHome=false
  private wave=0
  private palm=new T.Vector3()
  private glow:T.PointLight
  constructor(scene:T.Scene){
    const g=this.geometry
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
    g.setIndex([0,1,2,2,1,3])
    g.setAttribute('where',this.where)
    g.setAttribute('shape',this.shape)
    g.setAttribute('tint',this.tint)
    g.instanceCount=0
    const m=mesh(scene,g,new T.ShaderMaterial({
      vertexShader:renderVertex,fragmentShader:renderFragment,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,forceSinglePass:true
    }))
    m.frustumCulled=false
    m.layers.set(1)
    m.renderOrder=14
    this.glow=new T.PointLight(honey,0,3.75,2)
    scene.add(this.glow)
  }
  private spawn(x:number,y:number,z:number,tone:number,shape:number,size:number,ttl:number){
    const p=this.particles[this.cursor++%max]
    p.x=x;p.y=y;p.z=z
    p.vx=p.vy=p.vz=p.life=p.gravity=p.wind=0
    p.shape=shape
    p.color.set(tone).multiplyScalar(shape===1?1.07:1.75)
    p.scale=size
    p.ttl=ttl
    p.alpha=.765
    p.angle=0
    p.twist=0
    return p
  }
  private burst(x:number,y:number,n:number,color:number,alt:number,radius:number,strength:number){
    const r=this.r
    for(let i=0;i<n;i++){
      const angle=(i+r()*.87)*TAU/n
      const speed=strength*(.645+r()*.683)
      const cos=Math.cos(angle),sin=Math.sin(angle)
      const p=this.spawn(x+cos*radius,y+sin*radius,.252+r()*.343,i%3===0?alt:color,i%3===2?3:i%3,
        (.073+.127*r())*(i%3===1?.523:1),.257+.236*r())
      p.vx=speed*cos;p.vy=speed*sin+.62;p.vz=r()*1.127
      p.gravity=2.71
      p.angle=p.shape===3?angle-Math.PI*.5:angle*.02
      p.twist=p.shape===3?0:r()*.83-.35
      p.wind=.108
    }
  }
  private splash(x:number,y:number,n:number,size:number,tone:number,z=.11,grade=0) {
    const r=this.r
    for(let i=0;i<n;i++){
      const s=i%2===0?-1:1
      const p=this.spawn(x+s*r()*.16,y+.051,z+r()*.131,tone,i%3===1?3:1,
        (.029+.076*r())*size,.149+r()*.205)
      p.vx=s*(.48+r()*1.74)*size
      p.vy=(.394+r()*1.571)*size
      p.vz=r()*1.296
      p.angle=-s*(.566+r()*.931)
      p.gravity=12.47
      p.alpha=.535
      p.wind=.302
    }
    if(n>6){
      const ring=this.spawn(x,y+.062,z-.08,tone,4,.93*size,.238)
      ring.angle=grade
      ring.alpha=.449
      ring.wind=.35
    }
  }
  private flash(color:number,glow:number,intensity:number){
    this.pulse.set(color).multiplyScalar(glow*.337)
    this.glow.color.set(color)
    this.glow.intensity=intensity
  }
  cue(g:Run,e:Cue,boardTint:number){
    const x=g.x,y=g.y,c=y+(g.sliding?.55:1.136)
    switch(e){
      case 'go':this.clear();break
      case 'coin':{
        const bonus=!!g.power.double,bright=bonus?0xff6698:honey
        this.burst(x,c,6,bright,cream,.239,1.647)
        const p=this.spawn(x,c,.276,cream,0,.224,.152)
        p.vy=.778;p.alpha=.548
        if(g.streak>1&&g.streak%10===0)this.burst(x,c+.16,9,cream,pink,.334,2.32)
        this.glow.color.set(bonus?pink:honey)
        this.glow.intensity=Math.max(.736,this.glow.intensity)
        break
      }
      case 'up':
        this.splash(x,y,g.power.shoes>0?16:9,1.12,g.power.shoes>0?pink:white)
        break
      case 'rebound':
        this.spawn(x,y,.08,frost,4,1.61,.367)
        for(const s of [-1,1])this.burst(x+s*.33,y,9,frost,white,.281,2.27)
        break
      case 'chime':case 'rescue':{
        const count=e==='rescue'?3:1
        for(let i=0;i<count;i++)this.spawn(x,y+.21+i*.396,0,0x83ffe8,4,1.7+i*.18,.427+i*.092)
        this.burst(x,c,12*count,0x5dffe5,honey,.466,2.611)
        break
      }
      case 'land':
        this.splash(x,y,g.diving?24:13,g.diving?1.51:1.25,0x88c8f9)
        break
      case 'left':case 'right':
        if(!g.sky&&!g.airborne)this.splash(x,y,6,.827,frost)
        break
      case 'down':
        this.splash(x,y,6,.771,g.shield?boardTint:white)
        break
      case 'skim':
        this.burst(x-Math.sign(g.lean)*.558,c-.23,12,frost,cream,.352,1.97)
        break
      case 'beat':
        for(const s of [-1,1]){
          this.burst(x+s*.73,c-.24,6,frost,cream,.173,1.44)
        }
        break
      case 'stumble':
        this.flash(0xff6729,.294,3.77)
        this.burst(x,c,19,honey,pink,.372,2.773)
        break
      case 'bump':
        this.burst(x,c,33,pink,honey,.35,3.46)
        this.flash(0xff173b,.972,5.4)
        break
      case 'sit':{
        const floor=g.floorAt(.911),grade=floor-g.floorAt(1.911)
        this.splash(x,floor,22,1.48,0x9bdcff,.941,grade)
        const ripple=this.spawn(x,floor+.043,.911,0xffe1b3,4,1.826,.447)
        ripple.angle=grade
        ripple.alpha=.259
        break
      }
      case 'break':{
        this.burst(x,c,43,boardTint,white,.6,3.737)
        this.spawn(x,c+.19,0,boardTint,2,1.44,.351)
        this.flash(boardTint,.821,7.32)
        break
      }
      case 'board':
        this.flash(boardTint,.168,3.3)
        this.splash(x,y,22,1.4,boardTint)
        this.spawn(x,y+.1,0,boardTint,4,1.88,.425).wind=.17
        break
      case 'jet':case 'magnet':case 'double':case 'box':case 'shoes':case 'letter':case 'stamp':case 'flower':{
        const tone=e==='magnet'||e==='double'||e==='stamp'||e==='flower'?pink:e==='box'?honey:frost
        this.flash(tone,.29,4.385)
        this.spawn(x,y+1.201,0,tone,2,1.286,.363).alpha=.482
        this.burst(x,c,24,tone,cream,.323,3.017)
        break
      }
      case 'endJet':
        this.splash(x,.074,23,1.53,frost)
        this.flash(frost,.468,4.81)
        break
    }
  }
  private clear(){
    for(const p of this.particles)p.ttl=0
    this.heel=-1
    this.trail=this.magnet=this.lastStep=0
    this.pulse.set(0)
    this.glow.intensity=0
  }
  // A tap sends three little hearts from the waving hand. Sampling the
  // hand bone after animation keeps the gesture attached to her fingertips.
  private greeting(hero:Melody){
    const rose=hero.blooming
    const amount=hero.wave+(hero.sending?.183:0)
    if(!hero.trial&&hero.root.visible&&amount>0){
      for(let i=0;i<3;i++){
        const start=(rose?1.286:1.157)-i*.166
        if(amount>start||this.wave<=start)continue
        const point=(rose?hero.blossom:hero.wavingHand).getWorldPosition(this.palm)
        const side=rose||!hero.denim?1:-1
        const x=point.x+side*(rose?.166:hero.sending?.125:.047)
        const y=point.y+(rose?.082:hero.sending?.061:.096),z=point.z-.128
        const color=rose?(i===1?0x84edff:0x436cff):(i===1?0xff8898:0xff2966)
        const p=this.spawn(x,y,z,color,5,rose?(i===0?.115:.084):i===0?.148:.101,.952-i*.054)
        p.vx=side*((rose?.37:hero.sending?.328:0)+(i===1?.481:i===0?.096:-.193))
        p.vy=.621-i*.036;p.gravity=.303
        p.angle=i===1?.233:-.16;p.twist=i===1?.286:-.25
        p.alpha=.941
        for(let j=0;j<4;j++){
          const glint=this.spawn(x,y,z,j===1?rose?frost:pink:cream,0,.039+this.r()*.049,.478+this.r()*.439)
          if(rose){glint.alpha=.73;glint.scale*=.628}
          glint.vx=side*(this.r()-.33)*.971
          glint.vy=this.r()*.618+.153
          glint.twist=this.r()-.44
        }
      }
    }
    this.wave=amount
  }
  update(g:Run,dt:number,boardTint:number,hero:Melody){
    this.pulse.multiplyScalar(Math.exp(-dt*7.392))
    this.glow.intensity*=Math.exp(-dt*11.652)
    this.glow.position.set(g.x+.102,g.y+1.335,.774)
    if(g.mode==='menu'){
      if(!this.wasHome&&this.active)this.clear()
      this.greeting(hero)
      this.wasHome=true
    }else this.wasHome=false
    const r=this.r
    const {x,y,step}=g
    if(g.mode==='play'){
      if(g.sky||g.shield>0){
        if(!(g.sky?hero.rush.air:g.jade))this.trail+=dt*(g.sky?56:38)
        const height=g.sky?1.075:.135
        while(this.trail>=1) {
          this.trail--
          const s=r()<.5?-1:1
          const p=this.spawn(x+s*(.122+r()*.285),y+height,.58,g.sky?frost:boardTint,r()>.49?1:0,.034+r()*.093,.133+.191*r())
          p.wind=.574;p.vx=s*(.39+.708*r())
          p.vy=g.sky?(-1.113-r()*3.16):1.096*r()
          p.twist=r()*1.88
        }
      }else if(!g.airborne&&!g.sliding){
        const heel=Math.floor((step-.198)/Math.PI)
        if(heel!==this.heel&&this.lastStep<step){
          this.heel=heel
          const foot=hero.marks[heel%2?1:0]
          this.splash(foot.x,y,5,.841,g.power.shoes>0?0xffb14b:0x93cfff,foot.z)
        }
      }
      if(g.magnet&&!g.sky){
        this.magnet+=dt
        if(this.magnet>.467){
          this.magnet-=.467
          const p=this.spawn(x,y+.13,.062,g.power.magnet?0xff4059:0x63ffd5,4,1.81,.554)
          p.alpha=.35
        }
      }
    }
    this.lastStep=step
    let n=0
    const speed=g.playing?g.speed:0
    for(const p of this.particles){
      if(p.life>=p.ttl)continue
      p.life+=dt
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=(p.vz+p.wind*speed)*dt
      p.vy-=p.gravity*dt
      if(p.y<-.02||p.z>4.48)continue
      this.where.setXYZW(n,p.x,p.y,p.z,clamp(p.life/p.ttl))
      this.shape.setXYZW(n,p.scale,p.shape,p.angle,p.twist)
      this.tint.setXYZW(n,p.color.r,p.color.g,p.color.b,p.alpha)
      n++
    }
    this.geometry.instanceCount=this.active=n
    if(n>0)this.where.needsUpdate=this.shape.needsUpdate=this.tint.needsUpdate=true
  }
}
