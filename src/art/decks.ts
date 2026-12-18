import * as T from 'three'
import {mix,TAU} from '../math'
import {bake,box,cyl,glow,group,line,mesh,oval,patch,ring,surface,type Brush,type V} from './model'
import artwork from '../assets/decks.webp'

export const decks=[
  {name:'銀燕逐風',shell:0x101936,paint:0x5885bc,strip:0x5bd9ff,core:0xdfedff},
  {name:'紫荊流金',shell:0x490f20,paint:0xc76347,strip:0xff9966,core:0xffe3a4},
  {name:'月下游鱗',shell:0x053031,paint:0x4a967d,strip:0x54f7d4,core:0xfff4bc},
  {name:'玉露飛餃',shell:0x543323,paint:0xb77238,strip:0xffc261,core:0xfff1ca}
]

const time={value:0}
export function illuminateDeck(t:number){time.value=t}

// Animated radial vanes share one draw for the front and rear thrusters.
function turbine(color:number) {
  return new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(color)},spin:time},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=2.*uv-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float spin;
      uniform vec3 tone;
      varying vec2 v;
      void main(){
        float d=length(v),theta=atan(v.y,v.x);
        float u=theta+.011*sin(2.*theta);
        float blade=fract(11.*(theta*.15915+d*.111-spin*.091));
        float wheel=smoothstep(.266,.318,d)*(1.-smoothstep(.781,.836,d));
        float s=(.027+.375*blade)*wheel;
        float w=max(.013,fwidth(d));
        float lamp=(1.-smoothstep(.011,.011+w,abs(d-.241)))+.6*(1.-smoothstep(.012,.012+w,abs(d-.915)));
        float led=smoothstep(.473,.536,sin(17.*u+9.*spin))*(1.-smoothstep(.027,.066,abs(d-.87)));
        vec3 c=vec3(.016,.019,.029)+tone*(s+.89*lamp+led+.64*exp(-64.*d*d));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}


// Only the floor of the jade panel ripples; keep the eye, moon and
// metal rim pinned. Coordinates stay inside the original atlas panel.
const pigment=`
vec2 silkUV=vMapUv;
if(silkUV.x>0.66667) {
  float x=silkUV.x*3.-2.;
  float y=silkUV.y;
  float mask=smoothstep(.047,.214,y)*(1.-smoothstep(.551,.713,y));
  mask*=smoothstep(.028,.249,x)*(1.-smoothstep(.813,.98,x));
  float a=laminateTime*2.32+12.*y-2.6*x;
  silkUV+=mask*vec2(.00961*sin(a)+.00341*sin(a*1.744+4.*x),.00974*cos(a+3.*x));
}
vec4 sampledDiffuseColor=texture2D(map,silkUV);
diffuseColor*=sampledDiffuseColor;`

// The dark ground stays satin under shop lights. Only the metallic
// inlay catches the travelling reflection; black ink doesn't turn grey.
const enamelFilm=`
vec2 place=vec2(fract(vMapUv.x*3.),vMapUv.y);
float variant=floor(vMapUv.x*3.);
vec3 ink=diffuseColor.rgb;
float lit=dot(ink,vec3(.27,.62,.11));
float leaf=smoothstep(.055,.66,lit);
float t=laminateTime*.251;
float spec=place.y+.247*place.x+.04*sin(6.*place.x+variant);
float band=1.92*fract(t-.14*variant)-.32;
float shine=exp(-65.*(band-spec)*(band-spec));
float streak=exp(-882.*(band-spec-.102)*(band-spec-.102));
float ni=clamp(dot(normalize(vViewPosition),normal),0.,1.);
vec3 glint=mix(vec3(.6,.893,1.54),vec3(1.24,.924,.503),step(.9,variant));
float sparkle=sin(208.*place.x+61.*sin(127.*place.y))*sin(184.*place.y);
float flash=smoothstep(.7,.95,sparkle)*leaf;
vec3 varnish=mix(outgoingLight,ink*1.114,.69-.24*leaf);
varnish+=glint*(.0026+.014*(1.-ni)+.055*leaf);
outgoingLight=varnish+glint*(.007+leaf*.39+flash*.324)*(shine+.305*streak);
#include <opaque_fragment>`

let lacquer:T.MeshStandardMaterial
function decal(){
  if(!lacquer){
    const map=new T.TextureLoader().load(artwork)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    lacquer=new T.MeshStandardMaterial({map,roughness:.471,metalness:.104})
    lacquer.onBeforeCompile=s=>{
      s.uniforms.laminateTime=time
      s.fragmentShader='uniform float laminateTime;\n'+s.fragmentShader
        .replace('#include <map_fragment>',pigment)
        .replace('#include <opaque_fragment>',enamelFilm)
    }
  }
  return lacquer
}

const alloy=surface(0x33405a,.32,.391)
const rubber=surface(0x1f1435,.61,.05)
const podX=.2

