import * as T from 'three'
import {sculpture} from './sculpture'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import gecko from '../assets/moonwing.glb?url'
import dumpling from '../assets/jade-dumpling.glb?url'
import {span} from '../math'
import {wingPhase} from '../run'
import {proofInk} from './print'

// Both UV sets were unwrapped on the original sculptures. The three surface
// boundaries (eyes / wings, porcelain / jets) survive the colour map's mips.
const moon=sculpture(gecko)
const jade=sculpture(dumpling)

const finish=`
vec3 silk=diffuseColor.rgb;
vec3 face=normalize(vViewPosition);
float edge=pow(1.-clamp(dot(face,normal),0.,1.),3.);
float key=dot(normal,normalize(vec3(-.49,.74,.63)));
float fill=max(0.,dot(normal,normalize(vec3(.72,.37,.19))));
float value=dot(silk,printY);
float street=clamp(dot(outgoingLight,printY)/max(.021,value),.24,1.55);
float tone=.789+.176*key+.094*fill+.035*edge+.039*(street-.82);
vec3 pigment=silk*pow(max(.19,tone),2.18);
float glint=pow(max(0.,dot(normal,normalize(vec3(-.25,.394,.909)))),55.);
glint+=.61*pow(max(0.,dot(normal,normalize(vec3(.523,.242,.812)))),106.);
vec3 shine=clamp(reflectedLight.directSpecular,vec3(.0),vec3(.39));
vec3 extra=vec3(.0);
float seat=ride.w;
#ifdef MOONWING
  if(clay.w>3.5){
    pigment=.85*silk;
  }else if(clay.w>2.5){
    // Velvety black membranes pick up a very narrow line of sky light.
    float tip=smoothstep(.136,.32,abs(clay.x+.012));
    float nap=pow(max(0.,1.-abs(normal.y-.36-.11*normal.x)),7.);
    pigment*=vec3(.95,.964,1.027)*(.88+.127*key+.113*fill+.188*nap);
    pigment+=.006*glint+shine*.043+vec3(.027,.031,.052)*edge;
    extra+=ride.y*tip*vec3(.082,.224,.235)*(.028+edge*.84);
  }else if(clay.w>.5){
    // Close the lids over the painted iris in rest space. One catchlight
    // per eye, even under the street's multiple moving lights.
    vec2 p=vec2((clay.x-(clay.w<1.5?-.101:.119))/.049,(clay.y-.34)/.048);
    float line=p.y-.081+.32*p.x*p.x;
    float blink=ride.z;
    float slit=1.8*(1.-blink);
    float shade=1.-smoothstep(slit-.053,slit+.053,abs(line));
    float eyelid=smoothstep(.0,.24,blink)*(1.-shade*(1.-smoothstep(.92,1.,blink)));
    vec3 lid=vec3(.91,.816,.759)*(.657+.349*max(.0,key));
    float stroke=1.-smoothstep(.0,.048+fwidth(line),abs(line));
    lid=mix(lid,vec3(.177,.098,.069),stroke*smoothstep(.26,.78,blink));
    float lens=pow(max(0.,dot(normal,normalize(vec3(.29,.5,.816)))),11.);
    vec3 clear=silk*(.938+.073*normal.y)+glint*.039+edge*.014;
    clear+=vec3(.049,.054,.063)*lens*smoothstep(.11,.31,p.y);
    pigment=mix(clear,lid,eyelid);
  }else{
    vec2 q=(clay.xz+vec2(.012,.118))/vec2(.098,.156);
    float contact=exp(-1.04*dot(q,q))*smoothstep(.12,.229,clay.y);
    // The high-frequency nap is baked in the tangent frame. A wide
    // grazing sheen lets warm milk-white fleece read against dark shopfronts.
    float facing=clamp(dot(normal,face),0.,1.);
    float velvet=pow(max(0.,1.-facing),1.84);
    float bounce=(1.-smoothstep(-.72,.23,normal.y));
    float fine=roughnessFactor-.754;
    float curve=clamp(.5+.5*dot(normal,normalize(vec3(.38,.81,.372))),0.,1.);
    pigment*=vec3(1.024,1.006,.987)*(.813+.099*key+.029*fill+.16*fine+.158*curve);
    pigment*=1.-.391*seat*contact;
    pigment+=vec3(.047,.044,.048)*bounce+vec3(.121,.136,.148)*velvet;
    pigment+=vec3(.033,.018,.008)*max(.0,1.-.61*street)*smoothstep(.118,.348,clay.y);
  }
#else
  float wave=sin(ride.x*6.8+clay.x*11.-clay.z*5.);
  float dock=clay.w<.5?1.:0.;
  float brass=step(1.5,clay.w);
  // Wide softboxes on the glaze. Keep the food matte enough to read
  // as dough; the ports alone have a bright, polished metal core.
  float fold=smoothstep(.078,.151,clay.z)+smoothstep(.377,.51,abs(clay.x-.041));
  float bevel=pow(max(0.,dot(normal,normalize(vec3(.097,.672,.724)))),50.);
  float highlight=glint*mix(.249,.176,dock)+.36*brass*glint+.16*fold*bevel;
  pigment+=vec3(.035,.027,.013)*dock*smoothstep(.04,.93,normal.y);
  pigment+=highlight*vec3(1.,.947,.876)+shine*mix(.57,.197,dock);
  pigment+=vec3(.069,.052,.033)*edge;
  if(dock>.5){
    float foldLight=smoothstep(.037,.18,clay.z)*smoothstep(.03,.27,clay.y);
    float soft=pow(max(0.,dot(normal,normalize(vec3(-.521,.581,.72)))),21.);
    pigment*=mix(vec3(.984,.965,.937),vec3(1.024,1.013,1.),.5+.5*key);
    pigment+=.162*soft*vec3(1.,.937,.864)*foldLight;
  }
  if(brass>.5){
    vec2 jet=clay.w<2.5?vec2(.186,.0057):vec2(.200,-.081);
    float radius=length(clay.yz-jet);
    float throat=(1.-smoothstep(.020,.031,radius))*smoothstep(.001,.016,clay.x+.516);
    // Do not let an environment glint fill the recessed pair of engines.
    pigment=mix(pigment,silk*vec3(.76,.63,.51),throat);
    float fire=1.-smoothstep(.015,.029,radius);
    extra+=ride.y*fire*vec3(4.1,1.97,.48);
  }else if(dock<.5){
    float sweep=pow(max(0.,wave),7.);
    extra+=ride.y*vec3(.23,.79,.58)*(.20*edge+.125+.28*sweep);
  }else{
    vec2 q=(clay.xz-vec2(.054,-.036))/vec2(.199,.114);
    float contact=exp(-dot(q-vec2(.59,.29),q-vec2(.59,.29)))+
      exp(-dot(q+vec2(.59,.29),q+vec2(.59,.29)));
    pigment*=1.-.19*seat*smoothstep(.242,.312,clay.y)*contact;
  }
#endif
outgoingLight=plateToScene(pigment)+extra;
#include <opaque_fragment>
`

