import * as T from 'three'
import {TAU,clamp,mix,span} from '../math'
import {wingPhase,type Run} from '../run'
import type {Rush} from './ride'
import {mesh} from './model'

// A knot remembers a point in the street, not the frame of the rider.
// Re-sample by distance travelled, so 30 Hz and 120 Hz draw the same arc.
export class Wake {
  readonly path:T.Vector3[]
  active=false
  constructor(private n:number){
    this.path=Array.from({length:n+1},()=>new T.Vector3())
  }
  feed(x:number,y:number,z:number,step:number,length:number){
    const {path,n}=this
    if(!this.active){
      for(const p of path)p.set(x,y,z)
      this.active=true
    }
    const advance=Math.min(n,step/length*n)
    for(let j=n;j>0;j--){
      const p=path[j],at=j-advance
      if(at<=0){
        const f=j/advance,q=path[0]
        p.set(mix(x,q.x,f),mix(y,q.y,f),mix(z,q.z+step,f))
      }else{
        const low=Math.floor(at)
        p.lerpVectors(path[low],path[Math.min(n,low+1)],at-low)
        p.z+=step
      }
    }
    path[0].set(x,y,z)
  }
}

const steps=35,capacity=72
// Pin a centre column so a single triangle cannot shear the bright core
// into a zigzag when an ascending wing is almost parallel to the lens.
const bands=[-1,-.237,0,.237,1]
const streamVS=`
  attribute vec3 along;
  varying vec2 st;
  uniform vec4 drive;
  void main(){
    st=uv;
    vec4 p=viewMatrix*vec4(position,1.);
    vec3 t=mat3(viewMatrix)*along;
    vec2 d=normalize(t.xy-(p.xy/min(-.01,p.z))*t.z+vec2(.00001,.0));
    float spread=(.063+.239*smoothstep(0.,.273,uv.y))*(1.-.49*uv.y);
    spread*=mix(.976,1.327,drive.z)*(1.+.57*drive.y);
    p.xy+=uv.x*spread*vec2(-d.y,d.x);
    gl_Position=projectionMatrix*p;
  }
`
const streamFS=`
  varying vec2 st;
  uniform vec4 drive;
  void main(){
    float u=st.y,air=drive.z;
    float travel=16.4*u-13.472*drive.x;
    float beat=sin(travel)*.61+.39*sin(2.79*travel);
    float spread=.053+.045*u;
    float x=st.x+.149*u*sin(u*18.-drive.x*6.5);
    float core=1.-smoothstep(.01,spread+.134*(1.-air)*(1.-u),abs(x));
    float veil=exp2(-6.1*x*x);
    float fold=x-(.33+.21*sin(9.17*u-drive.x*4.7))*sin(travel*.5);
    float filament=1.-smoothstep(.002,.052+.02*beat,abs(fold));
    float flicker=1.+.133*beat;
    vec3 inlet=mix(vec3(1.,.517,.083),vec3(.196,1.,.651),air);
    vec3 tail=mix(vec3(.108,.993,.582),vec3(.262,.479,1.),air);
    vec3 silk=mix(inlet,tail,smoothstep(.0,.52,u));
    vec3 glow=.474*veil*silk+filament*silk*.742;
    glow+=core*mix(vec3(1.,.937,.801),silk,.53)*1.914;
    float fade=pow(max(.0,1.-u),1.26);
    gl_FragColor=vec4(glow,drive.w*flicker*fade*(1.15-.293*air));
  }
`
const pearlVS=`
  attribute vec4 origin,finish;
  varying vec2 point;
  varying vec3 state;
  void main(){
    point=position.xy;
    state=finish.xyz;
    float a=finish.w;
    vec4 p=viewMatrix*vec4(origin.xyz,1.);
    p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*point*origin.w;
    gl_Position=projectionMatrix*p;
  }
`
const pearlFS=`
  varying vec2 point;
  varying vec3 state;
  uniform vec4 drive;
  void main(){
    vec2 q=abs(point);
    float r=dot(q,q);
    float rays=pow(max(0.,1.-q.x-q.y-8.81*q.x*q.y),2.24);
    float gem=1.-smoothstep(.017,.135,r);
    float shape=mix(gem,5.17*rays,state.z);
    float haze=exp2(-5.64*r);
    vec3 warm=mix(vec3(1.,.47,.094),vec3(.216,1.,.676),state.y);
    vec3 cool=mix(vec3(.81,.422,1.),vec3(.079,.908,1.),state.y);
    vec3 hue=mix(warm,cool,drive.z);
    gl_FragColor=vec4(hue*.39*haze+shape*(hue+vec3(1.48)),state.x);
  }
`

