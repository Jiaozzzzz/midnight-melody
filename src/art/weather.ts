import * as T from 'three'
import {random,span} from '../math'
import {catchlight,beamVertex,beamFragment,curtainVertex,curtainFragment} from './mist'
import type {Run} from '../run'
import {lapLength,zoneLength} from '../circuit'
import {mesh} from './model'

// Positions are evaluated on the GPU from world distance and simulation time;
// freezing the game freezes the rain, even when the tab is backgrounded.
function quad(count:number,seed:number){
  const geo=new T.InstancedBufferGeometry(), r=random(seed)
  const data=new Float32Array(count*4)
  for(let i=0;i<data.length;i++)data[i]=r()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  geo.setAttribute('phase',new T.InstancedBufferAttribute(data,4))
  geo.setIndex([0,1,2,2,1,3])
  geo.instanceCount=count
  return geo
}
const rainVertex=catchlight+`
  attribute vec4 phase;
  uniform vec4 progress;
  uniform float rush;
  varying vec2 v;
  varying vec3 tone;
  varying float dust;
  void main(){
    v=position.xy;
    float t=progress.x;
    float s=progress.y;
    float y=progress.z;
    float flight=progress.w;
    float drift=phase.w;
    dust=step(.824,drift);
    float fall=mix(7.8+drift*4.4,.135,dust);
    float u=fract(phase.y-t*fall/15.);
    float x=phase.x*22.-11.;
    float z=mod(phase.z*52.+s,52.)-38.;
    vec3 p=vec3(x+u*1.99-1.,u*15.+max(0.,y-5.7),z);
    p.x+=dust*.39*sin(t*.72+phase.y*28.);
    vec4 q=viewMatrix*vec4(p,1.);
    float d=length(q.xyz);
    float road=smoothstep(.84,3.16,abs(x));
    float fading=smoothstep(1.,3.9,d)*(1.-smoothstep(19.,35.,d));
    float dim=(.18+.82*road)*fading;
    float glow=sin(t*(2.+phase.x)+phase.y*58.);
    vec3 raindrop=mix(vec3(.43,.61,.85),vec3(1.,.52,.71),phase.y);
    float temp=mix(.204+.231*phase.x,.043,flight);
    vec3 catchLight=scatter(p,s);
    tone=(raindrop*temp+catchLight*.887)*dim;
    vec3 fleck=mix(vec3(.54,.79,1.),vec3(1.,.53,.21),step(.43,phase.z));
    tone=mix(tone,(fleck+catchLight*.31)*dim*(.54+glow*.36)*1.66,dust);
    vec3 motion=mat3(viewMatrix)*vec3(1.55,10.13,-rush*.71);
    vec2 dir=normalize(motion.xy+q.xy*motion.z/max(.28,-q.z));
    float width=mix(.00471+.00067*d,.022+.049*phase.x,dust);
    float len=mix(.069+drift*.114,.022+.049*phase.x,dust);
    q.xy+=v.x*width*vec2(dir.y,-dir.x)+v.y*len*dir;
    gl_Position=projectionMatrix*q;
  }
`
const rainFragment=`
  varying vec2 v;
  varying vec3 tone;
  varying float dust;
  void main(){
    float mask=(1.-abs(v.x))*(1.-abs(v.y));
    float orb=1.-smoothstep(.02,.331,length(v))+.25*(1.-smoothstep(.08,1.,length(v)));
    gl_FragColor=vec4(tone*mix(mask,orb,dust),1.);
  }
`
const steamVertex=`
  attribute vec4 phase;
  uniform vec4 progress;
  uniform vec2 districts;
  varying vec2 v;
  varying vec3 tint;
  varying float angle;
  void main(){
    float t=progress.x;
    float s=progress.y;
    float age=fract(phase.x+t*(.365+phase.y*.07));
    float drift=phase.w;
    float groupID=floor(phase.z*9.);
    float side=mod(groupID,2.)*2.-1.;
    float z=mod(groupID*12.+s,108.)-96.;
    float district=mod(s-z+districts.x,${lapLength}.);
    float market=step(z,s)*step(districts.y,district)*(1.-step(districts.y+${zoneLength}.,district));
    float window=smoothstep(.0,.21,age)*(1.-smoothstep(.28,.964,age));
    vec3 p=vec3(side*(5.52+1.389*market)+age*(drift-.5)*2.,
      .03+age*(1.74-.628*market)+1.33*market,z+phase.w*1.02);
    p.x+=.288*sin(phase.x*31.+t*.69);
    float d=length(p-cameraPosition);
    vec4 q=viewMatrix*vec4(p,1.);
    float size=(.351+age*1.117)*(1.-market*.49);
    q.xy+=position.xy*size;
    tint=mix(vec3(.053,.064,.102),vec3(.195,.121,.089),market)*window;
    tint*=smoothstep(2.,6.,d)*(1.-smoothstep(16.,47.,d));
    angle=phase.x*39.+t*.39;
    v=position.xy;
    gl_Position=projectionMatrix*q;
  }
`
const steamFragment=`
  varying vec2 v;
  varying vec3 tint;
  varying float angle;
  void main(){
    float wind=sin(angle+v.x*5.)+cos(angle*.53+v.y*7.);
    vec2 p=v+vec2(wind*.088);
    float plume=pow(max(0.,1.-length(p)),1.71);
    gl_FragColor=vec4(tint*plume,1.);
  }
`

