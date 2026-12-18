import * as T from 'three'
import {box,cyl,glow,line,mesh,oval,patch,sheet} from './model'
import {TAU} from '../math'
import {halo} from './halation'
import type {Shopline} from './shopline'
import {menuId} from './menus'
import {streetTime} from './streetBatch'

const gold=glow(0xff9f32,1.9),warm=glow(0xffdf92,2.8)
const lacquer=0x691e32,cane=0xd1854d,iron=0x393448,red=0xbb293a
const paper=new T.MeshBasicMaterial({vertexColors:true})
const shade=patch(10,10,(u,v)=>{
  const y=(v-.5)*.563
  const a=u*TAU
  const r=.156+.105*Math.sin(v*Math.PI)
  const edge=.63+.39*Math.sin(v*Math.PI)-.15*Math.cos(v*TAU*5)
  return [Math.cos(a)*r,y,Math.sin(a)*r,u,v,edge*1.09,.026+Math.sin(v*Math.PI)**5*.167,.019]
},true,true)

export function lanternAt(g:T.Group,x:number,y:number,z:number,lit=true){
  mesh(g,shade,paper,x,y,z)
  for(const s of [-1,1]){
    cyl(g,lacquer,x,y+s*.281,z,.143,.074,8)
    cyl(g,gold,x,y+s*.239,z,.191,.024,8)
  }
  cyl(g,gold,x,y-.416,z,.043,.212,5,.069)
  if(lit)halo(g,x,y,z,0xff3d0f,.981,.321)
}


// A thin plume at the wok, drawn in one transparent surface per block.
// The rise is in world units so the effect stays local to the pan.
const mist=new T.ShaderMaterial({
  uniforms:{time:streetTime},
  transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  vertexShader:`
    varying vec2 st;
    varying float origin;
    void main(){
      st=uv;
      vec4 pos=modelMatrix*vec4(position,1.);
      origin=position.z*.68+position.x;
      gl_Position=projectionMatrix*viewMatrix*pos;
    }`,
  fragmentShader:`
    varying vec2 st;
    varying float origin;
    uniform float time;
    void main(){
      float y=st.y;
      float t=time*2.3+origin;
      float x=st.x-.5+.067*sin(y*6.4-t*.88)+.039*cos(y*11.+t*.5);
      float veil=0.;
      for (int j=0;j<3;j++){
        float i=float(j)-1.;
        float drift=y*10.-t+i*2.;
        float stream=x+.165*i+sin(drift+i*5.)*(.035+.067*y);
        float cloud=1.-smoothstep(.015,.11+.126*y,abs(stream));
        veil+=cloud*(.6+.4*cos(drift*1.68));
      }
      float a=.26*min(1.,veil)*smoothstep(0.,.123,y)*(1.-smoothstep(.192,1.,y));
      gl_FragColor=vec4(1.,.85,.72,a);
    }`
})

function steam(g:T.Group,x:number,y:number,z:number){
  for(let j=0;j<2;j++){
    const puff=sheet(g,mist,x,y+.367,z,.888,.879,j?1.535:.158)
    puff.layers.set(1)
  }
}
function basket(g:T.Group,x:number,z:number,n:number){
  const y=1.02
  cyl(g,cane,x,y+n*.091,z,.347,n*.182,12)
  for(let i=0;i<=n;i++)cyl(g,0xfeb369,x,y+i*.182,z,.353,.031,12)
  const top=y+n*.182
  if(n===1){
    cyl(g,0x73322a,x,top+.032,z,.307,.049,12)
    for(let j=0;j<4;j++){
      const a=TAU*(j+.114)/4
      cyl(g,0xffdfae,x+Math.cos(a)*.176,top+.123,z+Math.sin(a)*.176,.071,.154,7,.113)
    }
  }else oval(g,0xe39656,x,top+.026,z,.34,.08,.34,true)
}