// A break in the pair of lacquer rings passes under each engine. The
// resting pool of light becomes the pressure wave on launch or landing.
const poolFS=`
  varying vec2 st;
  uniform vec4 drive;
  uniform vec3 pulse;
  void main(){
    float r=length(st),a=atan(st.y,st.x);
    float arc=.5+.5*cos(2.*a+3.*drive.x);
    float antialias=max(fwidth(r),.002);
    float crest=1.-smoothstep(0.,.009+antialias,abs(r-.84));
    float wake=1.-smoothstep(0.,.002+antialias,abs(r-.896));
    float shine=pow(arc,7.)+.115;
    float light=crest*shine+wake*(1.-arc)*.448;
    vec3 jade=mix(vec3(.098,.717,.466),vec3(.084,.548,.943),drive.z);
    vec3 gold=mix(vec3(1.,.509,.113),vec3(.323,1.,.858),drive.z);
    vec3 rim=mix(gold,jade,arc);
    float bounce=1.-smoothstep(.024,.89,r);
    float trail=exp2(-11.*r*r);
    vec3 ring=rim*(light*pulse.y+.093*bounce*pulse.x)+gold*trail*pulse.z;
    gl_FragColor=vec4(ring,1.);
  }
`
type Source='jade'|'wing'
const moving=(n:number,d:number)=>new T.BufferAttribute(new Float32Array(n*d),d).setUsage(T.DynamicDrawUsage)
const glowing={
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  side:T.DoubleSide,forceSinglePass:true,toneMapped:false
}
export class Slipstream {
  private paths=[new Wake(steps),new Wake(steps)]
  private history=Array.from({length:steps+1},()=>new T.Vector3())
  private motion=new T.Vector3()
  private previous?:Source
  private ribbons:T.Mesh
  private particles:T.Mesh
  private pool:T.Mesh
  private drive=new T.Vector4()
  private pulse=new T.Vector3()
  private position=moving(2*bands.length*(steps+1),3)
  private tangent=moving(2*bands.length*(steps+1),3)
  private points=new T.InstancedBufferGeometry()
  private origin=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  private finish=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  private n=0
  private contact=0
  private age=0
  constructor(scene:T.Scene){
    const uniforms={drive:{value:this.drive},pulse:{value:this.pulse}}
    const path=new T.BufferGeometry()
    const indices:number[]=[],st:number[]=[]
    for(let side=0;side<2;side++){
      for(let i=0;i<=steps;i++){
        const a=st.length/2,u=i/steps
        for(const x of bands)st.push(x,u)
        if(i<steps)for(let j=0;j<bands.length-1;j++){
          const b=a+j,c=b+bands.length
          indices.push(b,b+1,c,b+1,c+1,c)
        }
      }
    }
    path.setIndex(indices)
    path.setAttribute('position',this.position)
    path.setAttribute('along',this.tangent)
    path.setAttribute('uv',new T.Float32BufferAttribute(st,2))
    this.ribbons=mesh(scene,path,new T.ShaderMaterial({...glowing,uniforms,vertexShader:streamVS,fragmentShader:streamFS}))
    const p=this.points
    p.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
    p.setIndex([0,1,2,2,1,3])
    p.setAttribute('origin',this.origin.setUsage(T.DynamicDrawUsage))
    p.setAttribute('finish',this.finish.setUsage(T.DynamicDrawUsage))
    p.instanceCount=0
    this.particles=mesh(scene,p,new T.ShaderMaterial({...glowing,uniforms,vertexShader:pearlVS,fragmentShader:pearlFS}))
    this.pool=mesh(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      ...glowing,uniforms,fragmentShader:poolFS,
      vertexShader:`varying vec2 st;void main(){
        st=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`
    }))
    this.pool.rotation.x=-Math.PI/2
    for(const o of [this.particles,this.ribbons,this.pool]){
      o.visible=false
      o.frustumCulled=false
      o.layers.set(1)
      o.renderOrder=12
    }
  }
  private speck(x:number,y:number,z:number,scale:number,opacity:number,cool:number,star:number,angle=0){
    this.origin.setXYZW(this.n,x,y,z,scale)
    this.finish.setXYZW(this.n++,opacity,cool,star,angle)
  }
  private write(i:number,port:T.Vector3,dt:number,speed:number,beat:number){
    const wake=this.paths[i],sign=i?1:-1
    const {x:t,y:thrust,z:air,w:energy}=this.drive
    // Wing tips are looking forward once we fly; their left is screen right.
    const side=air?-sign:sign,range=air?4.73:3.18+thrust*.45
    wake.feed(port.x,port.y,port.z,dt*Math.max(speed,12.22),range)
    const points=this.history
    for(let j=0;j<=steps;j++){
      const u=j/steps,p=points[j].copy(wake.path[j])
      const wave=Math.sin(14.3*u-9.9*t+i*2.91)
      if(air){
        p.x+=side*u*(.391+.266*beat+.159*wave)
        p.y=port.y+clamp((p.y-port.y)*.69,-u*1.54,u*1.54)+.24*u*wave
      }else{
        // Never let a ribbon slice through the street on an oblique landing.
        const open=1-Math.exp(-u*4.11)
        p.x+=side*(.348+.231*thrust+.168*wave)*open
        p.y=Math.max(.042,p.y+open*(.24+.188*Math.cos(9.4*t-10.*u+i)))
      }
    }
    for(let j=0;j<=steps;j++){
      const index=(i*(steps+1)+j)*bands.length,p=points[j]
      const d=this.motion.subVectors(points[Math.min(j+1,steps)],points[Math.max(j-1,0)])
      for(let q=index;q<index+bands.length;q++){
        this.position.setXYZ(q,p.x,p.y,p.z)
        this.tangent.setXYZ(q,d.x,d.y,d.z)
      }
    }
    // The particles travel down the recorded arc, peeling away toward
    // the city. The wing's downbeat releases a little constellation.
    const power=air?.548+.344*beat:1
    this.speck(port.x,port.y,port.z,air?.165:.173,power*(air?Math.max(.314,energy):energy),air,1,.39*Math.sin(t*7.4))
    for(let k=0;k<31;k++){
      const angle=2.39996*k+i*3.71
      const seed=(k*.7194+i*.147)%1
      const u=(t*(2.66+.811*seed)+k*.38891+i*.471)%1
      const a=u*steps,j=Math.floor(a)
      const p=this.motion.lerpVectors(points[j],points[j+1],a-j)
      const drift=(.16+.55*seed)*u
      const star=k%6===2
      const radius=star?.105+.083*seed:.025+.032*seed
      const alpha=energy*power*span(0,.106,u)*span(1,.529,u)*(.49+.511*seed)
      this.speck(p.x+drift*Math.sin(angle),p.y+drift*(Math.cos(angle)+.329),p.z,radius,alpha,seed,star?1:0,angle+u)
    }
  }
  private exhibit(t:number,tips:T.Vector3[],air:boolean,trial:boolean){
    if(air||trial)for(const p of tips){
      this.speck(p.x,p.y,p.z,.11,.287+.186*Math.cos(4.86*t),air?1:0,1,t*.76)
    }
    for(let i=0;i<19;i++){
      const seen=(i*.4331+t*.414)%1
      const a=i*2.4+t*(.834+(i%5)*.115)
      const r=(air?1.552:trial?.879:1.16)*(.783+.309*((.717*i)%1))
      const x=r*Math.cos(a),z=r*Math.sin(a)
      const star=i%4===1
      const y=(trial?.078:.663)+seen*(air?1.432:1.005)+.149*Math.cos(a*2.14)
      const shine=span(0,.4,seen)*span(1,.57,seen)
      this.speck(x,y,z,star?.066:.031,shine*(z>0?.631:.886),i%2,star?1:0,-.24+t*.4)
    }
  }
  update(g:Run,dt:number,rush:Rush,tips:T.Vector3[],source?:Source,show=false,trial=false){
    const air=source==='wing',enabled=!!source
    this.ribbons.visible=enabled&&!show
    this.particles.visible=enabled
    this.pool.visible=enabled&&(!air||show)
    if(!enabled||show||source!==this.previous){
      this.previous=show?undefined:source
      this.paths[0].active=this.paths[1].active=false
      this.age=0
      this.contact=0
    }
    if(!enabled)return
    this.n=0
    const t=g.clock,beat=.5-.5*Math.sin(wingPhase(t))
    const age=this.age+=dt
    const fade=air?span(.01,.24,age)*span(.204,.693,g.power.jet)*(1-.989*rush.crest):span(.0,.111,age)
    this.drive.set(t,rush.surge,air?1:0,fade)
    if(show)this.exhibit(t,tips,air,trial)
    else{
      for(let i=0;i<2;i++)this.write(i,tips[i],dt,g.speed,beat)
      this.position.needsUpdate=this.tangent.needsUpdate=true
    }
    this.points.instanceCount=this.n
    this.origin.needsUpdate=this.finish.needsUpdate=true
    if(!this.pool.visible)return
    this.contact=Math.max(g.landing,this.contact-2.918*dt)
    const swell=Math.max(1-span(.047,.585,age),this.contact*.687)
    const r=show?(air?1.72:1.37):.734+1.739*(1-swell)
    this.pool.position.set(g.x,g.y+.039,0)
    this.pool.scale.set(r,r*(air?1.43:1.061),1)
    if(show)this.pulse.set(.84,.734,.264)
    else this.pulse.set(swell*.294,swell*1.114,.084+.36*rush.surge)
  }
}