// A single curved section defines the print, bevels and rail. Adjacent
// materials share the same boundary vertices even at a bent or split tip.
export function board(id:number) {
  const g=new T.Group()
  const {shell,paint,strip,core}=decks[id]
  const neon=glow(strip,1.81),accent=surface(paint,.331,.29),enamel=surface(shell,.337,.195)
  const insert=surface([0xbaceec,0xfdd08e,0xefce86][id],.234,.382)
  function point(u:number,v:number,scale:number,height:number):V{
    const x=u*2-1,k=v*2-1
    const rx=Math.abs(x),tip=Math.abs(k)
    const shoulder=1-Math.sqrt(Math.max(0,1-x*x))
    const nose=(.087*shoulder+.053*rx**3)*(1-v)**7
    const tail=(id===0?.124*x*x-.098:id===1?-.111*shoulder-.029*x*x:
      -.125*shoulder-.042*x*x)*v**7
    const w=id===0?.288+.057*v-.09*tip**6:
      id===1?.292+.022*k*k-.095*tip**7:
        .311+.009*Math.cos(TAU*k)-.086*tip**6
    const z=(.706*k+nose+tail)*scale
    const y=height+.084*tip**3.7+.017*x*x
    return [x*w*scale,y,z]
  }
  const nu=22,nv=40
  function band(brush:Brush,lo:number,shrink:number,hi:number,grow:number){
    const perimeter=(nu+nv)*2
    mesh(g,patch(perimeter,1,(a,v)=>{
      const k=Math.round(a*perimeter)
      const [s,t]=k<=nu?[k/nu,0]:k<=nu+nv?[1,(k-nu)/nv]:
        k<=nu*2+nv?[1-(k-nu-nv)/nu,1]:[0,1-(k-2*nu-nv)/nv]
      return point(s,t,mix(shrink,grow,v),mix(lo,hi,v))
    },true,true),brush)
  }
  mesh(g,patch(nu,nv,(u,v)=>point(u,v,.86,-.078)),enamel)
  band(alloy,-.078,.86,-.056,.981)
  band(enamel,-.056,.981,-.023,1)
  band(neon,-.023,1,-.004,1.006)
  band(enamel,-.004,1.006,.034,1)
  band(insert,.034,1,.044,.998)
  band(accent,.044,.998,.061,.979)
  band(neon,.061,.979,.067,.966)
  band(enamel,.067,.966,.077,.931)
  band(insert,.077,.931,.081,.924)
  band(enamel,.081,.924,.083,.907)
  mesh(g,patch(nu,nv,(u,v)=>{
    const p=point(u,v,.907,.083)
    return [...p,(id+mix(.012,.988,u))/3,mix(.995,.005,v)]
  },true),decal())

  // Inlaid studs, ankle guards, twin cooling pods and ferromagnetic drive.
  for(const s of [-1,1]){
    const u=s===1?1:0
    for(const v of [.14,.383,.614,.85]){
      const p=point(u,v,.936,.084)
      const bolt=group(g,...p)
      bolt.rotation.x=-.27*Math.pow(2*v-1,3)
      cyl(bolt,rubber,0,0,0,.0097,.007,12)
      cyl(bolt,insert,0,.003,0,.0067,.004,8)
    }
    for(const start of [.17,.612]){
      const rail:V[]=[]
      for(let i=0;i<=6;i++)rail.push(point(u,start+.0318*i,1.001,.035))
      line(g,enamel,rail,.032,12)
      line(g,insert,rail.map(([x,y,z])=>[x+.012*s,y+.024,z]),.01,12)
      for(let i=0;i<=2;i++){
        const [x,y,z]=point(u,start+.052*i+.042,1.015,.033)
        oval(g,neon,x+.026*s,y,z,.006,.009,.013,true).rotation.x=.32
      }
    }
    const pod=group(g,s*podX,-.061,.431)
    for(const [z,h,r,finish] of [
      [0,.407,.073,alloy],[.039,.251,.081,enamel],[.153,.046,.084,accent],[.183,.021,.086,insert],
      [.211,.04,.088,rubber],[.236,.019,.078,glow(core,2.63)]
    ] as [number,number,number,Brush][])cyl(pod,finish,0,.009,z,r,h,16).rotation.x=Math.PI/2
    ring(pod,neon,0,.009,.244,.081,.011,18)
    for(let i=0;i<3;i++)ring(pod,alloy,0,.009,.014+.043*i,.083,.009,16)
    oval(pod,enamel,0,.009,-.187,.075,.076,.098)
  }
  const rotor=turbine(strip)
  box(g,rubber,0,-.071,-.057,.28,.046,.546,.021)
  // Paired sweeping ribs join the two impellers to the rear outlets.
  for(const s of [-1,1]){
    line(g,accent,[[.014*s,-.053,-.518],[.151*s,-.067,-.357],
      [.186*s,-.081,-.177],[.167*s,-.081,.123],[.198*s,-.074,.271]],.021,24)
    line(g,insert,[[.037*s,-.054,-.515],[.176*s,-.07,-.332],
      [.21*s,-.079,-.152],[.194*s,-.08,.113],[.21*s,-.083,.293]],.006,26)
    box(g,insert,.124*s,-.093,-.019,.008,.01,.371,.003)
  }
  for(const s of [-1,1]){
    const z=.323*s
    cyl(g,alloy,0,-.064,z,.152,.061,22)
    cyl(g,rubber,0,-.099,z,.12,.041,22)
    ring(g,neon,0,-.119,z,.121,.01).rotation.x=Math.PI/2
    ring(g,insert,0,-.102,z,.14,.007,42).rotation.x=Math.PI/2
    mesh(g,new T.CircleGeometry(.113,48),rotor,0,-.123,z).rotation.x=Math.PI/2
  }
  for(let i=-2;i<=2;i++)for(const s of [-1,1])
    box(g,i?alloy:insert,.041*s,-.097,.053*i,.091,.015,.016,.005).rotation.y=.288*s
  // The hardware never moves relative to the plate; flatten its pivots
  // before merging the trim to avoid a draw per screw or engine ring.
  for(const node of [...g.children])if(node instanceof T.Group){
    for(const part of [...node.children])g.attach(part)
    g.remove(node)
  }
  bake(g)
  return g
}
