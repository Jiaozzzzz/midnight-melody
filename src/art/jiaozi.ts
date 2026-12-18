import * as T from 'three'
import portrait from '../assets/jiaozi.webp'
import {span,TAU} from '../math'
import {canvas,mesh,patch,texture} from './model'

// Outline points match the miniature character drawing.
// Loft closed cross sections between the two tips: an actual rounded
// volume with two curled ears, not a quad that turns to face the camera.
const shell=[
  [44,581],[49,557],[65,522],[91,513],[119,529],[154,543],[185,536],
  [206,504],[236,463],[284,427],[323,414],[347,415],[375,383],
  [421,351],[468,338],[509,342],[530,351],[556,329],[608,308],
  [657,307],[696,318],[731,344],[804,361],[911,399],[969,426],
  [1015,462],[1041,503],[1049,540],[1080,569],[1108,584],
  [1141,574],[1168,559],[1197,570],[1208,600],[1201,652],
  [1183,702],[1153,742],[1128,764],[1103,822],[1051,888],
  [980,944],[882,996],[770,1032],[619,1055],[465,1040],
  [357,1008],[271,965],[194,907],[139,832],[115,772],[105,723],
  [73,684],[53,638],[46,602]
]
const cap=[
  [701,372],[707,353],[749,330],[755,311],[756,272],[767,241],[792,218],
  [838,210],[902,215],[969,237],[1025,276],[1055,319],[1056,354],
  [1036,385],[1011,404],[997,428],[972,418],[942,430],[883,434],
  [803,424],[744,406],[710,388]
]

function cut(path:number[][],x:number){
  let i=0
  while(i<path.length-2 && path[i+1][0]<x)i++
  const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)]
  const w=c[0]-b[0],f=(x-b[0])/w
  const l=w*(c[1]-a[1])/(c[0]-a[0])
  const r=w*(d[1]-b[1])/(d[0]-b[0])
  return b[1]+(c[1]-b[1])*f*f*(3-2*f)+f*(1-f)*(l*(1-f)-r*f)
}
function puff(top:number[][],bottom:number[][],isCap=false){
  const lo=top[0][0],hi=top[top.length-1][0]
  const section=patch(isCap?84:148,48,(u,v)=>{
    const x=lo+(hi-lo)*(.5-.5*Math.cos(u*Math.PI))
    const roof=cut(top,x),floor=cut(bottom,x)
    const thickness=Math.max(0,floor-roof)
    const a=v*TAU,face=Math.sin(a),h=.5-.5*Math.cos(a)
    const y=roof+h*thickness
    const wing=Math.pow(Math.abs(x-623)/587,3)
    const tip=span(614,359,y)
    const wave=Math.sin((x+62*Math.sin(.0057*y))*TAU/185)
    const centre=isCap?84+span(310,417,y)*53:wing*94-28*tip
    const cushion=Math.sin(Math.PI*u)
    const depth=isCap?170*cushion:285*cushion*(1-tip*(.152+.07*wave))
    const z=centre+depth*face
    // Sample inside the inked contour. The shape shader draws its own
    // silhouette at every angle instead of stretching the ink over the side.
    const tuck=1-span(.18,.62,Math.abs(face))
    const tx=x+(isCap?877-x:624-x)*.036*tuck
    const ty=y+(.5-h)*.102*thickness*tuck
    return [(x-623)/2264,(675-y-(isCap?24:0))/2264,z/2264,tx/1254,1-ty/1254]
  },true)
  const nor=section.getAttribute('normal')
  const row=isCap?85:149
  for(let i=0;i<row;i++){
    const end=i+row*48
    const n=new T.Vector3().fromBufferAttribute(nor,i).add(new T.Vector3().fromBufferAttribute(nor,end)).normalize()
    nor.setXYZ(i,n.x,n.y,n.z);nor.setXYZ(end,n.x,n.y,n.z)
  }
  return section
}

