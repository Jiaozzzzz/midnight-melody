import * as T from 'three'
import {TAU} from '../math'
import {bake,box,cyl,glow,group,lathe,line,lock,mesh,oval,patch,surface} from './model'
import {Atlas,text} from './signs'

export const gold=surface(0xffad35,.32,.29)
export const pearl=surface(0xfff5e0,.27,.08)
export const ruby=surface(0xff3155,.34,.05)
const violet=surface(0x8524bf,.32,.15)
const pomegranate=surface(0xcf1347,.32,.15)
const lemon=glow(0xffcf40,1.27)
const ivory=glow(0xffeb94,1.37)

// Two curved faces per point catch the light separately. The ridgeline
// of the pressed medal is visible even when the coin is very small.
export function relief(parent:T.Object3D,r:number,z:number,thickness:number){
  const pos=[],colors=[]
  const tones=[0xfff5ab,0xffcc38,0xffe563,0xfc9418,0xffcf35]
    .map(c=>new T.Color(c).multiplyScalar(1.43))
  for(let i=0;i<10;i++){
    const point=(j:number)=>{
      const s=j%2?.489:1,a=j*Math.PI*.2
      return [r*s*Math.sin(a),r*s*Math.cos(a),z]
    }
    pos.push(...point(i+1),...point(i),0,0,z+thickness)
    const tone=tones[[1,3,0,2,1,3,4,0,2,0][i]]
    const shine=tones[0]
    colors.push(tone.r,tone.g,tone.b,tone.r,tone.g,tone.b,shine.r,shine.g,shine.b)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return mesh(parent,geo,emblem)
}
const emblem=new T.MeshBasicMaterial({vertexColors:true})

const pinGold=new T.MeshStandardMaterial({color:0xffa42b,roughness:.39,metalness:.115,emissive:0x92420b})
const pinEdge=new T.MeshStandardMaterial({color:0xffde75,roughness:.39,metalness:.115,emissive:0xcc7d24})
export function plume(s:number){
  const g=new T.Group()
  for(let i=0;i<3;i++){
    const y=.027-i*.082,reach=.308-i*.057,tip=y+.131-i*.027
    const x=.016+i*.019
    lock(g,pinGold,[
      [s*x,y-.042,.024,.038,.017],
      [s*(x+.037),y-.003,-.049,.069,.051],
      [s*(x+.092),y+.012,-reach*.641,.066,.044],
      [s*(x+.139),tip-.031,-reach*.963,.031,.026],
      [s*(x+.146),tip,-reach,.004,.005]
    ],[.063*s,1,.086],9,13)
    lock(g,pinEdge,[
      [s*(x+.031),y-.021,-.028,.021,.011],
      [s*(x+.066),y+.034,-.123,.037,.031],
      [s*(x+.108),y+.058,-reach*.796,.034,.022],
      [s*(x+.151),tip+.009,-reach,.005,.006]
    ],[.063*s,1,.086],7,9)
  }
  oval(g,pinGold,s*.038,-.086,-.019,.075,.109,.107,true)
  oval(g,pinEdge,s*.091,-.086,-.021,.049,.079,.073,true)
  oval(g,ivory,s*.125,-.071,-.018,.021,.039,.031,true)
  return bake(g)
}

export function sneaker(g:T.Group) {
  const shoe=group(g,-.017,.018,0)
  shoe.rotation.set(.193,-.869,-.059)
  const frosting=surface(0xe83398,.32,.15)
  lathe(shoe,0x911877,[
    [-.307,.201,.446,.041],[-.283,.235,.479,.041],[-.22,.24,.492,.041]],24)
  lathe(shoe,pearl,[
    [-.259,.247,.498,.041],[-.212,.261,.507,.041],[-.137,.257,.495,.041],
    [-.11,.243,.489,.041]],24)
  lathe(shoe,violet,[
    [-.13,.251,.497,.041],[-.065,.255,.49,.033],[.055,.235,.409,-.039],
    [.129,.223,.306,-.136],[.269,.233,.276,-.158],[.314,.234,.258,-.156]],24)
  lathe(shoe,ruby,[
    [.209,.226,.28,-.156],[.228,.258,.303,-.156],[.31,.259,.302,-.156],
    [.373,.222,.266,-.156],[.357,.162,.203,-.156],[.283,.149,.18,-.156]],24)
  oval(shoe,0x501349,0,.279,-.156,.163,.062,.199)
  oval(shoe,frosting,0,-.062,.265,.237,.126,.277)
  oval(shoe,frosting,0,.187,.114,.128,.169,.078).rotation.x=-.529
  for(let j=0;j<3;j++){
    const y=.092+j*.065,z=.371-.066*j
    line(shoe,pearl,[[-.132,y-.039,z-.021],[-.036,y+.018,z+.029],
      [.037,y+.026,z+.037],[.136,y-.029,z-.029]],.026,10,7)
  }
  for(const s of [-1,1]){
    const pin=plume(s)
    pin.position.set(.225*s,.139,-.139)
    pin.rotation.y=-s*.089
    shoe.add(pin)
    line(shoe,ruby,[[.23*s,-.12,-.187],[.253*s,-.053,.012],[.211*s,-.006,.24]],.021,6)
    for(let j=0;j<3;j++)oval(shoe,gold,.153*s,.047+j*.068,.325-j*.067,.037,.031,.033,true)
  }
  shoe.scale.setScalar(1.125)
  bake(shoe)
}

// Curved orchid petals with a split tip, a shaded throat and long stamens.
export function blossom(g:T.Group) {
  const petal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54,
    emissive:0x6d0b27,emissiveIntensity:.58})
  const center=new T.Color(0xba0a4c),rim=new T.Color(0xff76ae),vein=new T.Color(0xffabc3)
  const c=new T.Color()
  for(let i=0;i<5;i++){
    const shape=patch(18,14,(u,v)=>{
      const x=u*2-1
      const w=.244*(.53+.54*v)
      const y=.264+.274*(v*2-1)*Math.sqrt(1-x*x)-.045*Math.exp(-x*x*17)*v**3
      const z=.091*x*x+.021*Math.sin(9*x)*v*v-.073*Math.sin(v*3.4)+.045*v+i*.005
      const rib=Math.exp(-195*Math.pow(x+.11*Math.sin(3*v),2))
      c.copy(center).lerp(rim,.32*v+.63*v**3+.09*Math.sin(11*x))
      c.lerp(vein,.37*rib+.092*Math.sin(19*x+v*4)**4)
      return [w*x,y,z,u,v,c.r,c.g,c.b]
    })
    const leaf=mesh(g,shape,petal)
    leaf.rotation.z=TAU*i/5
    leaf.rotation.x=.113*Math.cos(i*2.77)
  }
  for(let j=-2;j<=2;j++){
    const x=j*.067,y=.172-j*j*.031
    line(g,lemon,[[0,-.063,.051],[x*.52,y*.41,.153],[x,y,.243]],.009,7,5)
    oval(g,ivory,x,y,.239,.022,.039,.034,true).rotation.z=-x*2
  }
}