export class Weather {
  private progress=new T.Vector4()
  private districts=new T.Vector2()
  private rush={value:0}
  private rain=quad(2390,1568)
  private steam=quad(96,540)
  private mist=quad(18,63)
  private curtain=quad(112,134)
  private glass=new T.Scene()
  private frame=new T.Vector4()
  private still=matchMedia('(prefers-reduced-motion:reduce)')
  constructor(scene:T.Scene,lamps:T.Vector4[]){
    const uniforms={progress:{value:this.progress},districts:{value:this.districts},rush:this.rush,lamps:{value:lamps},frame:{value:this.frame}}
    const draw=(geo:T.InstancedBufferGeometry,vertexShader:string,fragmentShader:string,layer=scene)=>{
      const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,
        blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
      const m=mesh(layer,geo,mat)
      m.layers.set(1)
      m.frustumCulled=false
      return m
    }
    draw(this.rain,rainVertex,rainFragment)
    draw(this.steam,steamVertex,steamFragment)
    const fog=draw(this.mist,beamVertex,beamFragment)
    fog.material.side=T.DoubleSide
    fog.material.forceSinglePass=true
    const near=draw(this.curtain,curtainVertex,curtainFragment,this.glass)
    near.material.depthTest=false
  }
  // Behind the lens pass a thin drop would inherit the background's depth
  // of field. Expose this single batch on the finished image instead.
  expose(gl:T.WebGLRenderer,camera:T.Camera){
    if(!this.curtain.instanceCount)return
    const clear=gl.autoClear
    gl.autoClear=false
    gl.render(this.glass,camera)
    gl.autoClear=clear
  }
  update(g:Run,quality:number,studio:boolean,preview:boolean){
    // Keep the 52 m rain, 108 m vents and 120 m spotlight cycles in step.
    this.progress.set(g.clock,g.distance<lapLength?g.distance:lapLength+(g.distance-lapLength)%140400,g.y,g.flightMix)
    this.districts.set(g.route.circuit.coastOffset,g.route.circuit.marketAt)
    this.rush.value=g.playing?g.speed:0
    const active=span(3,14,this.rush.value)
    this.frame.set(g.x,g.lean,active,preview?.41:1.-active*.39)
    this.curtain.instanceCount=studio||this.still.matches?0:quality?112:67
    this.mist.instanceCount=g.y>7?0:18
    this.rain.instanceCount=quality?2390:1080
    this.steam.instanceCount=g.y<6?(quality?96:51):0
  }
}
