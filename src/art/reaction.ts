import * as T from 'three'
import {coda} from '../coda'
import {span} from '../math'
import reactions from '../assets/encore-expression.webp'

const artwork=new T.TextureLoader().loadAsync(reactions).then(map=>{
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
})

export class Reaction {
  readonly map=artwork
  readonly cue={value:new T.Vector4()}

  update(t:number,eyes:T.Vector4){
    const v=this.cue.value
    const rise=t-coda.wake
    const power=span(.048,.223,t)*span(1.199,.946,rise)
    if(!power){v.x=0;return}

    // Swap the drawing while the lids are fully closed. Open the inner
    // eye first, then steal a look at the conductor before looking back.
    const flinch=t-coda.sit
    const close=span(-.225,-.066,flinch)*span(.268,.087,flinch)
    const wake=span(-.129,-.012,rise)*span(.257,.096,rise)
    const flick=span(2.633,2.714,t)*span(2.856,2.744,t)
    const blink=span(.864,.951,rise)*span(1.132,.986,rise)
    const peek=rise>0
    const dizzy=flinch>0&&!peek
    const twist=.68*Math.sin(8.27*flinch)+.25*Math.sin(13.83*flinch)
    v.set(power,peek?2:dizzy?1:0,Math.max(close,wake),peek?span(0,.092,rise):twist)
    const lids=Math.max(close,flick,blink)
    eyes.z=Math.max(lids,wake)
    eyes.w=Math.max(lids,peek?span(.284,.115,rise):wake)
  }
}

// The four drawings are not replacements for the head texture. Keep the
// sculpt's nose, blush, jaw and temples. Register the sockets and lips
// independently in the same unskinned space as the original 960px plates.
export const reactionGLSL=`
uniform sampler2D reactionMap;
uniform vec4 reaction;
vec3 swatch(vec2 quadrant,vec2 p) {
  vec2 uv=(quadrant+clamp(p,vec2(1.),vec2(626.))/627.)*.5;
  return texture2D(reactionMap,vec2(uv.x,1.-uv.y),-.39).rgb;
}
vec3 act(vec3 base,vec2 q,float lid) {
  bool dizzy=reaction.y==1., peek=reaction.y==2.;
  vec2 cell=vec2(peek?1.:0.,reaction.y>0.?1.:0.);
  float pinch=reaction.z;
  float rest=peek?1.-reaction.x:0.;
  float x=abs(q.x), y=q.y;
  vec3 ink=base;
  float matte=0.;
  if(y< -110.) {
    // Close the actual aperture before changing drawings. The corners
    // move separately from the jaw so the smile never doubles up.
    float centre=184.;
    #ifdef ROSE
      centre=191.;
    #endif
    float high=peek?458.:dizzy?457.:482.;
    float press=dizzy?0.:max(pinch,rest);
    float lift=rest*(3.+.0016*q.x*q.x);
    vec2 p=vec2(peek?326.:313.5,high);
    float stretch=peek?1.363:dizzy?.802:.955;
    p+=vec2(((peek?.743:.689)-.156*rest)*q.x,-(y+centre-lift)*stretch/(1.-press*.814));
    if(peek)p.y-=.11*q.x;
    p.y=clamp(p.y,peek?411.:419.,peek?507.:544.);
    ink=swatch(cell,p);
    vec3 pout=swatch(vec2(1.,0.),vec2(313.5+.667*q.x,457.-(y+centre)*.716));
    ink=mix(ink,pout,smoothstep(.49,.89,pinch));
    matte=(1.-smoothstep(91.,131.,x))*(1.-smoothstep(44.,72.,abs(y+centre)));
  } else if(!peek||reaction.w<.999) {
    // Keep the recovery smile. Return to the actual costume's gaze
    // under a blink rather than holding a caricatured wink.
    vec2 p=vec2(313.5+.693*q.x,clamp(328.-.751*y-.069*min(y,0.),44.,384.));
    vec2 sampleAt=p;
    if(dizzy) {
      // Only the painted honey spirals roll; the limbal rim, highlights
      // and lashes stay in the moving head's own frame of reference.
      vec2 d=p-vec2(q.x<0.?195.:445.,320.);
      float a=reaction.w*(1.-smoothstep(32.,54.,length(d)));
      sampleAt+=mat2(cos(a),sin(a),-sin(a),cos(a))*d-d;
    }
    float u=abs(p.x-313.5);
    // Follow each arched lash down to its own crease. A moving skin cap
    // covers (rather than shrinking) the iris; the lower cheek rises too.
    float d=clamp((u-160.)/95.,-1.18,1.06);
    float crease=303.+42.*d*d-8.*d;
    float top=226.+56.*d*d-15.*d+(dizzy?(q.x<0.?5.:12.):0.);
    float bottom=374.-54.*d*d;
    float arch=mix(top,crease,lid);
    // Keep the corners raised halfway through the blink, not a straight cut.
    float lower=mix(bottom,crease-14.,lid)-5.*smoothstep(.48,.8,lid)-80.*lid*(1.-lid)*d*d;
    vec3 opened=swatch(cell,sampleAt);
    vec3 upper=swatch(vec2(1.,0.),vec2(p.x,clamp(p.y+crease-arch,256.,384.)));
    vec3 cheek=swatch(vec2(1.,0.),vec2(p.x,max(p.y,362.)));
    float edge=smoothstep(56.,84.,u)*(1.-smoothstep(216.,245.,u));
    float gap=smoothstep(arch+5.,arch+11.,p.y)*(1.-smoothstep(lower-3.,lower+2.,p.y));
    vec3 shutter=mix(upper,cheek,smoothstep(arch+16.,arch+35.,p.y));
    ink=mix(opened,shutter,smoothstep(.018,.185,lid)*(1.-edge*gap));
    float lift=smoothstep(.046,.286,lid)*(1.-smoothstep(.54,.749,lid));
    float rim=1.-smoothstep(.4,3.1+fwidth(lower),abs(p.y-lower));
    ink=mix(ink,vec3(.182,.037,.02),rim*edge*lift*.63);
    // The eyebrows travel considerably further than the eyelids. Transfer
    // each stroke to the same centreline before blending its two drawings.
    if(p.y<268.) {
      float v=clamp((u-120.)/80.,-.97,1.08);
      float a=142.+8.*v+23.*v*v,b=219.-7.*v;
      if(dizzy)a=q.x<0.?158.+36.*v:209.+7.*v-6.*v*v;
      float goal=mix(mix(a,b,pinch),163.-11.*v+21.*v*v,peek?reaction.w:0.);
      float dy=p.y-goal;
      float seam=dizzy&&q.x>0.?9.:21.;
      vec3 from=swatch(cell,vec2(p.x,min(a+dy,a+seam)));
      vec3 to=swatch(vec2(1.,0.),vec2(p.x,min(b+dy,b+27.)));
      ink=mix(ink,mix(from,to,pinch),1.-smoothstep(seam-3.,seam+12.,dy));
    }
    matte=smoothstep(55.,91.,x)*(1.-smoothstep(323.,364.,x))*
      smoothstep(-86.,-55.,y)*(1.-smoothstep(266.,307.,y));
    if(peek)matte*=1.-smoothstep(.54,.997,reaction.w);
  }
  float skin=smoothstep(.37,.9,ink.r)*smoothstep(.13,.29,ink.g);
  #ifdef ROSE
    ink+=skin*vec3(.009,.042,.033);
  #else
    ink+=skin*vec3(.008,.014,.009);
  #endif
  return mix(base,ink,matte*reaction.x);
}
`