// The back has the same hand-drawn arcs and butter-coloured shadow blocks
// as the portrait. The figure really turns away when entering the street.
function reverse(){
  return texture(canvas(1024,1024,c=>{
    c.scale(1024/1254,1024/1254)
    const draw=(d:string,col:string)=>{c.fillStyle=col;c.fill(new Path2D(d))}
    const base=c.createLinearGradient(0,407,0,1085)
    base.addColorStop(0,'#fff5df');base.addColorStop(.53,'#fff7e9');base.addColorStop(1,'#ffecdb')
    c.fillStyle=base;c.fillRect(0,0,1254,1254)
    draw('M0 558 Q100 734 163 726 C279 1097 988 1102 1103 749 Q1220 714 1254 611 L1254 1195 H0Z','#ffdbb6')
    const tucks=[
      'M342 432 C292 501 290 563 198 591 Q290 578 339 562 Q302 511 342 432',
      'M527 365 C417 387 458 536 361 564 Q454 537 511 529 Q458 496 527 365',
      'M708 352 C600 396 634 494 543 549 Q626 533 671 555 Q608 494 708 352',
      'M896 421 C832 427 817 559 715 565 Q797 554 827 579 Q808 513 896 421',
      'M1034 516 C959 469 918 603 845 604 Q965 591 984 672 Q926 559 1034 516'
    ]
    for(const [i,tuck] of tucks.entries()){
      draw(tuck,i%2?'#ffd7ae':'#ffdbb8')
    }
    draw('M706 378 Q729 477 937 475 L1010 411 L734 312Z','#f2c3ae')
    draw('M75 563 Q107 614 146 611 Q86 651 75 563 M1106 635 Q1169 615 1172 589 Q1176 651 1106 635','#fffefd')
  }))
}

const front=new T.TextureLoader().load(portrait)
front.colorSpace=T.SRGBColorSpace
front.anisotropy=8
const rear=reverse()
const vertexShader=`
  uniform float beat;
  uniform float cover;
  uniform float pulse;
  uniform float pride;
  varying vec2 p;
  varying vec3 norm;
  varying float side;
  void main(){
    p=vec2(uv.x,1.-uv.y)*1254.;
    norm=normalMatrix*normal;
    side=normal.z;
    vec3 q=position;
    float ear=smoothstep(.15,.257,abs(q.x));
    q.y+=(.014*ear+.006*cover)*sin(beat*7.1+q.x*6.61);
    q.y+=.008*cover*pulse;
    q.y+=pride*(.014*cover+.013*ear*(1.-cover));
    q.x-=pride*.006*cover;
    q.x+=.003*cover*sin(beat*7.);
    q.x*=1.-.041*pulse;
    q.y*=1.+.077*pulse;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
  }`
