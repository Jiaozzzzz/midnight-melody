import * as T from 'three'
import { random } from '../math'
import { mesh } from './model'
import {headlights} from './mist'
import {blockLength,blocksPerZone,harbourStart,lapLength} from '../route'
import {junctions} from './addresses'

// A constant bit for each signal pair. No road decal meshes, texture
// lookups or per-frame uploads. The mask repeats at district boundaries.
const zebraMask=junctions.reduce((mask,i)=>mask|(1<<i),0)

function grit(){
  const n=256,data=new Uint8Array(n*n*4),rng=random(614)
  for(let i=0;i<data.length;i++)data[i]=rng()*255
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.generateMipmaps=true
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}
const vert=`
  uniform mat4 reflected;
  varying vec4 mirror;
  varying vec3 pos;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    pos=p.xyz;
    mirror=reflected*p;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
const frag=headlights+`
  uniform sampler2D source;
  uniform sampler2D grit;
  uniform float travel;
  uniform float time;
  uniform float wet;
  varying vec4 mirror;
  varying vec3 pos;
  float strip(float x,float center,float w){ float aa = max(.001,fwidth(x)*.68);return 1.-smoothstep(w-aa,w+aa,abs(x-center)); }
  void main(){
    vec2 p=vec2(pos.x,pos.z-travel);
    float ax=abs(p.x);
    vec4 dirt=texture2D(grit,p*.21);
    float patchy=texture2D(grit,p*.004).x*.49+texture2D(grit,p*.017).y*.33+texture2D(grit,p*.061).w*.18;
    float puddle=smoothstep(.41,.69,patchy);
    float rough=mix(1.,.15,puddle);
    vec2 grain=texture2D(grit,p*vec2(.033,.28)).xy-.5;
    vec2 streak=texture2D(grit,p*vec2(.008,.049)+vec2(0.,.001*time)).rg-.5;
    float d=distance(cameraPosition,pos);
    vec2 shift=(grain*.15+streak*.064+(dirt.xz-.5)*.046)*vec2(.27,1.);
    vec2 uv=mirror.xy/mirror.w*.5+.5;
    uv+=shift*(.19+rough)*clamp(4./d,.16,1.);
    float ring=0.;
    if(d<16.){
      vec2 cell=p*1.386;
      vec4 seed=texture2D(grit,(floor(cell)+.5)/256.);
      float age=fract(time*(.334+seed.x*.623)+seed.y);
      vec2 local=fract(cell)-.5-.439*(seed.zw-.5);
      // The impact throws a small second wave. Let the wet patches catch
      // only parts of the rim instead of drawing identical blue circles.
      float radius=length(local)+.0062*(dirt.w-.5);
      float wave=radius-sqrt(age)*.344;
      float rim=1.-smoothstep(.003,.027,abs(wave));
      float edge=1.-smoothstep(.0,.017,abs(wave+.047));
      float splash=1.-smoothstep(.014,.046,radius);
      float force=puddle*(1.-smoothstep(6.,15.,d));
      float dissipate=1.-smoothstep(.033,.629,age);
      float skim=.23+.77*smoothstep(.061,.57,.1+local.y*3.41+.28*dirt.w);
      ring=force*((rim+.375*edge)*skim*dissipate+splash*(1.-smoothstep(.0,.114,age)));
      uv+=local*ring*.21;
    }
    vec3 direct=texture2D(source,uv).rgb;
    vec3 spec=texture2D(source,uv+vec2(0.,.014)*rough).rgb + texture2D(source,uv-vec2(0.,.013)*rough).rgb;
    spec=spec*.265+direct*.47;
    spec=mix(spec,vec3(dot(spec,vec3(.23,.67,.1))),.12);
    float haze=1.-exp(-d*d*.00029);
    float block=floor(-p.y/${blockLength}.);
    int local=int(mod(block,${blocksPerZone}.));
    float signal=float((${zebraMask} >> local) & 1);
    float gap=abs(p.y+(block+.5)*${blockLength}.);
    float zebra=(1.-smoothstep(2.49,2.51,gap))*strip(fract(gap*1.2),.5,.215);
    float crossing=strip(gap,2.75,.069);
    float line=strip(abs(ax-4.715),.115,.052);
    float dashed=strip(ax,1.524,.042)*(1.-smoothstep(.48,.5,fract(p.y/5.5)));
    float paint=max(line,signal*max(crossing,zebra*step(ax,4.45)));
    vec3 base=vec3(.022,.029,.034)*(.61+.58*dirt.x+.28*patchy);
    // The two warm gradients travel with the actual lamp posts. Leave
    // the space between them in shadow instead of tinting the whole road.
    vec2 stripLight=vec2(p.x-3.94,mod(p.y-5.114,24.)-12.);
    vec2 curbLight=vec2(p.x+3.94,mod(p.y+5.114,24.)-12.);
    float pools=exp(-.084*dot(stripLight,stripLight))+exp(-.084*dot(curbLight,curbLight));
    base+=vec3(.123,.074,.038)*pools*(.37+.48*dirt.x);
    base*=1.-.143*puddle;
    vec3 headlight=vec3(0.);
    vec3 runner=vec3(0.);
    for(int i=0;i<4;i++){
      vec4 pair=lamps[i];
      float dz=(pos.z-pair.y)*sign(pair.w);
      if(dz<-.2||dz>9.7||pair.w==.0)continue;
      float dx=abs(pos.x-pair.x)-pair.z;
      float beam=dx/max(.163,.263+.187*dz);
      float halo=1.-smoothstep(.68,8.13,dz);
      float lineLight=exp(-beam*beam*2.);
      float crossFade=smoothstep(-.2,.91,dz);
      vec3 beamTint=bulbTint(pair.z)*abs(pair.w)*halo*crossFade;
      headlight+=beamTint*(lineLight+.29*exp(-.31*beam*beam));
      float core=dx/(.152+.055*dz);
      runner+=beamTint*exp(-core*core);
    }
    base+=.286*headlight*(.44+.537*dirt.x);
    // Tiny aggregate in the tarmac breaks up the line of light.
    float ripple=fract(p.y*32.7+.53*dirt.z);
    spec+=headlight*.153*ripple;
    spec+=runner*(.074+.335*puddle)*smoothstep(.12,.63,dirt.z);
    base+=vec3(.026,.014,.006)*pools*(1.-rough*.5);
    base=mix(base,vec3(.747,.407,.066)*(.44+.49*dirt.b),paint*.465);
    base=mix(base,vec3(.291,.321,.351),dashed*.57);
    float rail=abs(mod(p.x+1.525,3.05)-1.525);
    float r=strip(rail,.731,.077)*step(ax,4.288);
    float groove=strip(rail,.731,.112)*step(ax,4.288);
    float bright=strip(rail,.766,.019)*step(ax,4.288);
    base=mix(base,vec3(.002,.005,.013),groove);
    base=mix(base,vec3(.112,.132,.163)*(.7+.52*patchy),r);
    base+=vec3(.132,.146,.153)*bright;
    float shade=1.-smoothstep(3.5,5.6,ax)*.61;
    float fres=pow(1.-max(0.,normalize(cameraPosition-pos).y),2.);
    vec3 color=base*shade + spec*wet*(.055+.128*fres+.111*puddle+.191*r)*(.449+.598*dirt.y)*(.92-.43*paint);
    color+=vec3(.019,.008,.01)*(1.-smoothstep(.1,3.6,d));
    color+=runner*r*(.114+.311*bright)*(.68+.41*dirt.r);
    vec3 silver=mix(vec3(.076,.142,.209),vec3(.224,.147,.082),min(1.,pools));
    color+=(silver+.25*headlight)*ring;
    color=mix(color,vec3(.022,.037,.059),haze);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const walkFrag=`
  uniform sampler2D source;
  uniform sampler2D grit;
  uniform float travel;
  uniform float shore;
  varying vec4 mirror;
  varying vec3 pos;
  float grad(float x,float center,float w){
    float aa=clamp(fwidth(x)*.64,.001,.072);return 1.-smoothstep(w-aa,w+aa,abs(x-center));
  }
  void main(){
    vec2 p=vec2(abs(pos.x)-5.1,pos.z-travel);
    float d=distance(cameraPosition,pos);
    float edge=step(0.,pos.x);
    // Keep the arcade tiled all the way to the recessed market doors.
    // Along the open promenade it stops at the actual harbour railing.
    float district=p.y>0.?0.:mod(shore-p.y,${lapLength}.);
    if(edge>.5&&district>=${harbourStart}.&&p.x>3.915)discard;
    vec4 tiny=texture2D(grit,p*.074);
    vec4 large=texture2D(grit,p*.011);
    vec2 uv=p*vec2(3.92,2.21);
    uv.y+=step(.5,fract(uv.x*.5))*.5;
    vec2 block=floor(uv);
    vec2 c=fract(uv)-.5;
    vec4 tile=texture2D(grit,(block+.5+edge*71.)/256.);
    vec3 brick=mix(vec3(.067,.05,.051),vec3(.045,.054,.059),tile.g);
    vec2 lines=smoothstep(vec2(.389,.436),vec2(.484,.511),abs(c));
    float seam=max(lines.x,lines.y);
    float grain=clamp(1.36-d*.068,.0,1.);
    vec3 stone=brick*(.61+.56*tile.y+.19*tiny.z)*(1.-.633*seam*grain);
    stone+=vec3(.091,.061,.062)*grad(c.y,-.446,.027)*grain;
    float access=grad(p.x,1.131,.17);
    float spots=length(fract(p*18.3)-.5);
    float tactile=step(.08,fract(3.131*p.y))*(.42+.26*smoothstep(.15,.312,spots));
    vec3 yellow=vec3(.372,.184,.044)*tactile;
    stone=mix(stone,yellow,access*.79);
    vec2 lid=vec2(p.x-.482,mod(p.y+edge*3.147,6.)-.66);
    float drain=grad(lid.x,0.,.154)*grad(lid.y,0.,.372);
    float grate=grad(lid.x,0.,.106)*grad(lid.y,0.,.34)*grad(fract(lid.y*12.),.5,.274);
    stone=mix(stone,vec3(.06,.07,.097)*(1.-.93*grate),drain);
    vec2 coord=mirror.xy/mirror.w*.5+.5;
    vec2 smear=vec2(.052,.131)*(tiny.xy-.5)+.063*(tile.rg-.5);
    vec3 refl=texture2D(source,coord+smear*clamp(4./d,.22,1.)).rgb;
    float fresnel=pow(1.-max(.0,normalize(cameraPosition-pos).y),2.);
    float sheen=(.21+.43*large.z+.29*tiny.x+.09*tile.x)*(1.-.41*seam*grain);
    float bay=smoothstep(${harbourStart-2}.,${harbourStart+4}.,district)*edge;
    float pool=1.-smoothstep(.11,3.44,abs(mod(p.y+4.,8.)-4.));
    vec3 tint=mix(vec3(.092,.049,.026),vec3(.019,.063,.084),bay);
    vec3 neon=(.16+pool*.89)*tint*smoothstep(.632,3.231,p.x)*(.42+.54*large.y);
    stone+=neon;
    stone+=refl*(.041+.081*fresnel)*sheen;
    stone*=.56+.45*smoothstep(.159,.672,p.x);
    stone*=1.-.67*smoothstep(2.81,4.113,p.x);
    gl_FragColor=vec4(mix(stone,vec3(.022,.037,.059),1.-exp(-d*d*.00029)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const waterFrag=`
  uniform sampler2D source;
  uniform sampler2D grit;
  uniform float travel;
  uniform float time;
  varying vec4 mirror;
  varying vec3 pos;
  void main(){
    vec2 p=vec2(pos.x,pos.z-travel);
    float t=time*.27;
    float d=distance(pos,cameraPosition);
    vec2 ripples=texture2D(grit,p*vec2(.015,.086)+vec2(.012*t,.022*t)).xy;
    vec2 rough=texture2D(grit,p*vec2(.034,.118)-vec2(-.026*t,.015*t)).zw;
    vec2 broad=texture2D(grit,p*vec2(.002,.013)+vec2(-.005*t,.004*t)).xy;
    vec2 wander=(ripples-.5)*.36+(rough-.5)*.38+(broad-.5)*.26;
    vec2 uv=mirror.xy/mirror.w*.5+.5;
    vec2 n=wander*vec2(.051,.28)*clamp(19./d,.24,.93);
    vec3 col=texture2D(source,uv+n).rgb;
    vec3 longLight=texture2D(source,uv+n*.61+vec2(0.,.044)).rgb;
    vec3 tint=mix(vec3(.006,.016,.061),vec3(.019,.068,.137),broad.x*.56);
    float chop=(.28+rough.x*.81+smoothstep(.65,.99,ripples.y)*.43);
    col=tint+mix(col,longLight,.3)*chop*.91;
    col+=vec3(.154,.147,.239)*smoothstep(.61,.92,ripples.y)*broad.x*.22;
    col=mix(col,vec3(.05,.076,.179),smoothstep(89.,181.,d));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export class RainStreet {
  private target=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType})
  private reflected=new T.PerspectiveCamera()
  private params={
    source:{value:this.target.texture},grit:{value:grit()},reflected:{value:new T.Matrix4()},
    time:{value:0},travel:{value:0},shore:{value:0},wet:{value:1},lamps:{value:[] as T.Vector4[]}
  }
  private road:T.Mesh
  private water:T.Mesh
  private paving=new T.Group()
  constructor(scene:T.Scene){
    const mat=new T.ShaderMaterial({uniforms:this.params,vertexShader:vert,fragmentShader:frag})
    this.road=mesh(scene,new T.PlaneGeometry(10.24,306),mat)
    this.road.rotation.x=-Math.PI/2
    this.road.name='雨後軌道'
    this.road.renderOrder=3
    const walk=new T.PlaneGeometry(5.262,306)
    const paving=new T.ShaderMaterial({uniforms:this.params,vertexShader:vert,fragmentShader:walkFrag})
    for(const s of [-1,1])mesh(this.paving,walk,paving,s*7.827,.106,0).rotation.x=-Math.PI*.5
    for(const o of this.paving.children)o.renderOrder=3
    scene.add(this.paving)
    this.water=mesh(scene,new T.PlaneGeometry(190,361),new T.ShaderMaterial({uniforms:this.params,vertexShader:vert,fragmentShader:waterFrag}),100,-.118,-11)
    this.water.rotation.x=-Math.PI/2
    this.water.name='維港潮汐'
    this.water.renderOrder=4
  }
  size(w:number,h:number,q:number){
    this.target.setSize(Math.round(w*q),Math.round(h*q))
  }
  update(t:number,s:number,lamps:T.Vector4[],shore=0) {
    this.params.lamps.value=lamps
    this.params.shore.value=shore
    this.params.time.value=t
    // Preserve the preceding waterfront when the texture clock wraps.
    this.params.travel.value=s<lapLength?s:lapLength+(s-lapLength)%10800
  }
  reflect(gl:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera){
    const c=this.reflected
    cam.updateMatrixWorld()
    c.projectionMatrix.copy(cam.projectionMatrix)
    c.position.copy(cam.position)
    c.position.y*=-1
    c.quaternion.set(-cam.quaternion.x,cam.quaternion.y,-cam.quaternion.z,cam.quaternion.w)
    c.updateMatrixWorld()
    this.params.reflected.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    // Every surface sampling this view is above the mirror camera. Find
    // the lower end of its horizon, including roll and the phone's lens
    // shift. The sea can pull a sample down by .14; the larger near-road
    // splashes are above that band when the camera is this high.
    const a=c.matrixWorld.elements,p=c.projectionMatrix.elements
    const {width,height}=this.target
    let cut=0
    if(cam.position.y*p[5]>3.7&&a[5]>.6){
      const lateral=(Math.abs(a[1])+a[1]*p[8])/p[0]
      const horizon=.5+.5*((a[9]-lateral)*p[5]/a[5]-p[9])
      cut=Math.floor((horizon-.14)*height)-2
    }
    this.target.scissorTest=cut>0&&cut<height
    if(this.target.scissorTest)this.target.scissor.set(0,cut,width,height-cut)
    this.road.visible=this.water.visible=this.paving.visible=false
    gl.setRenderTarget(this.target)
    gl.render(scene,c)
    gl.setRenderTarget(null)
    this.road.visible=this.water.visible=this.paving.visible=true
  }
}