export function treasure(g:T.Group){
  const chest=group(g,0,-.037,0)
  chest.rotation.y=-.276
  box(chest,violet,0,-.114,0,.879,.439,.634,.069,2)
  cyl(chest,pomegranate,0,.091,0,.305,.834,24).rotation.z=Math.PI/2
  for(const s of [-1,1]){
    const x=.328*s
    cyl(chest,gold,x,.091,0,.319,.097,24).rotation.z=Math.PI/2
    cyl(chest,violet,.422*s,.094,0,.284,.052,24).rotation.z=Math.PI/2
    box(chest,gold,x,-.116,0,.103,.457,.688,.026)
    for(const y of [-.258,-.054,.08])oval(chest,ivory,x,y,.351,.021,.022,.018,true)
    box(chest,gold,s*.269,-.352,.019,.143,.057,.448,.023)
  }
  cyl(chest,gold,0,.091,0,.327,.091,24).rotation.z=Math.PI/2
  for(const y of [.086,-.301])box(chest,gold,0,y,0,.916,.079,.712,.026)
  box(chest,lemon,0,.099,.361,.882,.027,.018)
  box(chest,gold,0,.026,.366,.276,.22,.072,.034)
  cyl(chest,pomegranate,0,.023,.413,.127,.021).rotation.x=Math.PI/2
  relief(chest,.135,.428,.044).position.y=.023
  bake(chest)
}