// One break every few awnings keeps the doors and alleys accessible.
// The six kitchen types are unique within a block, including the other
// side of the road. The seller graphic is selected separately by address.
const plan=[
  [1,4,-1, 0,3,5], [3,-1,2, 5,1,-1],
  [2,5,4, -1,0,1], [-1,3,0, 4,-1,2],
  [5,1,-1, 3,2,4], [4,0,3, 1,5,-1]
]
export const stallAt=(tile:number,slot:number)=>plan[tile][slot]

const cotton=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92})
const canvasColors=[0x9e1f32,0x086655,0xc1792c,0x1a6293,0xb52d49,0xc04a25].map(c=>new T.Color(c))
const linen=new T.Color(0xd9b487)
function canopy(g:T.Group,x:number,z:number,sign:number,k:number,tile:number){
  const wide=(k+tile)%2===1
  const pigment=canvasColors[(k+tile*5)%canvasColors.length]
  const inner=wide?2.825:3.014,outer=wide?2.351:2.279
  const top=patch(4,42,(u,v)=>{
    const ripple=v*TAU*7+Math.sin(u*3.1)
    const fold=Math.sin(ripple)*.017+Math.cos(ripple*3)*.011
    const ax=u*1.32
    const dip=Math.sin(Math.PI*u)*(.109+fold)
    const py=inner+u*(outer-inner)-dip+fold
    const luma=(.753+.236*u+.21*Math.cos(ripple)+.15*Math.cos(ripple*3))*(1+Math.abs(v-.5)*.38)
    const col=wide&&Math.round(v*42)%7===0?linen:pigment
    return [x+sign*ax,py,z+(v-.5)*4.222,u,v,col.r*luma,col.g*luma,col.b*luma]
  },sign===1)
  mesh(g,top,cotton)
  const edge=patch(48,3,(u,v)=>{
    const phi=u*TAU*8, gather=Math.cos(phi)
    const py=outer+.045-(1-v)*(.297+(1-gather)*.04)
    const side=x+sign*(1.319+gather*.027)
    const tick=v<.2||wide&&(Math.floor(u*16)%2!==0)
    const col=tick?linen:pigment, luma=(.64+.27*v+.15*gather)
    return [side,py,z+(u-.5)*4.218,u,v,col.r*luma,col.g*luma,col.b*luma]
  },sign>0)
  mesh(g,edge,cotton)
  const side=x+sign*1.249
  box(g,iron,side,outer-.029,z,.061,.084,4.208)
  for(const end of [-1,1]){
    const pole=x+sign*1.026
    const zz=z+end*1.771
    cyl(g,0x888a97,pole,1.255,zz,.041,2.338,6)
    cyl(g,0xeacd99,pole,.973,zz,.067,.167,6)
    line(g,iron,[[x,inner-.053,zz],[side,outer-.072,zz]],.035,1,5)
    line(g,iron,[[pole,1.861,zz],[pole-sign*.55,2.433,zz]],.027,1,5)
  }
}

function cartBase(g:T.Group,x:number,z:number,s:number,paint:number){
  const mahogany=0x693b2c,whitewood=0xdb9c6d
  box(g,0x2a2229,x,.125,z,2.079,.024,3.796)
  box(g,iron,x,.589,z,2.064,.754,3.628)
  box(g,paint,x-s*1.039,.574,z,.04,.684,3.47)
  for(const end of [-1,1]){
    const face=z+1.841*end
    for(let j=-4;j<=4;j++)box(g,j%3?mahogany:0x7b4732,x+j*.217,.571,face,.21,.694,.059)
    for(const y of [.269,.867])box(g,cane,x,y,face+.035*end,2.06,.058,.05)
    for(const dx of [-.889,.889]){
      const axle=x+dx
      box(g,iron,axle,.541,face+.062*end,.078,.777,.082)
      cyl(g,iron,axle,.314,face+.081*end,.191,.149,10).rotation.x=Math.PI/2
      cyl(g,0x989394,axle,.314,face+.17*end,.088,.036,8).rotation.x=Math.PI/2
    }
    // Slotted rails either side of the printed fascia.
    for(let j=0;j<5;j++)
      box(g,whitewood,x-s*1.068,.397+j*.088,z+end*1.322,.037,.03,.584)
  }
  box(g,0xc88e59,x,.951,z,2.178,.133,3.821)
  box(g,0xf3c996,x,.989,z,2.209,.045,3.859)
  box(g,0xa24f39,x-s*.231,.853,z,1.697,.112,3.731)
  box(g,warm,x-s*1.106,2.039,z,.057,.049,3.437)
  box(g,warm,x,1.969,z,.113,.066,2.774)
}

