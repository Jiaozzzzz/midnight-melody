// Local units are millimetres in the normalized T-pose. A lace follows the
// rolled surface of the instep, even when the toe bends off the ground.
export const finery=`
#ifdef ROSE
// The bud is chenille, not polished silk. Use the height of each rolled
// petal and the pile of the dyed atlas, with a wide, softbox-facing nap.
vec3 chenille(vec3 texel,vec3 p,vec3 n,float fold,float rim){
  float light=dot(n,vec3(-.452,.735,.502));
  float foot=length(fwidth(p));
  float fine=1.-smoothstep(.28,1.18,foot);
  vec3 seed=fract(floor(2.21*p)*vec3(.1031,.1137,.1379));
  seed+=dot(seed,seed.yzx+19.19);
  float pile=fract((seed.x+seed.y)*seed.z)-.5;
  vec3 knot=fract(floor(.81*p)*vec3(.1721,.1031,.1319));
  knot+=dot(knot,knot.yzx+18.39);
  float flock=(fract((knot.x+knot.y)*knot.z)-.5)*(1.-smoothstep(.81,3.24,foot));
  float softness=.038+.69*fold+.201*sqrt(texel.b)+.19*light+.034*rim;
  float blue=clamp(.77*softness-.1+.244*smoothstep(.592,1.061,softness)+fine*pile*.142+flock*.071,.041,1.061);
  float glow=pow(blue,5.82);
  vec3 cornflower=vec3(.008+.104*blue*blue+.327*glow,
    .024+.358*blue*blue+.228*glow,.088+.995*blue-.056*glow);
  return sRGBTransferEOTF(vec4(cornflower,1.)).rgb;
}
float hemCut(float sdf){
  float w=max(.281,.539*fwidth(sdf));
  return 1.-smoothstep(-w,w,sdf);
}
float cord(vec2 p,float halfSpan){
  return length(vec2(max(abs(p.x)-halfSpan,0.),p.y));
}
vec3 sneaker(vec3 base,vec3 p,vec3 n){
  float x=abs(p.x)-71.37;
  float y=p.y;
  float z=p.z;
  float s=.8*(y-75.)-.45*(z-103.)-.0063*x*x;
  float grain=sin(2.49*x+1.21*z)*sin(2.73*y-1.32*z);
  float light=dot(n,vec3(-.34,.763,.538));
  float tone=.86+.222*light-.11*abs(n.x);
  float nap=1.+.037*grain*(1.-smoothstep(.4,1.2,fwidth(x)));
  vec3 calf=vec3(.0979,.0432,.0394)*tone*nap;
  vec3 suede=vec3(.147,.073,.060)*tone*nap;
  vec3 cotton=vec3(.955,.786,.726)*tone;
  calf*=.742+.372*smoothstep(39.,61.,y);
  calf+=vec3(.019,.012,.011)*exp(-.0026*pow(abs(x+13.),2.)-.029*pow(abs(y-55.),2.));
  // A turned lip and soft emboss, kept below the change in material.
  float welt=exp(-.51*pow(abs(y-32.),2.));
  base*=1.-.128*welt+.098*exp(-.48*pow(abs(y-34.),2.));
  float canvas=smoothstep(39.,54.,z)*smoothstep(34.,42.,y);
  float toe=s+15.1+.01107*x*x;
  float top=s-6.57+.0029*x*x;
  float edgePanel=abs(x)-29.+.112*s;
  float upper=max(top,edgePanel)+4.*pow(max(0.,1.-abs(top-edgePanel)/9.),2.);
  vec3 leather=mix(cotton,calf*vec3(.798,.816,.911),hemCut(-upper));
  float tab=length(vec2(abs(x)-33.,max(5.2-s,0.)))-7.81;
  leather=mix(leather,suede*(.77+.23*smoothstep(-4.,1.86,s)),hemCut(tab));
  leather*=.766+.234*smoothstep(.0,3.2,abs(upper));
  // Double row of lacing. The holes are dark and recessed, with a
  // cream thread catching a soft highlight across its top edge.
  for(int i=0;i<2;i++){
    float row=float(i);
    float end=29.7-1.24*row;
    float center=13.33+12.29*row-.0057*x*x;
    vec2 offset=vec2(abs(x)-end,s-center);
    float eyelet=length(offset);
    leather=mix(leather,vec3(.369,.229,.118)*tone,hemCut(eyelet-4.87));
    leather=mix(leather,vec3(.029,.011,.009),hemCut(eyelet-3.92));
    float rise=1.32*row+2.35*sin(.064*x+row*3.12);
    vec2 q=vec2(x,s-center-rise*(1.-smoothstep(18.,29.,abs(x))));
    float width=3.83-.76*smoothstep(22.,30.,abs(x));
    float l=cord(q,end)-width;
    leather*=.56+.44*smoothstep(-.75,3.94,cord(q+vec2(0.,1.33),end)-width);
    vec3 braid=cotton*(1.04+.072*q.y-.021*q.y*q.y);
    braid+=vec3(.053,.041,.026)*exp(-.85*pow(abs(q.y-1.),2.));
    leather=mix(leather,braid,hemCut(l));
  }
  float dipped=smoothstep(.0,4.,abs(toe));
  leather=mix(leather,calf,hemCut(toe));
  leather*=mix(.77,1.,dipped);
  leather+=vec3(.026,.013,.008)*exp(-.66*pow(abs(toe+1.72),2.));
  float dash=smoothstep(.27,.68,sin(1.23*x+.143*s))*(1.-smoothstep(1.53,4.,fwidth(x)));
  leather=mix(leather,vec3(.348,.204,.132),.43*dash*hemCut(abs(toe+3.03)-.385));
  float edge=1.-smoothstep(42.,49.,abs(x));
  return mix(base,leather,canvas*edge);
}

// Folded indigo side seam and two alternating rows of topstitching.
// The seam travels with the leg, not with a projected photo or the camera.
vec3 selvage(vec3 base,vec3 p,vec3 n){
  float taper=1.-smoothstep(114.,375.,p.y);
  float seam=abs(p.x)-51.-14.*taper;
  float u=abs(seam);
  float g=p.z+22.*taper+2.4*sin(p.y*.051);
  float side=abs(atan(g,max(u,.001)));
  float region=(1.-smoothstep(.59,1.25,side))*smoothstep(19.,35.,u)*(1.-smoothstep(292.,376.,p.y));
  float shade=.748+.376*n.y+.239*n.z-.147*n.x;
  float fibre=sin(2.83*g+1.37*p.y)*sin(1.71*g-2.71*p.y);
  float grain=1.+.163*fibre*(1.-smoothstep(.442,1.141,fwidth(g)));
  float light=smoothstep(76.,105.,p.y);
  vec3 denim=vec3(.0226,.0292,.0458)*max(.32,shade)*(.656+.344*light)*grain;
  // Two narrow ridges catch light; a single join lies between them.
  float valley=abs(g);
  denim*=.628+.372*smoothstep(.5,1.48,valley);
  denim*=1.+.298*exp(-.47*pow(abs(g-2.),2.));
  float thread=smoothstep(-.06,.29,sin(1.094*p.y))*(1.-smoothstep(.75,2.36,fwidth(p.y)));
  float dash=hemCut(abs(valley-3.1)-.291)*thread;
  denim+=vec3(.036,.019,.008)*dash;
  if(seam<0.)denim*=.73;
  return mix(base,denim,.926*region);
}
vec3 hardware(vec3 p,vec3 n){
  float u=p.x+5.6;
  float v=p.y-440.72;
  vec2 offset=abs(vec2(u,v))-vec2(6.26,7.45);
  float curve=length(max(offset,0.))+min(0.,max(offset.x,offset.y))-5.71;
  float metal=mix(.61,1.03,.5+.5*sin(curve*1.659+.17*u-.21*v));
  metal+=.25*cos(v*.31+1.2+u*.159)+.24*n.y;
  vec3 brass=vec3(.875,.42,.127)*metal+vec3(.53,.36,.163)*smoothstep(1.,1.45,metal);
  vec3 tan=mix(vec3(.114,.072,.065),vec3(.181,.119,.109),.5+.5*clamp(v/11.,-1.,1.));
  tan*=.896+.112*n.z-.181*smoothstep(7.,13.,abs(v));
  tan*=1.-.13*smoothstep(6.,12.,u);
  float bar=cord(vec2(u+10.44,v-.1),3.64);
  float pin=hemCut(bar-1.591);
  tan*=.67+.33*smoothstep(.2,4.57,cord(vec2(u+10.44,v+1.62),3.64));
  vec3 prong=vec3(.926,.49,.138)*(.98+.307*sin(v*1.82));
  float keeper=1.-smoothstep(3.6,5.5,u)*(1.-smoothstep(10.,11.,abs(v)));
  return mix(mix(tan,brass,hemCut(-curve-1.77)*keeper),prong,pin);
}
#endif
`
