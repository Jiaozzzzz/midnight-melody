import {harbourStart,lapLength,zoneLength} from '../route'

// A headlamp carries its beam and colour all the way from the lens to
// the wet rail. lamps = (centre x, leading edge z, half-track, signed power).
export const headlights=`
  uniform vec4 lamps[4];
  vec3 bulbTint(float gap){
    if(gap>.85)return vec3(.555,.789,1.);
    return gap>.76?vec3(1.,.674,.341):vec3(1.,.823,.579);
  }
  float bulbHeight(float gap){
    return gap>.85?.811:gap>.76?.702:.901;
  }
`

// Only the droplets inside a beam catch its colour. The field repeats at
// the exact 24 m stagger of the overhead street lamps in the city meshes.
export const catchlight=headlights+`
  vec3 scatter(vec3 p,float travel){
    float cycle=mod(p.z-travel-sign(p.x)*5.114,24.)-12.;
    vec2 d=vec2(abs(p.x)-3.961,cycle);
    float shaft=max(0.,6.6-p.y);
    float width=.68+shaft*.382;
    float key=exp(-1.48*dot(d,d)/(width*width))*(1.-smoothstep(6.36,6.96,p.y));
    vec3 lit=key*vec3(1.,.719,.415);
    for(int i=0;i<4;i++){
      vec4 pair=lamps[i];
      float z=(p.z-pair.y)*sign(pair.w);
      if(pair.w==0.||z<0.||z>8.)continue;
      vec2 r=vec2(abs(p.x-pair.x)-pair.z,p.y-bulbHeight(pair.z)+.076*z);
      r/=vec2(.29,.194)+vec2(.233,.147)*z;
      float cone=exp(-1.58*dot(r,r))*(1.-smoothstep(1.2,8.,z));
      lit+=bulbTint(pair.z)*(2.15*abs(pair.w)*cone);
    }
    return lit;
  }
`

// In the damp air a headlight is a short, foreshortened fan; a high
// street light is a vertical pool. Project both into one additive batch.
// The depth test keeps vehicles, awnings and Melody in front of the fog.
export const beamVertex=headlights+`
  uniform vec4 progress;
  uniform vec2 districts;
  varying vec2 v;
  varying vec3 tone;
  varying vec2 source;
  void main(){
    float t=progress.x;
    float travel=progress.y;
    int id=gl_InstanceID;
    float hand=mod(float(id),2.)*2.-1.;
    v=vec2(position.x,position.y*.5+.5);
    float along=v.y;
    vec3 p;
    if(id<8){
      vec4 pair=lamps[id/2];
      if(pair.w==0.){gl_Position=vec4(0.,0.,2.,1.);return;}
      float lead=sign(pair.w);
      vec3 start=vec3(pair.x+hand*pair.z,bulbHeight(pair.z),pair.y+lead*.065);
      vec3 ray=normalize(vec3(hand*.057,-.081,lead));
      vec3 eye=cameraPosition-start;
      vec3 across=normalize(cross(ray,eye)+vec3(.00001));
      float len=pair.z>.85?7.447:5.816;
      p=start+ray*(along*len)+across*(v.x*(.215+along*1.18));
      float visible=smoothstep(.37,2.1,length(p-cameraPosition));
      float edge=1.-smoothstep(.76,.995,abs(dot(normalize(eye),ray)));
      tone=bulbTint(pair.z)*abs(pair.w)*(.078+.099*edge)*visible;
      source=vec2(t*.7+pair.x*13.,.0);
    }else{
      float z=mod(travel+hand*5.114+float((id-8)/2)*24.+48.,120.)-60.;
      vec3 start=vec3(hand*3.961,6.596,z);
      vec2 towards=cameraPosition.xz-start.xz;
      vec2 across=normalize(vec2(-towards.y,towards.x)+.0001);
      p=start-vec3(.537*hand,6.517,0.)*along;
      p.xz+=across*(v.x*(.621+along*2.449));
      float d=length(cameraPosition-p);
      float visibility=smoothstep(.69,2.5,d)*(1.-smoothstep(29.,53.,d));
      float district=mod(travel-z+districts.x,${lapLength}.);
      vec3 tint=vec3(1.,.738,.457);
      if(travel>=z){
        if(district>=${harbourStart}.)tint=vec3(.688,.827,1.);
        else if(district>=districts.y&&district<districts.y+${zoneLength}.)tint=vec3(1.,.564,.32);
      }
      tone=tint*.073*visibility;
      source=vec2(t*.412+hand*4.3,1.);
    }
    tone*=1.-smoothstep(3.7,7.,progress.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
export const beamFragment=`
  varying vec2 v;
  varying vec3 tone;
  varying vec2 source;
  void main(){
    float x=v.x;
    float rise=v.y;
    float haze=(1.-smoothstep(.03,1.,rise))/(1.+rise*(2.42+source.y*.973));
    float plume=1.-smoothstep(0.,1.,abs(x));
    float veil=.842+.076*sin(21.*rise+source.x+2.*x)+.061*cos(14.*x-source.x+rise*3.);
    gl_FragColor=vec4(tone*haze*plume*plume*veil,1.);
  }