function letterPaper(a:Atlas,label:string) {
  a.add(label,256,256,(c,w,h)=>{
    const grad=c.createLinearGradient(0,7,0,241)
    grad.addColorStop(0,'#ffe7be');grad.addColorStop(.37,'#fff6e9');grad.addColorStop(1,'#ffd7ae')
    c.shadowColor='#74341e';c.shadowOffsetY=8;c.shadowBlur=7
    text(c,label,w/2,143,205,'#f5c324',w*.868,900,'Georgia,serif')
    c.shadowOffsetY=0;c.shadowBlur=0;c.fillStyle=grad
    c.fillText(label,w/2,137,w*.869)
  })
}
export function letter(g:T.Group,a:Atlas,label:string){
  letterPaper(a,label)
  const f=group(g,0,-.068,0)
  const rose=surface(0xed2c98,.32,.15)
  box(f,violet,0,-.072,-.147,.932,.578,.112,.05)
  box(f,pomegranate,0,.115,-.184,.651,.651,.066,.027).rotation.z=.7854
  const stamp=group(f,.015,.164,-.022)
  stamp.rotation.z=.157
  box(stamp,gold,0,0,0,.644,.568,.054,.025)
  box(stamp,glow(0xb55926,.983),0,0,.029,.557,.486,.015)
  for(const s of [-1,1])for(let i=-2;i<=2;i++)
    oval(stamp,lemon,.31*s,i*.107,.014,.044,.041,.016,true)
  a.stamp(stamp,label,0,0,.043,.486,.479)
  for(const s of [-1,1]){
    const shape=new T.Shape()
    shape.moveTo(-.45*s,-.357)
    shape.lineTo(.454*s,-.357)
    shape.lineTo(.454*s,.169)
    shape.closePath()
    const fold=mesh(f,new T.ExtrudeGeometry(shape,{bevelSize:.01,bevelThickness:.016,depth:.052,bevelSegments:1}),rose)
    fold.position.z=.077
    line(f,lemon,[[s*.456,.169,.157],[0,-.091,.157]],.012,1,6)
  }
  const lip=new T.Shape()
  lip.moveTo(-.441,-.349);lip.lineTo(0,-.05);lip.lineTo(.441,-.349);lip.closePath()
  mesh(f,new T.ExtrudeGeometry(lip,{bevelSize:.016,bevelThickness:.011,depth:.017,bevelSegments:2}),pomegranate,0,0,.144)
  line(f,lemon,[[-.43,-.357,.155],[.43,-.357,.155]],.018,1,7)
  bake(f,true)
}

export function doubleScore(g:T.Group,a:Atlas){
  a.add('x2',288,215,(c,w,h)=>{
    c.shadowColor='#530e27';c.shadowOffsetY=9;c.shadowBlur=5
    text(c,'2×',w/2,111,196,'#d56a1f',w*.9,900,'"Outfit Variable",Arial')
    c.shadowOffsetY=0;c.shadowBlur=0
    const hue=c.createLinearGradient(0,20,0,183)
    hue.addColorStop(0,'#fffeca');hue.addColorStop(.56,'#ffdc62');hue.addColorStop(1,'#fea927')
    c.fillStyle=hue;c.fillText('2×',w/2,105,w*.9)
  })
  const disc=group(g)
  disc.rotation.z=.25*Math.PI
  box(disc,gold,0,0,0,.892,.892,.251,.122,3)
  box(disc,lemon,0,0,.096,.808,.808,.111,.053,2)
  box(disc,pomegranate,0,0,.133,.768,.768,.207,.102,3)
  a.stamp(g,'x2',0,.018,.254,.897,.597)
}
