import * as T from 'three'
import {finery} from './finery'
import {Reaction,reactionGLSL} from './reaction'
import {proofInk} from './print'
import {span} from '../math'
import type {Run} from '../run'
import type {Motion} from './stride'
import portrait from '../assets/melody-expression.webp'
import rose from '../assets/rose-expression.webp'

// These are UI accents only. Each look has its own rig and baked UV atlas.
export const looks=[
  {name:'可可晚風',paint:0x824531,strip:0xffd5c5},
  {name:'藍調玫瑰',paint:0x243474,strip:0xf8b569}
]
const expressions=[portrait,rose].map(url=>new T.TextureLoader().loadAsync(url))

// On Rose the brows are separate sculpts. The expression plate carries
// just their soft contact shadow. Move both by the same atlas distance.
const browMotion=`
uniform vec4 glance;
uniform vec2 expression;
float browLift(float x,float lid){
  return expression.y*21.*(1.-smoothstep(144.,285.,x))+.29*expression.x*lid*(x-188.);
}
`
const restPose=`
#include <begin_vertex>
fabric=_fabric;
rest=position;
#ifdef ROSE
  if(abs(_fabric.w-1.75)<.01){
    float lid=position.x<0.?glance.z:glance.w;
    float lift=browLift(abs(position.x)*4000.,lid)/4000.;
    transformed.yz+=vec2(1.,.22)*lift;
  }
#endif
`
// Register the expression atlas in rest space to keep the painted
// eyes, lashes and mouth continuous across the imported UV islands.
const faceLight=browMotion+`
uniform sampler2D expressionMap;
uniform vec2 boost;
uniform float perch;
uniform float ringTravel;
#ifdef ROSE
  uniform vec3 stemOrigin;
  uniform vec4 stemAxis;
  uniform float enamel;
#endif
varying vec4 fabric;
varying vec3 rest;
float pin(vec2 v, float r){
  float w=max(.85,fwidth(length(v))*.57);
  return 1.-smoothstep(r-w,r+w,length(v));
}
${reactionGLSL}
vec3 animateFace(vec3 paint,vec2 q){
  float side=sign(q.x);
  float x=abs(q.x),y=q.y;
  float lid=side<0.?glance.z:glance.w;
  float joy=expression.x, startle=expression.y;
  float center=side>0.?194.:186.;
  vec2 iris=vec2(side*center,34.);
  vec2 drift=vec2(12.5,-7.5)*glance.xy;
  vec2 look=q-drift-iris;
  float mask=(1.-smoothstep(.764,1.12,length((q-iris)/vec2(99.,114.))))*smoothstep(-59.,-21.,y);
  vec2 pixel=q-mask*drift;
  float d=(x-202.)/110.;
  float crease=-1.+21.*d*d+joy*52.*(1.-d*d);
  float above=y-crease;
  #ifdef ROSE
    pixel.y+=above*(3.21*lid-.064*startle);
  #else
    // Close the lids over the iris without rescaling its texture.
    pixel.y-=above*.064*startle;
  #endif
  vec3 picture=texture2D(expressionMap,.5+pixel/960.,-.485).rgb;
  // The two painted faces use the same rest-space eye rig: no extra white
  // dots on top of either plate. Continue the cheeks across the closed lids.
  vec2 temple=vec2(side*73.,clamp(q.y,-112.,142.));
  vec3 shell=texture2D(expressionMap,.5+temple/960.).rgb;
  #ifdef ROSE
    vec3 flush=mix(vec3(.762,.268,.166),vec3(.978,.44,.282),smoothstep(-65.,96.,q.y));
    vec3 skin=mix(shell,flush,smoothstep(63.,358.,x)*.83);
    skin*=1.-.23*smoothstep(201.,373.,x);
    skin+=.072*vec3(.65,.43,.26)*pin(vec2(above,26.*d),27.);
    float orbit=smoothstep(66.,111.,x)*(1.-smoothstep(294.,354.,x))*
      smoothstep(-108.,-53.,y)*(1.-smoothstep(136.,176.,y));
  #else
    // Higher upper lashes and a little more room over the apricot blush.
    float orbit=smoothstep(68.,108.,x)*(1.-smoothstep(319.,363.,x))*
      smoothstep(-93.,-56.,y)*(1.-smoothstep(138.,172.,y));
    vec3 skin=mix(shell,vec3(.92,.423,.302),.74*smoothstep(70.,327.,x));
    skin*=1.-.263*smoothstep(199.,373.,x);
    skin+=.039*vec3(1.,.66,.44)*pin(vec2(above,26.*d),31.);
  #endif
  skin*=1.-.078*(1.-smoothstep(4.,26.,abs(above)));
  #ifdef ROSE
    float border=smoothstep(-62.,-51.,pixel.y)*(1.-smoothstep(143.,161.,pixel.y));
    float closure=smoothstep(.005,.079,lid);
    vec3 opened=mix(skin,picture,mix(1.,border*(1.-smoothstep(.35,.795,lid)),closure));
    float drawLash=smoothstep(.324,.796,lid);
    const float lidWidth=6.94;
  #else
    float socket=(x-214.)/115.;
    float arc=sqrt(max(0.,1.-socket*socket));
    float edge=mix(31.+103.*arc+socket*13.,crease,lid);
    float lower=mix(21.-74.*arc,crease,lid*.85+.15*lid*lid);
    float cover=smoothstep(.004,.145,lid);
    float open=smoothstep(lower-2.8,lower+2.8,y)*(1.-smoothstep(edge-2.8,edge+2.8,y));
    open*=1.-smoothstep(.95,1.,abs(socket));
    open*=1.-smoothstep(.85,.985,lid);
    float pencil=1.-smoothstep(0.,4.8,abs(y-edge-18.));
    skin*=1.-.089*pencil*arc;
    picture*=1.-.23*cover*(1.-smoothstep(1.,22.,abs(y-edge)));
    vec3 opened=mix(picture,skin,cover*(1.-open));
    float lowerInk=pin(vec2(0.,y-lower),2.59)*arc;
    opened=mix(opened,vec3(.21,.045,.026),lowerInk*.735*cover*(1.-smoothstep(.61,.92,lid)));
    above=y-edge;
    d=mix(socket,d,lid);
    float drawLash=cover;
    float lidWidth=mix(10.4,7.25,lid);
  #endif
  float honey=1.-smoothstep(.45,1.,length((look+vec2(4.,57.))/vec2(49.,20.)));
  opened+=vec3(.117,.034,.009)*honey*.61*(1.-smoothstep(.0,.36,lid));
  float line=pin(vec2(0.,above),lidWidth+1.66*d-1.71*d*d)*smoothstep(-1.,-.64,d)*(1.-smoothstep(.73,1.08,d));
  float lash=pin(vec2(0.,above-51.*(d-.594)),4.27)*smoothstep(.48,.73,d)*(1.-smoothstep(.765,.928,d));
  lash+=pin(vec2(0.,above-55.*(d-.734)),3.35)*smoothstep(.69,.81,d)*(1.-smoothstep(.9,1.02,d));
  vec3 closed=mix(opened,vec3(.043,.01,.008),min(1.,max(line,lash))*drawLash);
  paint=mix(paint,closed,orbit);
  // Raise the inside of each brow at the tram bell; keep the original
  // hand-painted depth gradient and the trailing edge of the brow.
  float arch=browLift(x,lid);
  vec2 brow=vec2(q.x,y-arch);
  float archMask=smoothstep(164.,183.,y)*(1.-smoothstep(265.,303.,y))*
    smoothstep(73.,95.,x)*(1.-smoothstep(224.,303.,x));
  paint=mix(paint,texture2D(expressionMap,.5+brow/960.).rgb,archMask);
  float lips=(1.-smoothstep(92.,117.,x))*(1.-smoothstep(36.,57.,abs(y+177.)));
  vec2 smile=q;
  smile.y-=joy*18.*smoothstep(21.,90.,x);
  smile.x*=1.-.104*joy;
  vec3 mouth=texture2D(expressionMap,.5+smile/960.,-.41).rgb;
  float grin=smoothstep(.31,.95,joy);
  float spread=mix(57.,26.,startle);
  float lidHeight=12.*grin+22.*startle;
  #ifdef ROSE
    lidHeight=7.5*grin+21.*startle;
  #endif
  float openLip=length(vec2(x/spread,(y+183.-.0019*x*x)/max(1.,lidHeight)));
  float width=max(fwidth(openLip)*.57,.06);
  float aperture=(1.-smoothstep(1.-width,1.+width,openLip))*smoothstep(.1,6.,lidHeight);
  vec3 lipTone=mix(vec3(.34,.052,.042),vec3(.827,.176,.136),1.-smoothstep(-191.,-177.,y));
  mouth=mix(mouth,lipTone,aperture);
  paint=mix(paint,mouth,lips);
  if(reaction.x>.001)paint=act(paint,q,lid);
  float cheek=1.-smoothstep(.06,1.,length((vec2(x,y)-vec2(229.,-101.))/vec2(95.,49.)));
  return paint*mix(vec3(1.),vec3(1.041,.803,.839),cheek*(.345+.655*joy));
}
// Masks and texture coordinates live on the unposed mesh. This keeps
// the tiny heart and herringbone tread attached through toe flexion.
float heelPad(vec2 p,vec2 size,float r){
  vec2 d=abs(p)-size+r;
  float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-r;
  float width=max(.36,.58*fwidth(sd));
  return 1.-smoothstep(-width,width,sd);
}
vec3 rubber(vec3 base,vec2 p){
  float heel=heelPad(p+vec2(0.,53.),vec2(37.,42.),26.);
  float toe=heelPad(p-vec2(0.,54.),vec2(42.,43.),29.);
  float pad=heel+toe;
  float v=abs(p.y)+.62*abs(p.x);
  float groove=abs(fract((v+6.)/14.)-.5);
  float width=clamp(fwidth(v)*.047,.021,.49);
  float seam=1.-smoothstep(.105-width,.105+width,groove);
  vec3 caramel=mix(vec3(.45,.203,.088),vec3(.658,.344,.136),seam);
  base=mix(base,caramel,pad*.837);
  vec2 q=vec2(abs(p.x),-p.y+5.);
  vec2 stem=vec2(6.9,9.3);
  vec2 heart=q-stem*clamp(dot(q,stem)/dot(stem,stem),0.,1.);
  return mix(base,vec3(.825,.118,.181),pin(heart,5.8));
}
`
// Both sculpts have slightly recessed eye sockets. On a blink, carry
// the cheek curvature over the sockets before applying the head transform.
const eyelidNormal=`
#include <beginnormal_vertex>
if(_fabric.w>.96 && _fabric.w<1.1 && position.z>.04){
  float closed=position.x<0.?glance.z:glance.w;
  #ifdef ROSE
    const float eyeLine=.798;
  #else
    const float eyeLine=.807;
  #endif
  vec2 offset=vec2(abs(position.x)-.051,position.y-eyeLine)/vec2(.039,.04);
  float weight=1.-smoothstep(.67,1.3,length(offset));
  vec3 lidNormal=normalize(vec3(11.247*position.x,8.5*(position.y-.803),1.));
  objectNormal=normalize(mix(objectNormal,lidNormal,weight*smoothstep(.17,.719,closed)));
}
`
const colorize=`
#include <map_fragment>
vec3 basePigment=diffuseColor.rgb;
// The alternate drawings already contain the brows and lash contours.
if(reaction.x>.48&&(reaction.y!=2.||reaction.w<.764)&&abs(fabric.w-1.625)<.14)discard;
float silk=clamp(fabric.z,0.,1.);
float hair=clamp(fabric.x,0.,1.);
#ifdef ROSE
  // The second face is slightly lower under the brim. Its sculpted
  // eyelashes close with the painted lids, not over them.
  float head=smoothstep(.66,.977,fabric.w)*(1.-smoothstep(1.11,1.32,fabric.w));
  float features=smoothstep(.037,.061,rest.z);
  if(abs(fabric.w-1.5)<.02&&(rest.x<0.?glance.z:glance.w)>.147)discard;
  vec2 pt=(rest.xy-vec2(.0,.7915))*4000.;
  silk=clamp(fabric.y,0.,1.);
#else
  float head=smoothstep(.49,.917,fabric.w)*(1.-smoothstep(1.01,1.33,fabric.w));
  float features=smoothstep(.037,.063,rest.z)*(1.-smoothstep(.111,.118,rest.z+.33*abs(rest.x)));
  if(abs(fabric.w-1.5)<.01&&(rest.x<0.?glance.z:glance.w)>.055)discard;
  vec2 pt=(rest.xy-vec2(.0,.8))*4000.;
  if(fabric.w< -1.96&&rest.y<.018){
    vec3 outsole=rubber(basePigment,1000.*vec2(abs(rest.x)-.059,rest.z-.023));
    diffuseColor.rgb=mix(outsole,basePigment,smoothstep(.0135,.018,rest.y));
  }
#endif
if(head>.01&&features>.001&&abs(pt.x)<368.&&abs(pt.y)<312.){
  vec3 makeup=animateFace(basePigment,pt);
  diffuseColor.rgb=mix(basePigment,makeup,head*features);
}

`
const trim=`
float rim=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
float veil=rim*rim*rim;
#ifdef ROSE
  vec3 ink=diffuseColor.rgb;
  float baked=dot(ink,printY);
  float incident=clamp(dot(outgoingLight,printY)/max(.016,baked),.32,1.7);
  float turn=abs(normal.x);
  float jaw=1.-smoothstep(.072,.118,abs(rest.x));
  float shape=clamp(.088+.142*turn+.043*hair-.043*head*jaw,.035,.28);
  ink*=1.+(incident-.868)*shape;
  float jawline=smoothstep(.736,.767,rest.y)*(1.-smoothstep(.802,.83,rest.y));
  float faceEdge=smoothstep(.044,.093,abs(rest.x));
  // Preserve the peach of the cheeks under the brim. The hairs and
  // kerchief already carry their softer occlusion in the 4K atlas.
  ink*=1.+.004*head-.084*head*jawline*faceEdge;
  ink+=head*vec3(.014,.012,.007)*jawline*faceEdge*smoothstep(.13,.46,baked);
  // Resolve the knit only when its loops are wider than a fragment.
  if(fabric.z>.04&&abs(fabric.w)<.05){
    float row=rest.y*1512.+rest.z*458.;
    float rib=rest.x*1196.+rest.z*831.;
    float resolved=1.-smoothstep(.76,3.04,max(fwidth(row),fwidth(rib)));
    float stitch=sin(row-2.5*abs(cos(rib)))*sin(rib);
    ink*=1.+fabric.z*resolved*stitch*.153;
    float sleeve=smoothstep(.069,.153,abs(rest.x))*(1.-smoothstep(.302,.341,abs(rest.x)));
    sleeve*=smoothstep(.526,.584,rest.y)*(1.-smoothstep(-.014,.027,rest.z));
    float softKey=dot(normal,normalize(vec3(-.516,.746,.521)));
    ink*=1.+sleeve*fabric.z*(.411*softKey-vec3(.083,.052,.066));
  }
  if(abs(fabric.w-.41)<.001)ink*=.938+.271*fabric.z;
  if(fabric.w>1.95)ink*=vec3(1.021,1.021,1.006);
  if(abs(fabric.w+1.)<.025)ink=selvage(ink,rest*1000.,normal);
  if(fabric.y>.8&&rest.y>.422&&rest.y<.461&&rest.z>.075)ink=hardware(rest*1000.,normal);
  if(fabric.w< -1.91&&fabric.w> -2.16){
    float toe=smoothstep(.089,.141,rest.z)*(1.-smoothstep(.049,.094,rest.y));
    ink*=1.-.089*toe*(1.-smoothstep(.16,.41,baked));
    ink=sneaker(ink,rest*1000.,normal);
    ink*=1.+.022*(1.-smoothstep(.017,.037,rest.y));
  }
  // A warm, broad moving highlight, rather than a blue plastic rim
  // crossing the hair, the denim and the felt brim alike.
  float band=normal.y-.33+.088*sin(19.*rest.y+6.*atan(rest.x,rest.z+.007));
  float weave=exp(-35.*band*band);
  ink+=hair*weave*vec3(.0042,.0027,.0024)*smoothstep(.013,.06,baked);
  ink+=mix(vec3(.017,.013,.011),vec3(.013,.019,.024),smoothstep(-.91,.83,normal.x))
    *veil*(.33+.74*hair+.27*silk);
  if(fabric.w>1.95)ink+=vec3(.046,.021,.006)*veil;
  if(abs(rest.x)>.339&&abs(fabric.w)<.03&&fabric.z<.37){
    float fingers=smoothstep(.345,.407,abs(rest.x));
    float soft=1.-smoothstep(-.4,.843,dot(normal,vec3(.152,.792,.582)));
    ink*=1.-vec3(.107,.214,.245)*soft*fingers;
    ink*=mix(vec3(1.),vec3(1.036,1.028,1.025),fingers);
  }
  if(rest.x<-.343&&abs(fabric.w)<.03&&fabric.z<.37&&stemAxis.w>.01){
    // The fingers close in animation, not on the flat reference plate.
    // Project a short, warm contact shadow from the actual held stem.
    vec3 tip=-vViewPosition-stemOrigin;
    float distanceToStem=length(tip-dot(tip,stemAxis.xyz)*stemAxis.xyz)*stemAxis.w;
    float contact=1.-smoothstep(.007,.031,distanceToStem);
    float palm=smoothstep(.34,.369,-rest.x);
    float relief=.886+.124*smoothstep(-.794,.916,dot(normal,vec3(.19,.933,.304)));
    ink*=mix(vec3(1.),vec3(1.047,.927,.838)*relief*(1.-vec3(.156,.302,.334)*contact),palm);
  }
  if(fabric.w< -3.9){
    ink=chenille(ink,rest*1000.,normal,fabric.z,rim);
    float key=pow(max(0.,dot(normal,normalize(vec3(-.37,.589,.707)))),21.);
    vec3 blue=ink*vec3(.44,1.67,.58)+vec3(.006,.034,.056)*pow(rim,2.);
    ink=mix(ink,blue+key*vec3(.075,.315,.507),enamel);
  }else if(fabric.w< -2.8&&ink.b>ink.r+.029){
    float nap=pow(rim,2.1);
    ink+=ink*(.106*rim+.116*weave)+vec3(.008,.019,.071)*nap;
  }
#else
  vec3 ink=diffuseColor.rgb;
  float level=dot(ink,printY);
  float sceneKey=clamp(dot(outgoingLight,printY)/max(.016,level),.35,1.67);
  float yarn=clamp(fabric.y,0.,1.);
  float turn=abs(normal.x);
  float softbox=dot(normal,vec3(-.417,.683,.597));
  float key=smoothstep(-.637,.983,softbox);
  // The softbox and the occlusion between layers are already on the UV
  // plate. Only the residual light should move when she turns in the street.
  float lift=.103+.08*turn+.067*yarn+.071*silk-.065*head;
  ink*=1.+lift*(sceneKey-.901);
  if(head>.015){
    float cheek=smoothstep(.049,.099,abs(rest.x));
    float jaw=smoothstep(.728,.751,rest.y)*(1.-smoothstep(.793,.83,rest.y));
    float edge=cheek*jaw;
    ink*=1.+head*(.014-.073*edge+.036*(key-.5));
    ink+=vec3(.013,.006,.004)*head*edge;
  }
  if(hair>.01){
    // One broad anisotropic highlight rides the curved locks. Their fine
    // strand direction and split tips come from the three painted views.
    float angle=atan(rest.x,rest.z+.042);
    float bend=.066*sin(27.*rest.y+1.12*sin(3.*angle))+.046*sin(5.*angle);
    float band=normal.y+.173*normal.x-.352+bend;
    float gloss=exp(-26.*band*band);
    float pigment=smoothstep(.014,.133,level);
    float flow=.75+.25*cos(81.*rest.y-9.*angle);
    ink+=hair*gloss*flow*(.41+.74*pigment)*vec3(.038,.019,.012);
    ink*=1.+hair*(.146*(key-.553)-.032*turn);
  }
  if(yarn>.01){
    float rib=(rest.y+rest.z*.39)*1611.;
    float warp=(rest.x-rest.z*.67)*1341.;
    float pile=cos(rib+1.47*cos(warp))*sin(warp);
    float resolve=1.-smoothstep(.77,3.18,max(fwidth(rib),fwidth(warp)));
    ink*=1.+yarn*(.061*pile*resolve+.21*(key-.56)-.019);
    ink+=yarn*vec3(.020,.013,.009)*veil;
  }
  if(silk>.01){
    // Pearl satin: a much wider reflection than the waves, soft peach
    // return in the valleys. The double hem stays warm, not pink-grey.
    float fold=dot(normal,vec3(-.336,.408,.847));
    float lobe=smoothstep(.25,.99,fold);
    ink*=1.+silk*(.117*(key-.611)-.019);
    ink+=silk*vec3(.034,.029,.023)*lobe*lobe;
  }
  float hands=smoothstep(.33,.375,abs(rest.x));
  if(hands>.001){
    float wrap=dot(normal,vec3(-.396,.642,.661));
    float hollow=smoothstep(.06,.81,rim);
    float curve=smoothstep(-.72,.86,wrap);
    ink*=1.+hands*(.361*(curve-.636)-.29*hollow);
    ink+=hands*vec3(.054,.026,.019)*pow(max(0.,wrap),5.);
  }
  if(abs(fabric.w-1.5)<.01)ink=vec3(.029,.0081,.0057)*(.71+.37*key);
  if(fabric.w>1.95){
    float glint=pow(abs(dot(normal,normalize(vec3(-.48,.74,.63)))),8.);
    float metal=.468+.363*key+.127*normal.z+.088*sin(16.2*normal.y+5.5*normal.x);
    ink=vec3(.917,.435,.112)*metal+vec3(.566,.391,.212)*glint;
  }
  ink+=mix(vec3(.029,.019,.013),vec3(.018,.021,.028),smoothstep(-.87,.75,normal.x))
    *veil*(.39+.606*hair+.173*silk);
#endif
// Wrap a small contact shadow around the fourth finger, in bind space.
// Follow the band as it crosses the distal joint in the close shot.
if(rest.x>.34&&ringTravel<.09){
  #ifdef ROSE
    vec2 finger=vec2(rest.x-.3966-ringTravel,rest.z+.018+.17*(rest.x-.3966));
  #else
    vec2 finger=vec2(rest.x-.404-ringTravel,rest.z+.012);
  #endif
  float width=abs(finger.y);
  float edge=abs(finger.x+.0011);
  float contact=(1.-smoothstep(.0018,.0066,edge))*(1.-smoothstep(.008,.013,width));
  float shade=(1.-smoothstep(.004,.012,length(finger)));
  float curve=1.-smoothstep(.023,.87,normal.z);
  ink*=1.-(vec3(.038,.091,.104)+curve*vec3(.114,.181,.201))*smoothstep(.34,.372,rest.x);
  ink*=1.-vec3(.32,.46,.53)*max(contact,.72*shade);
}
// A small pearl fill in linear print space. Gate the warm midtones of
// each face, not the full model: keep lashes, amber irises and lip colour.
if(head>.01){
  float warmth=smoothstep(.036,.192,ink.r-ink.b);
  float peach=smoothstep(.097,.322,ink.g)*smoothstep(.185,.39,ink.g/max(.03,ink.r));
  vec2 eye=vec2(abs(pt.x)-192.,pt.y-31.)/vec2(96.,104.);
  float eyelid=pt.x<0.?glance.z:glance.w;
  float iris=(1.-smoothstep(.89,1.23,length(eye)))*(1.-smoothstep(.14,.87,eyelid));
  float lip=1.-smoothstep(7.,30.,abs(pt.y+181.-.0017*pt.x*pt.x));
  lip*=1.-smoothstep(56.,112.,abs(pt.x));
  vec3 lift=min(vec3(.052,.069,.076),max(1.-ink,0.)*.36);
  ink+=lift*(head*warmth*peach*(1.-iris)*(1.-.71*lip));
}
// Occlusion on the crown only, in the rig's rest space. It follows the
// scalp and fades on each hop without projecting a separate shadow map.
if(perch>0.&&rest.y>.928){
  vec2 r=rest.xz*vec2(8.84,11.72);
  float cushion=1.-smoothstep(.018,1.,dot(r,r));
  ink*=1.-perch*cushion*vec3(.41,.45,.47);
}
outgoingLight=plateToScene(ink);
float sole=(1.-smoothstep(-1.99,-1.54,fabric.w))*(1.-smoothstep(.029,.047,rest.y));
float stripe=1.-smoothstep(.003,.011,abs(rest.y-.024));
outgoingLight+=sole*boost.x*(.133+.073*sin(boost.y*9.+rest.z*42.)+stripe*.863)*vec3(1.27,.192,.564);
#include <opaque_fragment>
`