const fragmentShader=`
  varying vec2 p;
  varying vec3 norm;
  varying float side;
  uniform sampler2D picture;
  uniform sampler2D backArt;
  uniform float blink;
  uniform float cover;
  uniform float beat;
  uniform float rest;
  uniform float pride;
  vec4 at(vec2 v){return texture2D(picture,vec2(v.x,1254.-v.y)/1254.);}
  vec3 lid(vec3 ink,vec2 centre){
    vec2 off=p-centre;
    float r=length(off);
    if(r>52.||blink<.001)return ink;
    vec2 stretched=off;
    stretched.y/=(1.-.951*blink);
    float k=length(stretched);
    vec3 eye=at(centre+stretched*min(1.,40./max(.001,k))).rgb;
    float line=1.-smoothstep(41.,45.,k);
    vec3 color=mix(vec3(.991,.861,.755),eye,line*(1.-smoothstep(.814,.92,blink)));
    float curve=off.y+.008*(38.*38.-off.x*off.x);
    float brush=(1.-smoothstep(3.,8.,abs(curve)))*(1.-smoothstep(29.,42.,abs(off.x)));
    color=mix(color,vec3(.137,.041,.023),brush*smoothstep(.72,.962,blink));
    return mix(ink,color,smoothstep(.0,.33,blink)*(1.-smoothstep(47.,52.,r)));
  }
  void main(){
    vec3 line=vec3(.115,.034,.024);
    vec2 v=p;
    float hand=1.-smoothstep(62.,126.,length(v-vec2(205.,661.)));
    v.x+=hand*13.*sin(beat*8.7);
    v.y+=hand*18.*cos(beat*8.7);
    float fist=1.-smoothstep(66.,152.,length(v-vec2(938.,824.)));
    v.y+=pride*(fist*(42.+15.*sin(13.*beat))+hand*44.);
    v.x+=pride*(hand*11.-fist*22.);
    float mouth=1.-smoothstep(57.,97.,length(v-vec2(579.,717.)));
    v.y+=mouth*(v.y-688.)*((.086+.067*sin(13.*beat))*(1.-rest)-pride*.127);
    vec4 paint=at(v);
    vec3 front=mix(line,paint.rgb,smoothstep(.16,.69,paint.a));
    vec3 back=texture2D(backArt,vec2(p.x,1254.-p.y)/1254.).rgb;
    if(cover>.5){
      float stripe=p.y-319.-.358*(p.x-802.)-.00044*pow(abs(p.x-842.),2.);
      back=mix(vec3(.122,.119,.442),vec3(.052,.034,.176),smoothstep(-58.,6.,stripe));
      back=mix(back,vec3(.973,.654,.116),1.-smoothstep(10.,14.,abs(stripe)));
      back=mix(back,line,smoothstep(28.,42.,stripe));
    }else{
      front=lid(lid(front,vec2(431.,635.)),vec2(741.,678.));
      // Behind the peak there is only pastry, never another cap.
      if(v.x>685.&&v.y<449.&&v.x<1016.)front=mix(back,front,smoothstep(429.,449.,v.y));
      if(v.y<559.&&v.x>995.&&front.r<.27)front=back;
    }
    vec3 col=mix(back,front,smoothstep(-.077,.132,side));
    if(cover>.5&&side<.49&&col.r<.24&&col.b<.167)col=vec3(.064,.048,.27);
    if(cover<.5&&col.r<.29&&
      (p.y<559.||p.y>939.||p.x<112.||p.x>1027.||side<.397))col=back;
    vec3 n=normalize(norm);
    float edge=abs(n.z);
    col=mix(col,vec3(.124,.036,.022),1.-smoothstep(.223,.33,edge));
    col*=.971+.059*max(.0,n.y-.38*n.x);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`

export class Jiaozi {
  readonly root=new T.Group()
  private uniform={picture:{value:front},backArt:{value:rear},
    beat:{value:0},blink:{value:0},rest:{value:0},pulse:{value:0},pride:{value:0}}
  constructor(){
    this.root.name='餃子車長'
    const draw=(g:T.BufferGeometry,cover:number)=>{
      const mat=new T.ShaderMaterial({uniforms:{...this.uniform,cover:{value:cover}},
        vertexShader,fragmentShader,toneMapped:false})
      mesh(this.root,g,mat)
    }
    for(const [rim,peak] of [[shell,0],[cap,1]] as const){
      const tip=rim.reduce((i,[x],j)=>x>rim[i][0]?j:i,0)
      draw(puff(rim.slice(0,tip+1),[...rim.slice(tip),rim[0]].reverse(),peak===1),peak)
    }
  }
  animate(t:number,rest:number,pride=0){
    const u=this.uniform
    const b=t%3.814-.83
    u.beat.value=t
    u.blink.value=span(0,.093,b)*span(.227,.117,b)
    u.pulse.value=Math.sin(t*(8.2-2.147*rest))
    u.rest.value=rest
    u.pride.value=pride
    // The shader breathes around the middle, so the base moves as well.
    return .168*(1+.077*u.pulse.value)
  }
}