// The street seen behind the title and in the film keeps its full moon.
// Each departure instead gets one sky for the whole night. The last
// component cools or warms both the high clouds and the light on the disc.
const nights=[
  new T.Vector4(-.216,.226,.15,0),
  new T.Vector4(-.163,.197,.15,0),
  new T.Vector4(.169,.193,-.069,-.73),
  new T.Vector4(-.178,.192,.041,.89),
  new T.Vector4(.17,.214,-.15,.51)
]
export class Sky {
  private mat=new T.ShaderMaterial({
    uniforms:{time:{value:0},noiseMap:{value:grit()},night:{value:nights[0]}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`
      uniform float time;
      uniform sampler2D noiseMap;
      uniform vec4 night;
      varying vec3 dir;
      float wind(vec2 uv){
        return texture2D(noiseMap,uv).r*.56+texture2D(noiseMap,uv*2.26).b*.28+texture2D(noiseMap,uv*6.11).g*.16;
      }
      void main(){
        vec3 p=normalize(dir);
        float h=max(-.17,p.y);
        vec3 base=vec3(.019,.046,.091);
        vec3 col=mix(vec3(.116,.069,.086),base,smoothstep(-.09,.205,h));
        col=mix(col,vec3(.003,.009,.033),smoothstep(.084,.54,h));
        float blue=max(0.,night.w),pink=max(0.,-night.w);
        vec3 moon=normalize(vec3(night.xy,-1.));
        float a=distance(p,moon);
        vec2 uv=vec2(atan(p.x,-p.z),p.y);
        // Cylindrical daylight wraps at +/-pi. Transition onto the
        // horizontal direction vector on the back half to hide the seam.
        float wrap=mix(uv.x,p.x,smoothstep(1.52,3.12,abs(uv.x)));
        vec2 cloudP=vec2(wrap*.018,p.y*.104)-vec2(time*.00014,night.w*.138);
        float mist=wind(cloudP)*.54+wind(cloudP*2.11)*.23+wind(cloudP*.19)*.23;
        float cloud=smoothstep(.449,.83,mist)*(1.-smoothstep(.45,.93,h));
        col+=cloud*(vec3(.039,.039,.063)+pink*vec3(.106,.01,.035)+blue*vec3(.003,.032,.079));
        vec2 stars=uv*vec2(116.,102.);
        vec4 sprinkle=texture2D(noiseMap,(floor(stars)+.5)/256.);
        float spark=1.-smoothstep(.008,.141,distance(fract(stars),vec2(.5)));
        spark*=step(.978,sprinkle.x)*smoothstep(.1,.26,h);
        col+=vec3(.52,.65,1.)*spark*(.65+.34*sin(time*1.53+sprinkle.y*57.));
        float face=smoothstep(.055,.057,distance(p.xy,moon.xy+vec2(night.z,.006)));
        float disc=1.-smoothstep(.0551,.0566,a);
        vec3 halo=mix(vec3(1.,.46,.287),vec3(.22,.53,.99),blue);
        halo=mix(halo,vec3(1.,.218,.326),pink);
        col+=halo*exp(-a*14.32)*(1.-.84*disc*(1.-face));
        float maria=wind((p.xy-moon.xy)*.21);
        vec3 pearl=mix(vec3(1.74,1.248,.735),vec3(.759,1.328,2.1),blue);
        col+=disc*pearl*(.764+.41*maria)*face;
        float ridge=wind(vec2(wrap*.026,.72))*.21+wind(vec2(wrap*.077,.93))*.061;
        col=mix(col,vec3(.044,.059,.071)+h*.042,1.-smoothstep(ridge-.018,ridge-.011,h));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  constructor(scene:T.Scene){
    const sky=mesh(scene,new T.SphereGeometry(328,32,16),this.mat)
    sky.frustumCulled=false
    sky.renderOrder=9
  }
  update(time:number,seed:number){
    this.mat.uniforms.time.value=time
    this.mat.uniforms.night.value=nights[seed?1+((seed>>>14)&3):0]
  }
}