const puff=new T.SphereGeometry(1,7,4),crumb=new T.SphereGeometry(1,5,3)
function pastry(g:T.Group,m:number,x:number,y:number,z:number,w:number,h:number,d:number){
  const bun=mesh(g,w<.1?crumb:puff,m,x,y,z)
  bun.scale.set(w,h,d)
  return bun
}
function grill(g:T.Group,x:number,z:number,s:number){
  // Bubble waffles tucked into kraft sleeves.
  const base=x-s*.488
  box(g,iron,base,1.127,z-.364,.913,.215,2.057)
  for(let j=-1;j<=1;j++){
    const xx=base+.043*s,zz=z-.366+j*.633
    cyl(g,cane,xx,1.391,zz,.257,.413,8,.14)
    cyl(g,0xfce6b7,xx,1.547,zz,.256,.065,8,.238)
    pastry(g,0xb36e22,xx,1.611,zz,.104,.226,.222).rotation.z=-s*.33
    for(let k=0;k<3;k++)for(let i=0;i<4;i++){
      const y=1.628+k*.092-Math.abs(i-1.5)*.031
      pastry(g,k===1?0xffaa39:0xe48725,xx+s*(.013+(k-1)*.062),y,zz+(i-1.5)*.102,.094,.068,.07)
    }
  }
  for(const zz of [z+.953,z+1.336]){
    cyl(g,0x39303b,base,1.201,zz,.195,.372,9)
    cyl(g,0xa7a2a3,base,1.393,zz,.217,.055,9)
    box(g,iron,base-s*.265,1.389,zz,.453,.042,.054)
  }
}
function buns(g:T.Group,x:number,z:number,s:number){
  const xx=x-s*.541
  for(let j=0;j<2;j++){
    const y=1.11+j*.36,zz=z-.436
    box(g,cane,xx,y,zz,.833,.073,2.223)
    for(const side of [-1,1])box(g,iron,xx+s*.351,y+.123,zz+side*1.027,.069,.373,.064)
    for(let i=-2;i<=2;i++){
      const h=y+.149,q=zz+i*.395
      pastry(g,0xe49230,xx,h,q,.208,.136,.184)
      pastry(g,0xffc666,xx,h+.024,q,.211,.041,.187)
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        const ink=(a+b)%2?0xffae38:0xe99537
        pastry(g,ink,xx+.102*a,h+.137-(a*a+b*b)*.023,q+b*.096,.065,.033,.064)
      }
    }
  }
  basket(g,xx,z+1.134,2)
}

