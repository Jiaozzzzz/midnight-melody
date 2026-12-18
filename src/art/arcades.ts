import * as T from 'three'
import {TAU} from '../math'
import {bakeStreet} from './streetBatch'
import {box,cyl,glow,group,line,mesh,oval,patch,ring,type V} from './model'
import type {Atlas} from './signs'
import {halo} from './halation'

const brass=0xc19253,forest=0x16433e,coal=0x282339,ivory=0xf2d6a0
const gold=glow(0xffbd59,1.82),bulb=glow(0xffd58b,3.16),pink=glow(0xff8075,1.34)
const bead=new T.SphereGeometry(1,7,4)
const lamp=(g:T.Group,x:number,y:number,z:number,r:number,ink=bulb)=>{
  const glint=mesh(g,bead,ink,x,y,z)
  glint.scale.setScalar(r)
}

function hangingBasket(a:Atlas,g:T.Group,x:number,y:number,z:number,id:number){
  const tip=1.41
  for(const s of [-1,1]){
    line(g,brass,[[x,y+tip,z],[x+s*.442,y+.078,z],[x,y-.166,z-.288]],.018,2,4)
  }
  cyl(g,forest,x,y,z,.468,.343,10,.316)
  cyl(g,brass,x,y+.153,z,.493,.086,10)
  cyl(g,coal,x,y-.159,z,.317,.067,10)
  for(let i=0;i<3;i++){
    const angle=i*2.421+id
    a.stamp(g,'bouquet'+(id+i)%2,x+Math.sin(angle)*.12,y+.418+.061*(i%2),z+Math.cos(angle)*.155,
      1.395-i*.13,.993,angle)
  }
}

export function flowerLamps(a:Atlas){
  const g=new T.Group()
  for(const s of [-1,1]){
    const x=5.471*s,z=5.114*s
    const y=s<0?3.384:3.046
    const hook=x+.939*s
    line(g,forest,[[x,y+.756,z],[hook-.254*s,y+1.316,z],[hook+.158*s,y+1.507,z],[hook,y+1.439,z]],.059,7)
    line(g,brass,[[x,y+1.411,z],[hook,y+1.411,z]],.049,1,5)
    hangingBasket(a,g,hook,y,z,s<0?1:0)
    cyl(g,brass,x,y+.921,z,.112,.517,8)
    for(const dy of [.673,1.244])cyl(g,gold,x,y+dy,z,.127,.058,8)
  }
  return bakeStreet(g)
}

export function flowerMarket(a:Atlas){
  const root=new T.Group(),arch=group(root)
  arch.name='Span'
  for(const s of [-1,1]){
    const x=5.903*s
    cyl(root,forest,x,4.74,0,.162,9.38,10,.257)
    cyl(root,coal,x,.67,0,.349,1.192,10,.422)
    for(const y of [.34,1.188,1.375,3.24,6.834,7.319])cyl(root,brass,x,y,0,y<1.2?.427:.261,.101,10)
    cyl(root,forest,x,1.97,0,.376,.292,10,.328)
    for(let i=0;i<5;i++){
      const t=i*TAU/5
      const px=x+Math.sin(t)*.324,pz=Math.cos(t)*.324
      a.stamp(root,'bouquet'+(i%2),px,2.29,pz,.874,.873,t)
    }
    const scroll:V[]=[[x,6.86,.037],[x-.68*s,8.571,.043],[x-1.918*s,9.241,.09],[x-2.437*s,8.795,.106],[x-2.003*s,8.516,.156]]
    line(arch,forest,scroll,.118,14)
    line(arch,gold,scroll.map(([x,y,z])=>[x,y,z+.118]),.023,14,4)
    line(arch,brass,[[x,9.131,0],[s*4.684,9.131,0],[s*3.809,10.441,0]],.082,5)
    hangingBasket(a,arch,s*4.961,7.745,.03,s<0?1:0)
  }
  const path=(u:number):V=>[u*6.171,11.381-2.194*u*u,0]
  const span=Array.from({length:13},(_,i)=>path((i-6)/6))
  line(arch,forest,span,.169,26,8)
  line(arch,gold,span.map(([x,y])=>[x,y,.164]),.024,26,4)
  for(let j=-9;j<=9;j++){
    const [x,y]=path(j/9)
    a.stamp(arch,'bouquet'+Math.abs(j%2),x,y+.263,.014,1.292,1.262,-.42*Math.cos(j*3))
    lamp(arch,x,y-.094,.29,.081)
  }
  for(const s of [-1,1]){
    line(arch,forest,[[s*1.617,11.199,0],[s*1.617,10.515,0]],.061,1,6)
    a.stamp(arch,'flowers',0,9.832,s*.171,5.118,1.591,s>0?0:Math.PI)
  }
  box(arch,forest,0,9.832,0,5.118,1.601,.3,.071)
  halo(arch,0,10.728,.426,0xffbc88,3.703,.095,1.961)
  bakeStreet(arch)
  return bakeStreet(root)
}