`

// A second, much closer shutter sample. Evaluate the travel of each drop
// in sensor space, then unproject it into the street to pick up lamp colour.
// This keeps fine lines continuous rather than shimmering at phone resolutions.
export const curtainVertex=catchlight+`
  attribute vec4 phase;
  uniform vec4 progress;
  uniform vec4 frame;
  uniform float rush;
  varying vec2 v;
  varying vec3 tone;
  varying float soft;
  void main(){
    float t=progress.x,s=progress.y;
    float air=progress.w;
    vec2 focal=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    float aspect=focal.y/focal.x;
    float scale=clamp(aspect,.72,1.8);
    float relative=phase.w;
    float fall=.84+.71*relative;
    float f=phase.y+t*fall+s*(.011+relative*.013);
    float cycle=floor(f);
    float age=f-cycle;
    float depth=3.2-2.63*relative;
    float seed=fract(phase.x+cycle*.618034);
    float hand=seed-.5;
    float rushScale=clamp(rush*.045,0.,1.24);
    float wind=-.198+.073*sin(.765*t+phase.x*2.)-.056*cos(.373*t);
    float pitch=1.34;
    float slew=wind*viewMatrix[0][0]-frame.y*.246+hand*rushScale*.9;
    vec2 uv=vec2(hand*1.27+(age-.5)*slew/scale,.667-age*pitch);
    vec2 ndc=2.*uv;
    vec2 point=(ndc+projectionMatrix[2].xy)/focal;
    vec3 pos=cameraPosition+vec3(point,-1.)*depth*mat3(viewMatrix);
    vec4 centre=projectionMatrix*viewMatrix*vec4(frame.x,progress.z+1.2,.0,1.);
    vec2 a=(ndc*centre.w-centre.xy)/focal;
    float protect=smoothstep(.78,1.43,length(a*vec2(1.21,.689)));
    float open=mix(.19,1.,smoothstep(.086,.351,abs(uv.x)));
    float clear=mix(1.,open,frame.z)*protect;
    float fade=smoothstep(.07,.187,age)*(1.-smoothstep(.78,.944,age));
    float caustic=sin(t*6.83+cycle+phase.z*48.);
    float catchSun=pow(max(.0,caustic),6.);
    vec3 silver=mix(vec3(.329,.561,.796),vec3(.842,.695,.576),phase.z);
    vec3 lamp=scatter(pos,s);
    float glint=.645+.21*phase.y+.73*catchSun;
    float gust=.907+.164*sin(.613*t+uv.x*.7);
    tone=(silver*.476+min(lamp,vec3(1.))*.317)*clear*glint*fade*frame.w*gust*(1.-.91*air);
    vec2 dir=normalize(vec2(slew,-pitch));
    soft=smoothstep(.56,1.,relative);
    float exposure=.012+phase.z*.009+relative*.0083+rushScale*.003;
    float width=.00104+.00033*phase.y+.00341*soft;
    v=position.xy;
    vec2 shape=dir*(v.y*exposure)+vec2(dir.y,-dir.x)*v.x*width;
    gl_Position=vec4(ndc+2.*shape/vec2(aspect,1.),-.97,1.);
  }
`
export const curtainFragment=`
  varying vec2 v;
  varying vec3 tone;
  varying float soft;
  void main(){
    float span=1.-abs(v.y);
    float ridge=1.-smoothstep(0.,.865+.135*soft,abs(v.x));
    float bead=1.-smoothstep(.0,.23,abs(v.y-.531));
    float film=span*(.737+v.y*.39)+bead*.365;
    float halo=1.-smoothstep(.0,1.,length(vec2(v.x,(v.y-.52)*3.6)));
    gl_FragColor=vec4(tone*(ridge*film*(1.-soft*.69)+halo*soft*.455),1.);
  }
`
