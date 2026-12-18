import * as T from 'three'
import {printStock} from './print'
import type {Rush} from './ride'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'

const sampling=printStock+`
  uniform sampler2D tDepth;
  uniform vec2 pixel;
  uniform float photoWeight;
  uniform float portrait;
  uniform float focusAt;
  uniform float sprint;
  uniform float height;
  uniform float aspect;
  uniform vec4 player;
  uniform vec4 activity;
  uniform vec3 pulse;
  uniform vec4 impulse;
  float metres(vec2 uv){
    float d=texture2D(tDepth,uv).x;
    return (.067*340.)/(340.-d*(340.-.067));
  }
  vec3 echo(vec2 uv, float behind, vec3 tint){
    float extent=activity.x*behind;
    vec2 src=uv+vec2(extent*player.z/aspect,0.);
    vec2 relative=(src-player.xy)*vec2(aspect,1.)/player.z;
    float ellipse=length(relative*vec2(1.271,.86));
    if(ellipse>1.12)return vec3(0.);
    float delta=abs(metres(src)-player.w);
    float mask=(1.-smoothstep(.45,.95,delta))*(1.-smoothstep(.884,1.12,ellipse));
    vec3 img=texture2D(tDiffuse,src).rgb;
    mask*=smoothstep(-.881,-.246,relative.y);
    return mask*(.172*tint+img*.167);
  }
  float luma(vec3 c){return dot(c,printY);}
  // Resolve only discontinuities. The longer of the two local axes can
  // follow a lash, a tram rail or a shallow brim for several pixels.
  float edgeLuma(vec2 p){return luma(texture2D(tDiffuse,p).rgb);}
  vec3 antialias(vec2 uv,vec3 mid){
    vec2 h=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
    vec3 top=texture2D(tDiffuse,uv+v).rgb,bot=texture2D(tDiffuse,uv-v).rgb;
    vec3 right=texture2D(tDiffuse,uv+h).rgb,left=texture2D(tDiffuse,uv-h).rgb;
    float m=luma(mid),n=luma(top),s=luma(bot),w=luma(left),e=luma(right);
    float lo=min(m,min(min(n,e),min(s,w)));
    float hi=max(m,max(max(n,e),max(s,w)));
    float range=hi-lo;
    if(range<max(.0108,hi*.118))return mid;
    float ne=edgeLuma(uv+h+v),nw=edgeLuma(uv-h+v);
    float se=edgeLuma(uv+h-v),sw=edgeLuma(uv-h-v);
    float acrossY=abs(2.*w-nw-sw)+2.*abs(2.*m-n-s)+abs(2.*e-ne-se);
    float acrossX=abs(2.*n-nw-ne)+2.*abs(2.*m-w-e)+abs(2.*s-sw-se);
    bool alongX=acrossY>=acrossX;
    bool positive=abs(m-(alongX?n:e))>=abs(m-(alongX?s:w));
    vec3 other=alongX?(positive?top:bot):(positive?right:left);
    vec2 tangent=alongX?h:v;
    vec2 line=uv+(alongX?v:h)*(positive?.5:-.5);
    float farSide=luma(other);
    float mean=(m+farSide)*.5;
    float threshold=.222*abs(m-farSide);
    // Stop on either side at the end of this step, not the next stripe.
    float a1=edgeLuma(line-tangent)-mean,a2=edgeLuma(line+tangent)-mean;
    float d1=1.,d2=1.;
    for(int i=0;i<3;i++){
      bool f1=abs(a1)<threshold,f2=abs(a2)<threshold;
      if(!f1&&!f2)break;
      float stepLen=float(i+1);
      if(f1){d1+=stepLen;a1=edgeLuma(line-tangent*d1)-mean;}
      if(f2){d2+=stepLen;a2=edgeLuma(line+tangent*d2)-mean;}
    }
    float coverage=.5-min(d1,d2)/(d1+d2);
    if((d1<d2?a1:a2)*(m-mean)>=0.)coverage=0.;
    float fine=abs((2.*(n+e+s+w)+ne+nw+se+sw)/12.-m)/range;
    fine=smoothstep(.035,1.,fine);
    float weight=max(coverage,.47*fine*fine);
    // Bound the influence of bright linear lights before the print curve.
    float gain=clamp((m+.27)/(farSide+.27),.08,12.);
    return mix(mid,other,weight*gain/mix(1.,gain,weight));
  }
  // Integrate the peripheral street lights along the direction of travel.
  // Exclude the in-focus rider, including the tail that extends toward us.
  vec3 acceleration(vec2 uv,vec3 c,float d){
    float force=impulse.x;
    vec2 apex=vec2(.5-.069*activity.x,mix(.65,.56,impulse.z));
    vec2 dir=uv-apex;
    vec2 physical=(uv-player.xy)*vec2(aspect,1.)/max(player.z,.00001);
    float wing=impulse.z;
    float size=length(physical*mix(vec2(.99,.642),vec2(.598,.578),wing));
    float protect=(1.-smoothstep(.825,1.343,size))*
      (1.-smoothstep(1.02,1.832,abs(d-player.w+wing*.44)));
    float extent=length(dir*vec2(.98,.87));
    float mask=smoothstep(.093,.518,extent)*(1.-protect);
    if(mask*force<.009)return c;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec2 smear=dir*mask*(.157*force+.041*impulse.y);
    vec3 trail=c;
    float total=1.;
    float f,weight;
    vec3 light;
    #pragma unroll_loop_start
    for ( int i = 0; i < 9; i ++ ) {
      f=(float(UNROLLED_LOOP_INDEX)+jitter)*.111111;
      light=texture2D(tDiffuse,uv-smear*f).rgb;
      weight=(1.-.46*f)*clamp(.96/(.657+luma(light)),.114,1.);
      total+=weight;
      trail+=weight*light;
    }
    #pragma unroll_loop_end
    c=mix(c,trail/total,smoothstep(0.,.919,mask*force)*.993);
    // Reflected points stretch into translucent warm or sea-glass rays.
    // Quantise the angle, not the radius: streaks never cross the horizon.
    float theta=atan(dir.y,dir.x)*19.75;
    float id=floor(theta);
    float seed=fract(sin(id*14.37)*747.64);
    float needle=abs(fract(theta)-.5);
    float ray=1.-smoothstep(.0,.044+.141*seed,needle);
    float reach=fract(seed*9.11-impulse.w*1.891+extent*1.6);
    ray*=smoothstep(.0,.451,reach)*(1.-smoothstep(.67,.93,reach));
    vec3 glass=mix(vec3(1.,.473,.106),vec3(.064,.867,.943),wing);
    c+=glass*mask*mask*(.035+.068*impulse.y+.149*ray*seed)*force;
    return c;
  }
  vec3 sampleFrame(vec2 uv){
    vec3 color=texture2D(tDiffuse,uv).rgb;
    float d=metres(uv);
    float coc=portrait*smoothstep(focusAt+1.08,focusAt+6.7,d);
    // Keep the stopping tram's headlights out of the portrait. Reuse
    // the current depth and defocus pass; neither a mask nor a new target.
    float stage=activity.w*smoothstep(-.491,-.041,d-player.w);
    coc=max(coc,.843*stage);
    if(coc>.04){
      vec2 delta=pixel*coc*height*.0042;
      vec2 r=vec2(0.,1.);
      float total=1.;
      vec3 sum=color;
      for(int i=0;i<14;i++){
        r=mat2(-.73737,.67549,-.67549,-.73737)*r;
        vec2 location=uv+delta*r*sqrt((float(i)+.5)/14.);
        vec3 sampleColor=texture2D(tDiffuse,location).rgb;
        float weight=1.+min(luma(sampleColor),2.)*1.45;
        sum+=sampleColor*weight;
        total+=weight;
      }
      color=sum/total;
    }else if(photoWeight==0.)color=antialias(uv,color);
    vec2 outwards=uv-vec2(.5,.65);
    float speed=smoothstep(.16,.53,length(outwards))*sprint;
    if(impulse.x>.038){
      color=acceleration(uv,color,d);
    }else if(speed>.01){
      vec2 shift=outwards*.023*speed;
      vec3 pull=texture2D(tDiffuse,uv-shift).rgb+texture2D(tDiffuse,uv-shift*.54).rgb;
      color=mix(color,pull*.5,speed*.54);
    }
    float lean=abs(activity.x);
    if(lean>.055&&d>player.w+.19){
      vec3 traces=echo(uv,.517,vec3(.078,1.266,1.67))+
        .68*echo(uv,1.051,vec3(1.69,.151,.51));
      color+=traces*min(lean,1.)*.805*smoothstep(player.w+.19,player.w+.951,d);
    }
    float edge=dot(uv-.5,uv-.5);
    float haze=smoothstep(16.,71.,d)*(1.-smoothstep(92.,181.,d));
    float street=1.-smoothstep(.699,.968,uv.y);
    vec3 mottle=mix(vec3(.02,.014,.017),vec3(.008,.023,.031),uv.x);
    color+=haze*street*mottle*(1.-activity.y);
    color+=pulse*(.031+edge*1.36);
    vec2 delta=(uv-.5)*vec2(aspect,1.);
    color+=vec3(.47,.056,.132)*activity.z*smoothstep(.37,.961,length(delta))*.26;
    color*=1.-vignette*edge;
    color*=1.-.24*coc;
    color*=mix(vec3(1.),vec3(.894,.862,.89),coc);
    if(stage>.001){
      // A soft shoulder rather than hard clipping for the high beams
      // half a metre behind the cap. The pavement stays in focus.
      vec3 soft=color/(1.+1.635*color);
      color=mix(color,soft*vec3(.69,.794,.952)+vec3(.014,.01,.028),stage);
    }
    return color;
  }
`
export class Lens extends OutputPass {
  private uniformsFx={
    tDepth:{value:null as T.DepthTexture|null},pixel:{value:new T.Vector2()},portrait:{value:0},
    photoWeight:{value:0},impulse:{value:new T.Vector4()},
    player:{value:new T.Vector4(0,0,1,0)},activity:{value:new T.Vector4()},pulse:{value:new T.Color(0)},
    focusAt:{value:3},sprint:{value:0},height:{value:900},aspect:{value:1}
  }
  constructor(){
    super()
    Object.assign(this.uniforms,this.uniformsFx)
    this.material.fragmentShader=this.material.fragmentShader
      .replace('varying vec2 vUv;', 'varying vec2 vUv;\n'+sampling)
      .replace('gl_FragColor = texture2D( tDiffuse, vUv );','gl_FragColor=vec4(sampleFrame(vUv),photoWeight>0.?photoWeight:1.);')
      .replace('// color space',`
        gl_FragColor.rgb=printNight(gl_FragColor.rgb);
      `)
  }
  // Sample 1 fills the photograph. Each following exposure contributes
  // 1/n of the new print, leaving its alpha opaque. Zero resumes live AA.
  set photoSample(n:number){
    this.material.transparent=n>0
    this.uniformsFx.photoWeight.value=n>0?1/n:0
  }
  motion(rush:Rush,time:number,stage=0){
    this.uniformsFx.activity.value.w=stage
    this.uniformsFx.impulse.value.set(rush.surge*(1-.758*rush.crest),rush.hit,rush.air?1:0,time)
  }
  private center=new T.Vector3()
  get framing(){return this.uniformsFx.player.value}
  subject(camera:T.PerspectiveCamera,x:number,y:number,lean:number,flight:number,warning:number,flash:T.Color){
    const u=this.uniformsFx
    const p=this.center.set(x,y,0).applyMatrix4(camera.matrixWorldInverse)
    const depth=Math.max(.08,-p.z)
    const heightPerMeter=.5*camera.projectionMatrix.elements[5]/depth
    p.applyMatrix4(camera.projectionMatrix)
    u.player.value.set(.5+p.x*.5,.5+p.y*.5,heightPerMeter,depth)
    u.activity.value.set(lean,flight,warning,0)
    u.pulse.value.copy(flash)
    return depth
  }
  update(buffer:T.WebGLRenderTarget,portrait:number,focusAt:number,sprint:number){
    const u=this.uniformsFx
    u.tDepth.value=buffer.depthTexture
    u.portrait.value=portrait
    u.focusAt.value=focusAt
    u.sprint.value=sprint
    u.pixel.value.set(1/buffer.width,1/buffer.height)
    u.height.value=buffer.height
    u.aspect.value=buffer.width/buffer.height
  }
}