// A stepped corner canopy with opal pin lights. The shops stay open
// underneath; it projects towards the tracks without spanning the road.
export function cinema(a:Atlas){
  const root=new T.Group()
  const x=-7.388,y=7.883
  const red=0x632335,night=0x302339
  for(const i of [0,1,2]){
    box(root,i===1?brass:night,x,6.227+i*.109,0,5.644-i*.192,.151,5.482-i*.19,.069)
    box(root,i===1?gold:pink,x+2.82-i*.096,6.247+i*.109,0,.055,.044,5.407-i*.19)
  }
  box(root,red,x,y,0,5.332,2.831,5.122,.103)
  for(const sign of [-1,1]){
    const z=2.592*sign
    box(root,brass,x,y,z,5.397,2.211,.139,.066)
    a.stamp(root,'cinema',x,y,z+.083*sign,5.144,1.783,sign>0?0:Math.PI)
    for(const k of [-1,1]){
      const yy=y+1.148*k
      box(root,night,x,yy,z,5.618,.281,.315)
      box(root,gold,x,yy+.15*k,z+.138*sign,5.596,.031,.084)
      for(let j=-10;j<=10;j++)lamp(root,x+j*.257,yy,z+.17*sign,.081,j%3?bulb:gold)
    }
    line(root,coal,[[-9.5,11.4,sign*1.64],[-5.034,y+1.292,sign*2.244]],.046,1,4)
  }
  const end=x+2.708
  a.stamp(root,'cinema',end,y,0,4.986,1.738,Math.PI/2)
  for(let j=-3;j<=3;j++){
    const h=2.611-.627*Math.abs(j)
    box(root,red,x+j*.682,y+1.352+.5*h,2.322,.793,h,.467)
    box(root,brass,x+j*.682,y+1.352+.5*h,2.579,.527,h,.06)
    box(root,gold,x+j*.682,y+1.352+.5*h,2.627,.065,h*.96,.055)
  }
  const top=y+2.37
  cyl(root,night,x,top,2.676,1.018,.213,24).rotation.x=Math.PI/2
  ring(root,gold,x,top,2.777,.986,.054,30)
  cyl(root,brass,x,top,2.788,.772,.031,24).rotation.x=Math.PI/2
  for(let j=0;j<5;j++){
    const t=j*TAU/5
    cyl(root,night,x+.481*Math.sin(t),top+.481*Math.cos(t),2.82,.217,.05,12).rotation.x=Math.PI/2
  }
  lamp(root,x,top,2.86,.113)
  for(const z of [-2.154,0,2.154]){
    box(root,bulb,x,6.14,z,4.831,.056,.15)
    halo(root,x,6.03,z,0xffb263,2.391,.207,.816)
  }
  return bakeStreet(root)
}

export function pictureLights(){
  const g=new T.Group()
  for(const s of [-1,1]){
    const x=5.47*s,z=5.114*s
    const y=s===1?3.78:4.16
    const xx=x+s*.762
    box(g,brass,x+.38*s,y+.771,z,.839,.058,.1)
    box(g,coal,xx,y,z,.073,1.595,.112)
    for(let k=-2;k<=2;k++){
      box(g,k===0?pink:gold,xx,y,z,.063,1.572-.296*Math.abs(k),.071).rotation.z=k*.369
    }
    ring(g,brass,xx,y,z,.454,.039,14)
    lamp(g,xx,y,z,.143)
    halo(g,xx,y,z,0xff9778,.995,.148)
  }
  return bakeStreet(g)
}