function paint(model:T.Group,live:boolean,ride:T.Vector4){
  const exposure={value:.93}
  model.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.MeshStandardMaterial
    m.map!.anisotropy=8
    m.roughnessMap!.anisotropy=4
    if(m.normalMap)m.normalMap.anisotropy=4
    o.frustumCulled=false
    m.onBeforeRender=renderer=>{exposure.value=renderer.toneMappingExposure}
    m.customProgramCacheKey=()=>live?'milk-velvet':'jade-glaze'
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{portraitExposure:exposure,ride:{value:ride}})
      s.vertexShader='attribute float _finish; varying vec4 clay; varying vec3 clipPosition;\n'+s.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\nclay=vec4(position,_finish); clipPosition=gl_Position.xyw;')
      s.fragmentShader=(live?'#define MOONWING\n':'')+proofInk+
        'uniform vec4 ride; varying vec4 clay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',finish)
    }
  })
}

// The sockets are measured on the two FBX cylinders, not on the old boards.
// +X points towards the nose; the shared skate frame travels towards -Z.
const ports=[new T.Vector3(-.516,.200,-.081),new T.Vector3(-.512,.186,.0057)]
export class Jade {
  readonly root=new T.Group()
  private light=new T.Vector4()
  constructor(readonly hull:T.Group){
    this.root.name='玉露飛餃'
    paint(hull,false,this.light)
    this.root.add(hull)
    hull.scale.set(1.376,1.055,1.704)
    hull.rotation.y=Math.PI/2
    hull.position.set(.038*1.704,.089-.316*1.055,.063*1.376)
  }
  nozzle(i:number,target:T.Vector3){
    return target.copy(ports[i]).applyMatrix4(this.hull.matrixWorld)
  }
  glow(t:number,drive:number,ridden:boolean){this.light.set(t,drive,0,ridden?1:0)}
}

