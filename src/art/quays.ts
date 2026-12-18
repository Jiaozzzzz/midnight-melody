import * as T from 'three'
import {TAU} from '../math'
import {blockLength} from '../route'
import {bakeStreet,streetTime} from './streetBatch'
import {box,cyl,glow,line,mesh,oval,patch,ring,type V} from './model'
import type {Atlas} from './signs'
import {halo} from './halation'

const green=0x0a534c,sea=0x376b6a,teal=0x24675a
const rail=0x394456,iron=0x263041,brass=0xca9450,stone=0xb39375,cream=0xdfc698
const pearl=glow(0xffffd8,2.18),warm=glow(0xffbd60,1.91),jade=glow(0x6bf5ce,1.69)

function deck(g:T.Group,x:number,w:number,d:number){
  box(g,iron,x,.068,0,w,.417,d)
  box(g,stone,x,.33,0,w+.125,.163,d+.122)
  for(const s of [-1,1]){
    const z=s*(d*.5-.24)
    for(let j=0;j<=3;j++){
      const xx=x-w*.46+j*w*.308
      cyl(g,rail,xx,.244,z,.17,1.424,8)
      cyl(g,brass,xx,.766,z,.179,.196,8)
    }
    box(g,teal,x,1.019,z,.97*w,.065,.086)
    box(g,teal,x,.626,z,.96*w,.054,.075)
  }
}

