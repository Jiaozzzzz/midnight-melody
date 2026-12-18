import * as T from 'three'
import fishImage from '../assets/betta.webp'
import {damp,mix,TAU} from '../math'
import {group,mesh,patch} from './model'

// The fish is a moving gilded print. Pin the head to the current,
// stream the body behind it, then add a finer wave to the free fin edges.
function betta(root:T.Group){
  const silk=new T.TextureLoader().load(fishImage)
  silk.colorSpace=T.SRGBColorSpace
  silk.anisotropy=4
  const params={paper:{value:silk},phase:{value:0},tangent:{value:new T.Vector3(1,0,0)}}
  const mat=new T.ShaderMaterial({
    // Write depth for opaque fin pixels so portrait bokeh treats them
    // as part of Melody's pose instead of blurring the street through them.
    transparent:true,depthWrite:true,uniforms:params,
    vertexShader:`
      uniform float phase;
      uniform vec3 tangent;
      varying vec2 st;
      void main(){
        st=uv;
        vec4 origin=modelViewMatrix[3];
        vec2 dir=normalize((viewMatrix*vec4(tangent,0.)).xy);
        vec2 up=vec2(-dir.y,dir.x);
        float tail=1.-smoothstep(.0,.933,uv.x);
        float edge=abs(2.*uv.y-1.);
        float a=phase*5.63-7.7*tail;
        vec2 p=position.xy;
        p.y+=tail*(.119*sin(a)+.033*edge*sin(1.78*a+8.*st.y));
        p.x+=tail*(.043*cos(a)+.046*edge*sin(a*.83+1.4));
        float lengthScale=length(modelViewMatrix[0].xyz);
        origin.xy+=lengthScale*(p.x*dir+p.y*up);
        origin.z+=lengthScale*tail*.123*cos(a);
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader:`
      uniform sampler2D paper;
      uniform float phase;
      varying vec2 st;
      void main(){
        vec4 texel=texture2D(paper,st);
        if(texel.a<.08)discard;
        float shift=sin(11.*st.x+st.y*2.7-phase*4.31);
        vec3 c=texel.rgb*(1.083+.306*shift);
        c+=vec3(.03,.38,.29)*(1.-smoothstep(.037,.8,st.x))*(.67+.31*shift);
        gl_FragColor=vec4(c,texel.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const fish=mesh(root,new T.PlaneGeometry(1,.5,38,12),mat)
  fish.frustumCulled=false
  fish.renderOrder=3
  return {fish,params}
}

const blossoms=16
function petalFan(root:T.Group){
  const petal=patch(20,17,(u,v)=>{
    const x=u*2-1,lobe=Math.sin(Math.PI*(.003+v*.994))
    const w=Math.pow(lobe,.63)*(.249+.211*v)
    const y=v-.5-.094*x*x*v+.029*Math.sin(2.37*x)-.067*Math.exp(-21*x*x)*v**6
    const z=x*x*.103+.072*Math.cos(4.31*v)+.123*x*v
    const seam=Math.pow(Math.cos(14.53*x+v*4.5*x),6)*(.049+.146*(1-v))
    const core=Math.min(1,v*1.668)
    const rim=Math.pow(Math.abs(x),8)
    return [w*x,y,z,u,v,(.381+.781*core)+.743*rim+seam,.008+.273*v*v+.55*rim+seam*.73,.041+.261*v+.018*rim+seam*.318]
  })
  const petals=new T.InstancedMesh(petal,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),blossoms)
  petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
  petals.frustumCulled=false
  root.add(petals)
  return petals
}

function motes(root:T.Group){
  const flecks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color()}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*2.;
        vec4 c=modelViewMatrix*instanceMatrix[3];
        c.xy+=position.xy*length(modelViewMatrix[0].xyz)*instanceMatrix[0].x;
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform vec3 tone;
      void main(){
        float v=dot(p,p);
        float crossRay=exp(-72.*min(p.x*p.x,p.y*p.y));
        float alpha=(.57*crossRay+exp(-9.*v)+.131*exp(-3.*v))*(1.-smoothstep(.26,1.,v));
        gl_FragColor=vec4(mix(tone,vec3(1.),.46*exp(-17.*v))*2.,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }),32)
  flecks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flecks.frustumCulled=false
  root.add(flecks)
  return flecks
}

// Two fine lines of reflected light travel around a looping path, then
// stretch out behind the motors once the board is actually ridden.
function silkRings(root:T.Group) {
  const params={tone:{value:new T.Color()},clock:{value:0},showcase:{value:1}}
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
    forceSinglePass:true,uniforms:params,
    vertexShader:`
      uniform float clock,showcase;
      varying float shine,across;
      void main(){
        float u=uv.x;
        float s=position.z;
        across=uv.y*2.-1.;
        vec3 p;
        float a=u*6.2831853;
        if(showcase>.5){
          float d=a-clock*1.54+s*2.617;
          float trial=step(1.5,showcase);
          float radius=.5+.177*trial+.042*s+.018*cos(d)+across*.008;
          float height=mix(-.728,.053,trial)+.066*s+.096*cos(a+.27*s)+.021*sin(d);
          p=vec3(cos(a)*radius,height,(.794+.37*trial)*sin(a)*radius);
          shine=pow(.5+.5*cos(d),3.)+.19;
        }else{
          float d=10.*u-9.*clock;
          float x=.179+u*(.41+.138*cos(d*.51));
          p=vec3(s*x+across*.023,.024+.085*sin(d)*u+.211*u*u,.6+u*2.537);
          shine=(1.-u)*(.65+.32*sin(d));
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 tone;
      varying float shine,across;
      void main(){
        gl_FragColor=vec4(tone*1.34,shine*(1.-smoothstep(.03,1.,abs(across))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  for(const s of [-1,1]){
    mesh(root,patch(72,1,(u,v)=>[u,v,s]),mat).frustumCulled=false
  }
  return params
}

export class DeckAura {
  private root:T.Group
  private petals:ReturnType<typeof petalFan>
  private spirit:ReturnType<typeof betta>
  private flecks:ReturnType<typeof motes>
  private streams:ReturnType<typeof silkRings>
  private dummy=new T.Object3D()
  private follow=0
  private hand=new T.Vector3()
  private target=new T.Vector3()
  private offering=0
  private orbit=0
  private petalAngle=new T.Quaternion()
  private petalTilt=new T.Euler()
  constructor(scene:T.Scene){
    const g=this.root=group(scene)
    // Render the brocade once in the tiny boot pass. From the first
    // displayed frame on, set() follows the equipped deck's visibility.
    g.name='流金花雨 · 月下游鱗'
    this.petals=petalFan(g)
    this.spirit=betta(g)
    this.flecks=motes(g)
    this.streams=silkRings(g)
    g.traverse(o=>o.layers.set(1))
  }
  // Read the posed fingertip, including a user's manual orbit. The
  // illusion still lines up when the model is viewed from the side.
  catch(fingers:T.Object3D,amount:number,orbit:number){
    this.orbit=orbit
    this.offering=amount
    if(amount>0)fingers.localToWorld(this.hand.set(-.008,0,.01))
  }
  set(b:T.Object3D,id:number,t:number,stage:'gallery'|'trial'|'race',lean=0,dt=0){
    const showcase=stage==='gallery',trial=stage==='trial'
    const g=this.root
    g.visible=b.visible&&(id===1||id===2)
    if(!g.visible)return
    this.follow=stage!=='race'?0:damp(this.follow,lean,8.51,dt)
    g.position.copy(b.position)
    g.scale.copy(b.scale)
    const {fish,params}=this.spirit
    const stars=this.flecks
    const red=id===1
    fish.visible=!red
    this.petals.visible=red
    const show=trial?this.offering:0
    const here=this.hand
    if(show>0){
      here.sub(b.position)
      here.y+=.216+.017*Math.sin(t*5.4)
      here.x+=.077
      here.z-=.102
    }
    const tint=red?0xffb55e:0x60ffdf
    this.streams.tone.value.set(tint)
    this.streams.clock.value=t
    this.streams.showcase.value=showcase?1:trial?2:0
    stars.material.uniforms.tone.value.set(red?0xffbd59:0xffef93)
    if(!red){
      params.phase.value=t
      if(showcase){
        const a=t*1.321,c=Math.cos(a),s=Math.sin(a)
        fish.position.set(.591*c-.296*s,.788*s+.166*c,-.237*c-.155*s-.048)
        params.tangent.value.set(-.591*s-.296*c,.788*c-.166*s,.237*s-.155*c)
        fish.scale.setScalar(.462+.033*c)
      }else if(trial){
        const a=this.orbit*TAU+.07,c=Math.cos(a),s=Math.sin(a)
        fish.position.set(.835*c,.603+.247*Math.sin(2*a)+.091*s,-.757*s)
        params.tangent.value.set(-.835*s,.494*Math.cos(2*a)+.091*c,-.757*c)
        fish.scale.setScalar(.571+.042*s)
        if(show>0){
          fish.position.lerp(here,show)
          fish.position.y+=show*(1-show)*.429
          const dir=params.tangent.value
          const angle=Math.atan2(dir.y,-dir.x)
          const toward=mix(angle,.139+.076*Math.cos(t*4.),show)
          dir.set(-Math.cos(toward),Math.sin(toward),0)
          fish.scale.multiplyScalar(1-.152*show)
        }
      }else{
        const a=t*3.14
        fish.position.set(.799+.128*Math.cos(a)-.203*this.follow,.547+.166*Math.sin(a),.318+.215*Math.cos(a*.664))
        params.tangent.value.set(-.336-.174*Math.sin(a),.251+.134*Math.cos(a),-1.27)
        fish.scale.setScalar(.719)
      }
    }
    const q=this.dummy
    for(let j=0;j<stars.count;j++){
      const seed=(j*.6180339)%1,side=j%2?1:-1
      const f=(t*(showcase?.342:trial?.42:.971)+seed)%1
      const phase=f*TAU+seed*32.17
      const curve=Math.sin(f*Math.PI),sway=Math.cos(phase)
      if(showcase){
        const y=.841-1.691*f
        q.position.set(side*(.393+.102*sway)-.326*y,y,.22*Math.sin(phase*.91)-.062)
      }else if(trial){
        const arc=f*4.027+19*seed
        const radius=.594+.26*f+.109*sway
        q.position.set(radius*Math.cos(arc),.063+1.261*f,.874*radius*Math.sin(arc))
      }else{
        q.position.set(side*(.219+f*(.634+.271*sway))-.51*f*this.follow,
          .126+curve*(.14+.145*Math.sin(phase*1.7)),.368+2.612*f)
      }
      const twinkle=.5+.5*Math.sin(t*4.33+32*j)
      const r=(showcase?.072:trial?.101:.133)*curve*(.214+.831*twinkle*twinkle)
      q.rotation.set(0,0,0)
      q.scale.setScalar(r)
      if(red&&show>0&&j<7){
        const a=j*TAU/7+2.03*t
        const radius=j===0?0:.045
        const target=this.target.set(radius*Math.cos(a),radius*Math.sin(a),-.054).add(here)
        q.position.lerp(target,show)
        q.scale.setScalar(mix(r,j===0?.14:.066,show))
      }
      q.updateMatrix()
      stars.setMatrixAt(j,q.matrix)
      if(red&&j<blossoms){
        q.position.x+=sway*.081
        q.position.z-=.083
        q.rotation.set(Math.sin(phase*1.64)*1.19,t*2.55+j*2.1,phase+t*.82)
        q.scale.setScalar((showcase?.115:trial?.15:.185)*curve*(.59+.371*seed))
        if(j<5&&show>0){
          // The first five pieces drift into a flower, stay on her hand
          // for a beat, then rejoin the same falling-petal stream.
          const a=j*TAU/5+.38*Math.sin(2.532*t)
          const offset=this.target.set(.112*Math.sin(a),.112*Math.cos(a),.011).add(here)
          q.position.lerp(offset,show)
          q.position.y+=show*(1-show)*.274
          this.petalTilt.set(.216*Math.cos(a),.231*Math.sin(a),-a)
          this.petalAngle.setFromEuler(this.petalTilt)
          q.quaternion.slerp(this.petalAngle,show)
          q.scale.setScalar(mix(q.scale.x,.172,show))
        }
        q.updateMatrix()
        this.petals.setMatrixAt(j,q.matrix)
      }
    }
    stars.instanceMatrix.needsUpdate=true
    if(red)this.petals.instanceMatrix.needsUpdate=true
  }
}