export class Moonwing {
  private bones:Record<string,T.Bone>={}
  private carry!:number[]
  private skin!:T.SkinnedMesh
  private support=new Set<number>()
  private edge=new T.Vector3()
  private light=new T.Vector4()
  constructor(readonly root:T.Group){
    this.root.name='月白小翼'
    root.traverse(o=>{
      if(o instanceof T.Bone)this.bones[o.name]=o
      if(o instanceof T.Mesh){
        o.material=o.material.clone()
        this.skin=o as T.SkinnedMesh
        this.carry=o.morphTargetInfluences!
      }
    })
    paint(root,true,this.light)
  }
  // Sample the rest silhouette once. Reproject only its support points,
  // including the swinging tail, when orbiting the shop on a narrow phone.
  frame(camera:T.PerspectiveCamera){
    const o=this.skin,p=this.edge
    if(!this.support.size){
      const pos=o.geometry.attributes.position
      for(let j=0;j<32;j++){
        const x=Math.sin(j*Math.PI/16),z=Math.cos(j*Math.PI/16)
        let far=-Infinity,index=0
        for(let i=0;i<pos.count;i++){
          const d=x*pos.getX(i)+z*pos.getZ(i)
          if(d>far){far=d;index=i}
        }
        this.support.add(index)
      }
    }
    // SkinnedMesh updates its inverse bind transform in updateMatrixWorld,
    // not in updateWorldMatrix. Synchronise it even on the first preview.
    this.root.updateMatrixWorld(true)
    let left=Infinity,right=-Infinity
    for(const i of this.support){
      o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).project(camera)
      left=Math.min(left,p.x*.5)
      right=Math.max(right,p.x*.5)
    }
    return {left,right}
  }
  tip(i:number,target:T.Vector3){
    return this.bones[i?'TipR':'TipL'].localToWorld(target.set(i?.126:-.126,i?.012:-.003,-.0098))
  }
  pose(t:number,wind:number,steer:number,climb:number,seated:number,portrait=0){
    const b=this.bones
    this.carry[0]=seated
    const flap=wingPhase(t)
    const stroke=Math.sin(flap)+.129*Math.sin(flap*2-.531)
    const drift=Math.sin(t*2.96-.27)
    const blink=(v:number)=>span(0,.097,v)*span(.255,.117,v)
    this.light.set(t,wind,Math.max(blink(t%5.17-2.56),blink(t%14.4-8.29)),seated)
    b.Crown.rotation.set(-.045*drift-.049*wind*stroke+.083*climb,
      .067*Math.sin(t*1.493)-.168*steer,.048*Math.sin(1.734*t-.811)+.08*steer,'YXZ')
    for(let i=0;i<2;i++){
      const s=i?1:-1,side=i?'R':'L'
      // The folded suede fans open on the downbeat. Both tips are real
      // child bones, so their streamers follow the membrane during a bank.
      // Soften the upstroke while facing the viewer. A raised wing
      // should frame both eyes, never cross the rider's expression.
      const lift=(.102+.422*wind+.066*Math.abs(climb))*(1-.509*portrait)
      b['Wing'+side].scale.x=1+(.546-.122*portrait)*wind*seated
      b['Tip'+side].scale.x=1+.129*wind*seated
      b['Wing'+side].rotation.set(.063*wind*stroke,-s*(.071+.122*wind+.06*drift),
        s*(lift*stroke+.033-.085*wind+(.201-.139*portrait)*seated)-.128*steer,'YZX')
      b['Tip'+side].rotation.set(.056*drift,0,s*(.062+.198*wind)*Math.sin(flap-.903))
      const stride=Math.sin(4.853*t+s*1.57)
      b['Fore'+side].rotation.set(wind*(.477+.189*stride-.152*climb),s*.102*wind,s*.232*wind)
      b['ForeToe'+side].rotation.x=wind*(-.229+.268*Math.sin(4.853*t+s*1.57-.49))
      b['Hind'+side].rotation.set(wind*(.92-.119*stride+.122*climb),-.113*s*wind,s*.175*wind)
      b['HindToe'+side].rotation.x=wind*(.171-.291*stride)
    }
    for(let i=0;i<6;i++){
      const f=i/5,phase=t*3.087-.794*i
      b['Tail'+i].rotation.set(
        (.022+.067*wind)*Math.sin(phase+.349)-.053*wind+.028*climb,
        (.044+.043*f+.061*wind)*Math.sin(phase)-.118*steer+.038*wind,
        .027*Math.sin(phase+.944))
    }
  }
}

export async function makeRides(){
  const [m,d]=await Promise.all([moon,jade])
  return {gecko:new Moonwing(m.scene),board:new Jade(d.scene),token:new Moonwing(clone(m.scene) as T.Group)}
}
