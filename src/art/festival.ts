import * as T from 'three'
import {random,span,TAU} from '../math'
import type {Run} from '../run'
import {harbourStart,lapLength} from '../route'
import {insignia} from './insignia'

// One particle draw for each show. All tails are analytic samples of the
// same path; there is nothing to allocate or recycle during a burst.
const vertex=`
  uniform float age;
  uniform float height;
  uniform float intensity;
  uniform float altitude;
  attribute vec4 flight;
  attribute vec4 base;
  attribute vec3 ink;
  varying vec4 pigment;
  void main(){
    float stage=age-base.w;
    float tail=flight.x;
    float life=flight.y;
    float t=stage-tail*.133;
    vec3 centre=base.xyz;
    centre.y+=altitude;
    float spark=0.;
    vec3 offset;
    if(t<0.){
      float fuse=clamp(-t/.676,0.,1.);
      offset=vec3(sin(centre.x)*fuse+sin(t*11.)*.239,-13.*fuse-5.3*fuse*fuse,.0);
      spark=flight.w<.09?1.-smoothstep(.815,1.,fuse):0.;
    }else{
      float outward=1.-exp(-t*3.92);
      float fall=2.67*t*t;
      offset=position*outward;
      offset.y-=fall;
      offset.x+=t*t*.87;
      float glitter=.78+.22*sin(t*29.+flight.z*628.);
      spark=glitter*(1.-smoothstep(life*.53,life,t));
    }
    float alpha=spark*intensity*(1.-smoothstep(.033,1.01,tail));
    float core=(1.-smoothstep(.0,.219,tail))*(.48+1.35*flight.w);
    float flash=1.-smoothstep(.0,.167,abs(t));
    vec4 p=modelViewMatrix*vec4(centre+offset,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(height*(.167+.139*core+.137*flash)/max(-p.z,13.),1.32,14.);
    pigment=vec4(mix(ink,vec3(2.87,2.04,1.63),flash*.85)*(1.+core),alpha);
  }`
const fragment=`
  varying vec4 pigment;
  void main(){
    vec2 a=gl_PointCoord*2.-1.;
    float d=dot(a,a);
    float hot=1.-smoothstep(.005,.16,d);
    float fade=1.-smoothstep(.0,.96,d);
    gl_FragColor=vec4(pigment.rgb*(hot+fade*.37),pigment.a);
  }`