const blinkAt=(v:number)=>span(0,.093,v)*span(.229,.11,v)
function idleBlink(t:number){
  const phase=t%6.731
  return Math.max(blinkAt(phase-2.214),blinkAt(phase-5.94),blinkAt(t%18.4-6.262))
}

export class Wardrobe {
  private reaction=new Reaction()
  private glance={value:new T.Vector4(0,0,0,0)}
  private express={value:new T.Vector2()}
  private boost={value:new T.Vector2()}
  readonly perch={value:0}
  private ringTravel={value:.1}
  private enamel={value:0}
  stem?:T.Bone

  async fit(material:T.MeshStandardMaterial,id:number){
    const map=material.map!,source=map.image
    if(typeof createImageBitmap==='function'&&source.width>4096){
      map.image=await createImageBitmap(source,{resizeWidth:4096,resizeHeight:4096,resizeQuality:'high'})
      source.close?.()
      map.needsUpdate=true
    }
    map.anisotropy=8
    const [face,poses]=await Promise.all([expressions[id],this.reaction.map])
    face.colorSpace=T.SRGBColorSpace
    face.anisotropy=4
    material.roughness=.831
    const exposure={value:.93}
    const stemOrigin={value:new T.Vector3()},stemAxis={value:new T.Vector4(0,0,1,0)}
    const direction=new T.Vector3()
    material.onBeforeRender=(renderer,scene,camera)=>{
      exposure.value=renderer.toneMappingExposure
      if(id!==1||!this.stem||this.stem.scale.x<.01){stemAxis.value.w=0;return}
      const root=this.stem.matrixWorld,view=camera.matrixWorldInverse
      const origin=stemOrigin.value.setFromMatrixPosition(root).applyMatrix4(view)
      direction.set(0,0,1).applyMatrix4(root).applyMatrix4(view).sub(origin)
      const inverse=1/direction.length()
      direction.multiplyScalar(inverse)
      stemAxis.value.set(direction.x,direction.y,direction.z,inverse)
    }
    material.customProgramCacheKey=()=>`melody-look-${id}`
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{
        portraitExposure:exposure,expressionMap:{value:face},stemOrigin,stemAxis,perch:this.perch,
        ringTravel:this.ringTravel,enamel:this.enamel,
        reactionMap:{value:poses},reaction:this.reaction.cue,glance:this.glance,expression:this.express,boost:this.boost
      })
      s.vertexShader='attribute vec4 _fabric; varying vec4 fabric; varying vec3 rest;\n'+s.vertexShader.replace(
        '#include <begin_vertex>',restPose)
      s.vertexShader=browMotion+'varying vec3 clipPosition;\n'+s.vertexShader
        .replace('#include <project_vertex>','#include <project_vertex>\nclipPosition=gl_Position.xyw;')
      s.vertexShader=(id===1?'#define ROSE\n':'')+s.vertexShader.replace('#include <beginnormal_vertex>',eyelidNormal)
      s.fragmentShader=(id===1?'#define ROSE\n':'')+proofInk+faceLight+finery+s.fragmentShader
        .replace('#include <map_fragment>',colorize)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=.297*hair+.12*silk;')
        .replace('#include <opaque_fragment>',trim)
    }
  }
  update(run:Run,p:Motion){
    this.ringTravel.value=p.wearing?0:p.slidingRing
    this.enamel.value=p.enamel
    const {t,greet,gaze,home,fall,alert}=p
    // The recovery already opens both eyes. Don't cut back to a street
    // blink that happens to be half over on the first frame of the smile.
    const blink=p.portrait?0:idleBlink(run.mode==='result'?run.elapsed:t)
    const inhale=span(.628,.946,p.scent)
    const lids=Math.max(blink,p.blush,inhale)
    const wink=p.gift>0||p.blooming?0:span(.849,1.014,p.wave)*span(1.258,1.091,p.wave)*home
    this.glance.value.set(home*(.79*gaze.x+.18*Math.sin(t*1.78)-.68*p.scent)+.93*alert+(p.rose?.71:-.71)*p.flourish+.511*p.glance,
      home*(.68*gaze.y-.07+.984*p.scent)-.188*fall-1.42*p.glance+.431*p.flourish,Math.max(lids,wink),lids)
    this.express.value.set(home*(.173+.716*(greet+p.showRing))+.224*fall+.215*p.spill.brace+.326*p.glance+.681*p.gift+.237*p.scent+.705*p.present+(p.fitting?.418+.387*p.air:0),alert)
    this.reaction.update(run.finale,this.glance.value)
    this.boost.value.set(run.mode==='play'&&!run.sky?run.shoeLift:0,t)
  }
}