const ricePaper=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function carp(g:T.Group,s:number,scale:number){
  const x=-s*2.78,y=s===1?9.626:9.958
  const fish=group(g,x,y+1.567,0)
  fish.name=s===1?'Goldfish':'Koi'
  fish.scale.setScalar(scale)
  const yy=-1.567/scale
  cyl(fish,brass,0,(yy+.586)*.5,0,.023,-yy-.586,5)
  const tint=s===1?new T.Color(0xf85831):new T.Color(0xffac43)
  const body=patch(16,20,(u,v)=>{
    const angle=u*TAU,k=Math.sin(v*Math.PI)**.617
    const r=.052+.72*k*(.758+.404*v)
    const rib=1-.192*Math.cos(v*TAU*10)
    const wide=(.84-.34*Math.sin(angle))*rib
    const b=s===1?.048:.09
    return [s*(-1.34+2.662*v),yy+r*Math.sin(angle),r*.733*Math.cos(angle),u,v,
      tint.r*wide+.24*k,tint.g*wide+.154*k,b*wide+.067*k]
  })
  mesh(fish,body,ricePaper)
  for(const f of [-1,1]){
    const eyeZ=f*.433
    oval(fish,ivory,s*.704,yy+.121,eyeZ,.231,.231,.092,true)
    oval(fish,0x2d2032,s*.772,yy+.126,eyeZ*1.139,.126,.148,.066,true)
    lamp(fish,s*.795,yy+.184,eyeZ*1.273,.04)
    const fin=patch(6,4,(u,v)=>{
      const a=u*1.225
      const r=(.684*v+.202)*(1+.129*Math.cos(u*TAU*3))
      return [-s*(1.129+Math.cos(a)*r),yy+f*Math.sin(a)*r,.26*Math.sin(v*3.37)*f,u,v,
        .647+.283*v,.06+.281*v,.03+.079*v]
    })
    mesh(fish,fin,ricePaper)
    line(fish,gold,[[s*.389,yy+.595,f*.137],[s*.217,yy+.133,f*.552],[s*.342,yy-.496,f*.357]],.037,7,4)
    line(fish,ivory,[[s*1.206,yy,0],[s*1.4,yy-.092,f*.087],[s*1.556,yy+.092,f*.139]],.021,6,4)
  }
  ring(fish,gold,-s*1.197,yy,0,.214,.049,10).rotation.y=Math.PI/2
  cyl(fish,gold,0,yy-.876,0,.059,.319,6)
  cyl(fish,0x992932,0,yy-1.174,0,.092,.369,7,.142)
  halo(fish,0,yy,.641,0xff7237,2.448,.253,1.432)
  bakeStreet(fish)
}

export function lanternRiver(){
  const root=new T.Group(),g=group(root)
  g.name='Span'
  const points:V[]=[[-10.43,12.82,0],[-2.78,11.193,0],[0,11.008,0],[2.78,11.525,0],[10.43,12.76,0]]
  line(g,coal,points,.061,24,5)
  for(const s of [1,-1]){
    carp(g,s,s>0?1:.872)
    for(let j=0;j<4;j++){
      const t=1.328+j*.462
      const x=-s*(5.12+j*.87)
      const y=11.23+t*.5
      cyl(g,brass,x,y-t*.5,0,.028,t,5)
      lamp(g,x,y-t,0,j%2?.138:.205,j%2?pink:bulb)
    }
  }
  bakeStreet(g)
  return root
}