type Burst=[time:number,x:number,y:number,z:number,r:number,tone:number,shape?:'heart'|'flower'|'willow'|'rose'|'crown']
const ivory=0xffc774,china=0xff3a73,teal=0x49eaff,pink=0xff91d5,blue=0x827aff
const sky:Burst[]=[
  [1.93,-29,51,-53,5.24,ivory,'willow'],
  [2.33,29,46,-58,5.75,teal],
  [3.21,17.6,51.3,-55,7.91,china,'heart'],
  [3.91,-18.4,48.9,-58,4.54,teal],
  [4.31,-25,51.4,-54,5.83,pink,'flower'],
  [5.06,27.4,50,-48,5.34,ivory,'willow'],
  [5.93,-19.4,47,-52,6.673,china,'heart'],
  [6.19,15.7,50.36,-46,4.28,teal,'flower'],
  [6.49,21.82,49,-46,3.74,blue],
  [7.03,36.3,54,-56,5.86,ivory,'willow']
]
const shore:Burst[]=[
  [.51,30,13,-52,4.53,teal],
  [.79,19.4,15,-64,5.296,china,'flower'],
  [1.66,23.14,13.75,-55,6.36,ivory,'willow'],
  [2.63,30,15,-62,5.23,blue],
  [3.51,17.59,12.67,-57,5.58,pink,'heart'],
  [4.74,37.82,13.4,-60,5.78,teal,'willow']
]
const seeds=random(61073)
function show(bursts:Burst[],material:T.ShaderMaterial){
  const pos:number[]=[],start:number[]=[],flight:number[]=[],color:number[]=[]
  for(const [delay,x,y,z,size,hex,shape] of bursts){
    const drawing=shape==='crown'||shape==='rose'?insignia(shape):null
    const count=drawing?.length??(shape==='heart'?216:148)
    const hue=new T.Color(hex),gilt=new T.Color(ivory)
    for(let i=0;i<count;i++){
      const q=seeds(),speed=seeds(),rnd=seeds()
      const a=(i+q*.28)*TAU/count
      const sx=Math.sin(a),cy=Math.cos(a)
      const tint=hue.clone().lerp(gilt,shape==='heart'?.027:seeds()**4*.82)
      let dx=sx,dy=cy,dz=0,r=size
      if(drawing){
        const point=drawing[i]
        dx=point.x;dy=point.y;dz=(speed-.5)*.037
        tint.setHex(point.ink).multiplyScalar(shape==='rose'?.61:.79)
        r*=.989+.023*rnd
      }else if(shape==='heart'){
        dx=sx**3
        dy=(13*cy-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2)/16
        dz=(speed-.5)*.19
        r*=.93+.093*rnd
      }else if(shape==='flower'){
        r*=i%6===0?speed*.48:(.707+.22*Math.cos(5*a))*(.948+.12*rnd)
        if(i%12===0)tint.copy(gilt)
      }else{
        dz=q*2-1
        if(shape==='willow')dy=.49+.48*cy
        r*=Math.sqrt(1.-dz*dz)*(.83+.26*rnd)
      }
      const tail=shape==='willow'?14:8
      const lifespan=drawing?1.56+.28*speed:(shape==='heart'?1.5:1.22)*(.74+.39*speed)
      for(let j=0;j<tail;j++){
        pos.push(dx*r,dy*r,dz*r)
        start.push(x,y,z,delay+q*.035)
        flight.push(j/(tail-1),lifespan,rnd,speed)
        color.push(tint.r*2.42,tint.g*2.42,tint.b*2.42)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('base',new T.Float32BufferAttribute(start,4))
  g.setAttribute('flight',new T.Float32BufferAttribute(flight,4))
  g.setAttribute('ink',new T.Float32BufferAttribute(color,3))
  const result=new T.Points(g,material)
  result.frustumCulled=false
  result.renderOrder=7
  return result
}

export class Festival {
  private shader=new T.ShaderMaterial({
    uniforms:{age:{value:0},intensity:{value:0},altitude:{value:0},height:{value:960}},
    vertexShader:vertex,fragmentShader:fragment,blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,toneMapped:false
  })
  private aerial=show(sky,this.shader)
  private pier=show(shore,this.shader)
  // A single extra draw, only after a successful fork. No HUD prompt
  // spoils the surprise; the sky answers the player's actual choice.
  private crown=show([[5.98,0,45.63,-37,5.63,ivory,'crown']],this.shader)
  private rose=show([[5.98,0,45.63,-37,5.63,teal,'rose']],this.shader)
  constructor(s:T.Scene){
    this.aerial.name='維港煙花'
    this.pier.name='維港煙花'
    s.add(this.aerial,this.pier,this.crown,this.rose)
  }
  update(g:Run,pixels:number){
    const high=g.sky&&g.y>20
    const answer=high&&g.power.jet<4.31&&g.power.jet>1.64
    this.crown.visible=answer&&g.skySign==='crown'
    this.rose.visible=answer&&g.skySign==='rose'
    const d=g.coast%lapLength
    const glow=span(harbourStart-29,harbourStart+19,d)*span(lapLength,lapLength-26,d)
    this.aerial.visible=high
    this.pier.visible=!high&&glow>0&&g.y<8
    if(!this.pier.visible&&!high)return
    const u=this.shader.uniforms
    u.height.value=pixels
    u.age.value=high?9.6-g.power.jet:(g.clock%6.46)
    u.intensity.value=high?span(25,36,g.y):glow*span(8,4,g.y)
    u.altitude.value=high?g.y-37:0
  }
}