function pots(g:T.Group,x:number,z:number,s:number,k:number){
  const xx=x-s*.509
  for(let i=0;i<2;i++){
    const zz=z+i*1.093-.957
    const body=k===0?0x725947:0x595b64
    cyl(g,0x603b31,xx,1.018,zz,.401,.021,12)
    cyl(g,body,xx,1.222,zz,.424,.406,12,.341)
    cyl(g,0x997061,xx,1.104,zz,.369,.041,12)
    for(const j of [-1,1])box(g,iron,xx,1.296,zz+j*.411,.315,.046,.084)
    cyl(g,0xc9a17b,xx,1.441,zz,.446,.045,12)
    cyl(g,k===0?0x9a391b:0xa26a35,xx,1.463,zz,.405,.022,12)
    for(let j=0;j<(k===0?6:3);j++){
      const theta=j*TAU/(k===0?6:3)
      const p=xx+.26*Math.cos(theta),q=zz+.26*Math.sin(theta)
      if(!k){
        cyl(g,0xffd389,p-s*.046,1.605,q,.014,.373,4).rotation.z=s*.34
        pastry(g,j%3?0xffb456:0xf16b28,p,1.502,q,.113,.092,.111)
      }else{
        pastry(g,0xffd383,p,1.49,q,.132,.069,.087).rotation.y=theta
        pastry(g,0x59a655,p+.041,1.53,q,.047,.025,.036)
      }
    }
    if(k===1)line(g,0xe5cdc5,[[xx,1.447,zz-.206],[xx+.261,1.901,zz-.312]],.022,1,5)
  }
  for(let i=0;i<3;i++){
    const zz=z+.961+i*.266
    if(k===0){
      cyl(g,i%2?red:0xffdead,xx,1.177,zz,.122,.351,7,.092)
      cyl(g,red,xx,1.403,zz,.021,.106,7,.055)
    }else for(let j=0;j<=i+1;j++){
      cyl(g,0xf6e3b4,xx-s*i*.121,1.096+j*.076,zz,.217,.14,9,.104)
      cyl(g,0x2e6880,xx-s*i*.121,1.155+j*.076,zz,.221,.021,9)
    }
  }
  steam(g,xx,1.451,z-.864)
}
export function nightMarket(g:T.Group,print:Shopline,x:number,z:number,k:number,tile:number) {
  const s=Math.sign(x)
  const paint=[0xce2437,0x168278,0xe38216,0x2978a9,0xe22d4e,0xd9522a][(k+tile*5)%6]
  for(const sign of [-1,1]){
    canopy(g,x,z,sign,k,tile)
    const len=z+2.086*sign
    box(g,iron,x,2.399,len,1.574,.548,.043)
    print.picture(block=>'food'+menuId(block,k),x,2.399,len+.025*sign,1.545,.524,sign===1?0:Math.PI)
  }
  cartBase(g,x,z,s,paint)
  const face=-s*Math.PI*.5
  print.picture(block=>'cart'+menuId(block,k),x-s*1.065,.594,z-.17,1.714,.569,face)
  if(k===4) {
    for(let j=0;j<4;j++)basket(g,x-s*.494,z+(j-1.5)*.797,1+[0,2,1,0][j])
    steam(g,x-s*.488,1.269,z+1.202)
  }else if(k===5)buns(g,x,z,s)
  else if(k===2)grill(g,x,z,s)
  else if(k<=1)pots(g,x,z,s,k)
  else{
    const xx=x-s*.541
    box(g,iron,xx,1.18,z-.322,.917,.387,2.18)
    box(g,paint,xx-s*.465,1.182,z-.322,.031,.248,2.061)
    for(let j=0;j<6;j++){
      const zz=z+j*.327-1.16
      cyl(g,j%3?0xf39056:0x64c6ac,xx,1.54,zz,.133,.364,7,.111)
      cyl(g,0xffedc2,xx,1.738,zz,.153,.071,7)
      cyl(g,red,xx,1.853,zz,.023,.233,5).rotation.z=-.253
    }
    basket(g,xx,z+1.177,2)
  }
  for(let j=0;j<3;j++){
    const xx=x+s*.571
    box(g,j%2?0xb63738:0xffdeb1,xx,1.258,z-1.463+j*.691,.196,.441,.313)
    cyl(g,warm,xx,1.519,z-1.463+j*.691,.096,.087,6)
  }
  line(g,iron,[[x-s*.928,2.421,z+1.946],[x-s*.928,2.109,z+1.946]],.021,1,4)
  if(k===0||k===1)lanternAt(g,x-s*.928,1.839,z+1.947)
  else oval(g,warm,x-s*.928,2.032,z+1.946,.083,.116,.083,true)
  halo(g,x-s*.564,1.863,z,0xffad4c,2.264,.21,1.833)
}