// During the first flight the cinema may be directly below us. A rooftop
// screening of the film painted on the seawall is visible from above.
export function roofCinema(){
  const g=new T.Group()
  g.rotation.y=-.374
  g.name='Terrace'
  for(const s of [-1,1]){
    const x=s*2.331
    box(g,coal,x,2.447,0,.223,4.894,.228)
    line(g,brass,[[x,4.593,0],[x,0,-2.221]],.092,1,5)
    line(g,brass,[[x,3.68,0],[0,1.17,0]],.077,1,5)
    box(g,brass,4.294*s,5.823,.042,.172,5.826,.37)
    box(g,brass,0,5.823+s*2.866,.042,8.759,.163,.37)
  }
  box(g,0x511923,0,5.823,0,8.434,5.608,.286)
  box(g,brass,1.279,5.823,.194,.102,5.344,.079)
  for(const side of [-1,1]){
    for(let i=-9;i<=9;i++)lamp(g,i*.452,5.823+side*2.859,.245,.069,i%3?bulb:gold)
    const x=side*4.286
    for(let j=-5;j<=5;j++)lamp(g,x,5.823+j*.485,.241,.065)
    halo(g,x,8.658,.208,0xffb671,1.64,.27)
  }
  return bakeStreet(g)
}

// Silk and gilt paper lanterns on two opposing rooftops. The poles are
// on the parapets and the pendants stay outside the flying lanes.
export function skyLanterns(side:number){
  const g=new T.Group()
  g.name='Terrace'
  const x=-side*2.097,z=1.11,high=side<0?10.647:12.345
  cyl(g,coal,x,high*.5,z,.092,high,7,.131)
  cyl(g,gold,x,high,z,.14,.25,7)
  line(g,brass,[[x,high-.515,z],[x-side*3.72,high-.764,z],[x-side*4,high-1.13,z]],.071,9,5)
  line(g,coal,[[x,high-3.732,z],[x-side*2.48,high-.731,z]],.057,1,4)
  const crimson=side<0
  for(let i=0;i<2;i++){
    const cx=x-side*(1.21+i*2.331),cy=high-3.625+(i?.926:0)
    const h=crimson?(i?1.064:1.361):(i?1.293:1.61)
    const y=cy+h
    cyl(g,coal,cx,(high-.636+y)*.5,z,.034,high-.636-y,5)
    const vellum=patch(crimson?32:16,14,(u,v)=>{
      const a=u*TAU,rib=Math.cos(a*8)
      const radius=(crimson?.39+Math.sin(v*Math.PI)**.699*.761:.485+Math.min(.47,v*2.4,(1-v)*2.4))*(i?.854:1)
      const shine=(1-.143*rib)*(.653+.679*Math.sin(Math.PI*v))*(.94+.064*Math.cos(v*TAU*8))
      return [cx+radius*Math.cos(a),cy+(v*2-1)*h,z+radius*Math.sin(a),u,v,
        shine*(crimson?1.69:1.49),shine*(crimson?.118:.642),shine*(crimson?.053:.137)]
    },true,true)
    mesh(g,vellum,ricePaper)
    for(const k of [-1,1]){
      cyl(g,crimson?gold:0x6d1b2c,cx,cy+k*h,z,.461,.209,10)
      cyl(g,crimson?0x941729:gold,cx,cy+k*(h-.137),z,.637,.085,10)
    }
    cyl(g,gold,cx,cy-h-.272,z,.061,.444,5)
    cyl(g,0x9b213f,cx,cy-h-.709,z,.104,.591,8,.213)
    halo(g,cx,cy,z+.818,crimson?0xff5d36:0xffcb75,3.841,.221,3.87)
  }
  return bakeStreet(g)
}

export function bunting(){
  const root=new T.Group(),g=group(root)
  g.name='Span'
  const pennants=[0xb63247,0x0d958e,0xffb742,0xcc6843,0x39738b]
  for(const k of [-1,1]){
    const z=k*2.073
    const path=(n:number):V=>[n*10.38,9.125+.428*k+1.496*n*n,z+n*k]
    line(g,coal,Array.from({length:9},(_,j)=>path(j*.25-1)),.031,12,4)
    for(let i=-9;i<=9;i++){
      const [x,y,zz]=path(i/10)
      if((i+k)%3===0){
        lamp(g,x,y-.124,zz,.128)
      }else{
        const paper=patch(2,1,(u,v)=>[x+(u-.5)*(.67*v+.03),y-.671*(1-v),zz+.126*Math.sin(u*Math.PI)+.11*v])
        mesh(g,paper,pennants[(i+11+k)%5])
      }
    }
  }
  bakeStreet(g)
  return root
}