// A thin shaft in the drizzle, facing out to sea. Expand in view
// space so it has the same soft edge from the train and from the air.
function searchlight(g:T.Group,x:number){
  const beam=new T.ShaderMaterial({
    uniforms:{clock:streetTime},transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float clock;
      varying vec2 v;
      void main(){
        float a=sin(clock*.873)*1.193;
        vec3 axis=vec3(cos(a),.013,sin(a));
        vec3 p=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
        vec3 d=mat3(modelViewMatrix)*axis;
        vec3 r=normalize(cross(d,p));
        v=vec2(uv.x,2.*uv.y-1.);
        p+=d*(.43+24.*uv.x)+r*v.y*(.55+uv.x*2.47);
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      void main(){
        float rim=1.-v.y*v.y;
        float cone=rim*rim*(1.-smoothstep(.04,.998,v.x))/(1.+v.x*5.);
        gl_FragColor=vec4(vec3(.257,.348,.283)*cone,1.);
      }`
  })
  const shaft=mesh(g,new T.PlaneGeometry(),beam,x,6.968,0)
  shaft.geometry.boundingSphere=new T.Sphere(new T.Vector3(),25)
}

export function breakwater(){
  // Project past the signal and the first banyan on the approach.
  const g=new T.Group(),x=14.702
  deck(g,13.192,8.76,5.269)
  searchlight(g,x)
  cyl(g,iron,x,.656,0,1.848,.53,12,2.021)
  cyl(g,cream,x,1.087,0,1.798,.388,12)
  cyl(g,green,x,3.571,0,1.026,4.687,12,1.532)
  for(const v of [.22,.68])cyl(g,cream,x,1.227+4.68*v,0,1.52-v*.5,.817,12,1.61-v*.5)
  cyl(g,brass,x,5.777,0,1.267,.188,12,1.097)
  cyl(g,iron,x,6.008,0,1.539,.268,16)
  cyl(g,jade,x,6.155,0,1.507,.045,16)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    const bar=(r:number,y:number,h:number)=>cyl(g,rail,x+r*Math.sin(a),y,r*Math.cos(a),.039,h,5)
    bar(1.394,6.528,.774)
    if(i%2===0)bar(.854,6.897,1.571)
  }
  ring(g,brass,x,6.914,0,1.402,.043,18).rotation.x=Math.PI/2
  cyl(g,pearl,x,6.968,0,.698,1.319,10)
  cyl(g,green,x,7.868,0,.146,.661,14,1.18)
  cyl(g,brass,x,8.381,0,.062,.809,7)
  oval(g,warm,x,8.799,0,.126,.126,.126,true)
  halo(g,x-.593,6.954,.684,0x9af2dd,3.759,.369,2.196)
  return bakeStreet(g)
}

// A promenade clock with four illuminated enamel faces and a stepped
// copper belfry. Both the shore and the passing ferry see a finished side.
export function clockTower(a:Atlas){
  const g=new T.Group(),x=14.116
  const brick=0x9d4a33,rust=0x6f352e
  deck(g,x,10.564,10.808)
  box(g,stone,x,.776,0,6.896,.729,6.896)
  box(g,cream,x,1.233,0,6.514,.213,6.514)
  box(g,brick,x,8.646,0,5.49,14.627,5.49)
  for(const [y,w,h,c] of [[1.841,5.927,.991,stone],[3.677,5.798,.337,stone],[6.634,6.071,.324,cream],
    [6.957,5.923,.212,stone],[7.093,5.981,.091,warm],[13.472,6.137,.298,cream],
    [13.768,6.496,.273,stone],[13.922,6.412,.054,warm],[16.987,6.088,.346,cream],
    [17.349,6.48,.27,stone],[17.561,6.677,.15,cream],[17.655,6.47,.057,warm]] as const){
    box(g,c,x,y,0,w,h,w)
  }
  for(const s of [-1,1])for(const k of [-1,1]){
    const xx=x+2.65*s,z=2.65*k
    box(g,rust,xx,10.23,z,.582,6.418,.582)
    box(g,cream,xx,4.374,z,.641,4.514,.641)
    box(g,stone,xx,15.332,z,.561,2.822,.561)
    box(g,cream,x+s*2.12,18.357,k*2.12,.445,1.494,.445)
    cyl(g,teal,x+s*2.12,19.324,k*2.12,.071,.617,4,.413).rotation.y=Math.PI/4
  }
  for(let i=0;i<4;i++){
    const side=i*TAU/4,s=Math.sin(side),k=Math.cos(side)
    const panel=(dx:number,y:number,d:number,w:number,h:number,t:number,ink:number|T.Material)=>{
      box(g,ink,x+dx*k+d*s,y,d*k-dx*s,w,h,t).rotation.y=side
    }
    panel(0,4.146,2.788,2.564,4.901,.113,rust)
    panel(0,4.013,2.872,2.148,4.684,.081,iron)
    panel(0,4.714,2.929,1.919,2.739,.055,warm)
    for(let j=-2;j<=2;j++)panel(j*.379,4.714,2.981,.061,2.79,.055,rail)
    for(let j=0;j<4;j++)panel(0,3.761+j*.631,2.996,1.969,.064,.04,iron)
    const arch:V[]=Array.from({length:11},(_,j)=>{
      const t=j*Math.PI/10
      return [x+2.966*s+1.36*Math.cos(t)*k,5.178+1.158*Math.sin(t),2.966*k-1.36*Math.cos(t)*s]
    })
    line(g,cream,arch,.127,13,6)
    for(const b of [-1,1]){
      panel(b*1.37,3.713,2.942,.274,2.993,.264,cream)
      panel(b*1.65,10.352,2.817,.181,5.434,.147,stone)
      panel(b*.682,10.334,2.831,.593,3.669,.201,iron)
      panel(b*.682,10.334,2.949,.433,3.405,.054,warm)
      for(let j=0;j<3;j++)panel(b*.682,9.254+j*1.066,3.007,.49,.098,.067,rail)
    }
    panel(0,15.327,2.796,4.698,2.968,.105,rust)
    const circle=ring(g,cream,x+s*2.925,15.34,2.925*k,1.36,.146,24)
    circle.rotation.y=side
    a.stamp(g,'dial',x+s*2.993,15.34,2.993*k,2.645,2.645,side)
    for(const j of [-1,0,1])panel(j*.813,18.683,1.911,.611,1.409,.15,iron)
    panel(0,19.51,1.81,3.982,.196,.387,cream)
  }
  box(g,stone,x,18.583,0,3.82,1.921,3.82)
  box(g,green,x,19.731,0,4.47,.223,4.47)
  cyl(g,teal,x,20.974,0,.481,2.321,4,3.057).rotation.y=Math.PI/4
  cyl(g,brass,x,21.955,0,.449,.188,8)
  cyl(g,brass,x,23.319,0,.028,3.068,6,.107)
  oval(g,pearl,x,22.563,0,.19,.206,.19,true)
  return bakeStreet(g)
}

export function ferryPier(a:Atlas){
  const g=new T.Group(),x=14.654
  deck(g,x,11.742,12.805)
  for(const s of [-1,1]){
    const z=s*4.867
    for(const dx of [-4.134,-2.208,2.208,4.134]){
      box(g,green,x+dx,2.592,z,.351,4.472,.37)
      box(g,cream,x+dx,1.078,z,.478,1.312,.517)
      box(g,brass,x+dx,4.024,z,.478,.221,.511)
    }
    box(g,green,x,4.311,z,9.421,.999,.532)
    a.stamp(g,'boarding',x,4.307,z+s*.277,4.757,.942,s>0?0:Math.PI)
    for(const b of [-1,1]){
      box(g,cream,x+b*3.234,3.052,z,1.708,1.563,.182)
      for(let j=-1;j<=1;j++)box(g,green,x+b*3.23+j*.441,3.042,z+s*.102,.072,1.599,.064)
      box(g,pearl,x+b*3.224,4.314,z+s*.274,1.461,.073,.052)
      cyl(g,warm,x+b*2.214,3.62,z+s*.292,.183,.463,8)
    }
    const k=s*4.369
    box(g,teal,x+k,2.397,0,.188,3.93,9.981)
    for(let j=-4;j<=4;j++){
      box(g,warm,x+k+s*.103,2.752,j,.047,1.971,.818)
      box(g,green,x+k+s*.146,2.879,j,.04,.097,.891)
    }
    box(g,cream,x+k,4.439,0,.678,.347,10.263)
    box(g,green,x+2.32*s,5.541,0,5.386,.362,11.205).rotation.z=-s*.307
    for(let j=-10;j<=10;j++)
      box(g,sea,x+2.32*s,5.761,j*.528,5.512,.068,.07).rotation.z=-s*.307
    box(g,cream,x+2.338*s,5.591,5.619,5.514,.196,.173).rotation.z=-s*.307
    box(g,pearl,x+s*4.813,4.543,0,.216,.053,10.963)
  }
  // Slatted end walls and a lit ticket wicket behind the gates. The
  // passage is open, so from a low angle the sea shows between the piles.
  for(const end of [-1,1]){
    const front=5.422*end
    for(let i=-6;i<=6;i++){
      const h=1.384-.19*Math.abs(i)
      box(g,i%2?teal:green,x+i*.688,4.915+h*.5,front,.683,h,.084)
    }
    box(g,cream,x,4.938,front+.065*end,9.694,.11,.089)
  }
  for(const b of [-1,1]){
    box(g,green,x+b*3.163,1.729,0,1.911,2.678,5.15)
    box(g,teal,x+b*3.163,3.786,0,2.188,.286,5.6)
    box(g,warm,x+b*3.163,2.665,2.586,1.585,1.207,.069)
    box(g,green,x+b*3.163,2.736,2.641,.064,1.43,.055)
    box(g,brass,x+b*3.163,1.931,2.637,1.858,.148,.363)
    for(let j=0;j<6;j++)box(g,brass,x+b*1.596,1.159,-3.746+j*1.42,.084,1.458,.071)
    box(g,cream,x+b*1.596,1.932,0,.097,.109,8.228)
  }
  cyl(g,brass,x,7.498,0,.053,3.849,8)
  const flag=patch(8,2,(u,v)=>[x+2.728*u,8.199+v*.963+.217*Math.sin(u*3.6),Math.sin(u*7)*.299])
  mesh(g,flag,0xb8293b)
  for(const k of [-1,1])box(g,teal,x+k*1.596,.914,0,.228,.981,8.641)
  for(const j of [-2,0,2])box(g,warm,x,4.6,j,3.76,.112,.258)
  return bakeStreet(g)
}

export function lifebuoy(){
  const g=new T.Group(),x=8.488,z=2.512
  cyl(g,green,x,1.312,z,.079,2.474,8)
  cyl(g,brass,x,2.368,z,.193,.103,10)
  cyl(g,pearl,x,2.59,z,.144,.339,8,.184)
  cyl(g,green,x,2.834,z,.091,.204,8,.264)
  halo(g,x,2.622,z,0xffe5a3,1.01,.237)
  const r=ring(g,0xe14b24,x-.113,1.674,z+.143,.425,.107,20)
  r.rotation.y=-.688
  for(let j=0;j<4;j++){
    const t=j*TAU/4+.769,off=.427*Math.sin(t)
    const tape=cyl(g,cream,x-.113+.772*off,1.674+.427*Math.cos(t),z+.143+.635*off,.112,.196,8)
    tape.rotation.order='YXZ'
    tape.rotation.y=-.688;tape.rotation.z=Math.PI/2-t
  }
  return bakeStreet(g)
}

export function pierCat(){
  const g=new T.Group(),x=7.361,z=3.066
  const ginger=0xda7a3f,milk=0xffdbac,fur=0xa7432a
  const dark=0x271b27
  cyl(g,iron,x,.641,z,.28,1.098,10,.373)
  cyl(g,brass,x,.974,z,.334,.097,10)
  cyl(g,green,x,1.19,z,.474,.186,12)
  cyl(g,sea,x,1.294,z,.417,.044,12)
  line(g,ginger,[[x+.147,1.47,z-.11],[x+.44,1.406,z],[x+.549,1.342,z+.128],[x+.481,1.115,z+.28],[x+.314,1.198,z+.362]],.1,14,7)
  oval(g,milk,x+.316,1.191,z+.361,.116,.089,.093,true)
  oval(g,ginger,x,1.599,z,.322,.364,.31,true)
  oval(g,milk,x-.074,1.571,z+.132,.207,.263,.185,true)
  const cx=x-.05,cy=2.052
  oval(g,ginger,cx,cy,z,.465,.393,.424,true)
  oval(g,milk,cx-.092,cy-.113,z+.149,.366,.233,.279,true)
  for(const s of [-1,1]){
    const ear=cyl(g,ginger,cx+s*.301,cy+.281,z,.027,.427,4,.238)
    ear.rotation.z=-.382*s
    const inner=cyl(g,0xee9d86,cx+s*.307,cy+.303,z+.076,.018,.291,4,.144)
    inner.rotation.z=ear.rotation.z
    const xx=cx-.135+s*.161,zz=z+.369+s*.056
    oval(g,dark,xx,cy+.042,zz,.063,.085,.064,true)
    oval(g,pearl,xx-.026,cy+.08,zz+.046,.017,.017,.016,true)
    const mx=cx-.144,mz=z+.423
    line(g,0x63291d,[[mx,cy-.063,mz],[mx+s*.052,cy-.12,mz+s*.009],
      [mx+s*.093,cy-.087,mz+s*.014]],.013,6,5)
    oval(g,0xeb8672,cx-.129+s*.229,cy-.058,z+.338+s*.083,.059,.026,.041,true)
    oval(g,milk,x-.094+s*.128,1.386,z+.23,.107,.086,.139,true)
    oval(g,fur,cx+s*.133,cy+.274,z+.274,.045,.089,.037,true).rotation.z=-s*.422
  }
  oval(g,0x5a2326,cx-.144,cy-.044,z+.437,.039,.031,.036,true)
  oval(g,fur,cx,cy+.294,z+.252,.055,.119,.061,true)
  cyl(g,0xa52a39,x,1.782,z,.284,.078,9)
  oval(g,goldBell,x-.095,1.747,z+.274,.055,.055,.055,true)
  return bakeStreet(g)
}
const goldBell=glow(0xffb73a,1.37)

// The land turns a corner at the last few metres of the promenade.
// Set the wall just in front of the exposed end of the first tenement.
export function quayWall(){
  const g=new T.Group()
  g.position.set(12.188,0,blockLength*.5+.133)
  box(g,iron,0,2.785,-.069,6,5.624,.199)
  box(g,stone,1.28,.122,-.138,8.624,.676,1.458)
  box(g,teal,1.28,.462,-.119,8.671,.107,1.58)
  // A covered colonnade joins the tenements to the office towers.
  // The piers stop at the same edge as the foundations in Skyline.
  box(g,rail,28.68,-.159,-4.274,47.46,1.144,8.795)
  box(g,stone,28.68,.438,-4.211,47.529,.166,8.661)
  box(g,teal,28.68,.66,.271,47.51,.283,.356)
  box(g,green,25.206,2.944,-4.321,38.932,.316,3.818)
  box(g,cream,25.206,2.853,-2.418,38.932,.202,.084)
  for(let i=0;i<16;i++){
    const p=5.896+i*3.035
    box(g,iron,p,.068,.479,.324,.93,.286)
    box(g,i%3?warm:jade,p,.702,.472,2.611,.069,.044)
    if(i<14){
      box(g,teal,p,1.616,-2.794,.273,2.429,.28)
      box(g,cream,p,.857,-2.794,.413,.688,.376)
      if(i<13)box(g,pearl,p+1.41,2.653,-2.922,1.33,.116,.321)
    }
    if(i%4===0||i===15){
      cyl(g,rail,p,1.651,-.72,.077,2.482,6)
      cyl(g,pearl,p,3.062,-.72,.164,.464,8,.213)
      cyl(g,teal,p,3.394,-.72,.071,.231,8,.312)
    }
  }
  for(let i=-1;i<=1;i++){
    const x=i*1.875
    line(g,rail,[[x,5.45,0],[x,5.825,.224],[x,5.738,.764]],.051,7,4)
    box(g,green,x,5.71,.821,1.152,.217,.358).rotation.x=-.368
    box(g,warm,x,5.607,.79,.951,.056,.287).rotation.x=-.368
  }
  for(const side of [-1,1]){
    const x=side*2.744
    box(g,brass,x,2.991,.062,.073,5.021,.067)
    box(g,cream,0,2.991+side*2.466,.071,5.446,.06,.058)
  }
  return bakeStreet(g)
}
