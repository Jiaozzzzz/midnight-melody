import * as T from 'three'
import {random} from '../math'
import {sights} from '../itinerary'
import {bakeStreet} from './streetBatch'
import {box,cyl,glow,group,line,mesh,oval,patch,shadow,type V} from './model'
import {lanternAt} from './market'
import {halo} from './halation'
import {flowerLamps,flowerMarket,cinema,pictureLights,lanternRiver,bunting,roofCinema,skyLanterns} from './arcades'
import {breakwater,clockTower,ferryPier,lifebuoy,pierCat,quayWall} from './quays'
import {Atlas,rect,text} from './signs'
import {movieBill,pierBoard,flowerBoard,bouquets,clockAndDirections} from './districtArt'

const ruby=0xae1629,oxblood=0x611431,wood=0x872a27
const jade=0x138479,verdigris=0x165256,slate=0x13263e
const honey=glow(0xffbd47,1.94),torch=glow(0xff8230,2.6),gold=0xe4a93c
const steel=0x43587a,marine=0x085677,led=glow(0x6feaff,2.45)

function paint(){
  const a=new Atlas(1536,1.64,true,1024)
  a.add('temple',742,274,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#341429')
    rect(c,10,10,w-20,h-20,4,'#c77625')
    rect(c,16,16,w-32,h-32,4,'#4d1021')
    const plate=c.createRadialGradient(w*.5,h*.44,54,w*.5,h*.5,390)
    plate.addColorStop(0,'#bb221a');plate.addColorStop(.74,'#981120');plate.addColorStop(1,'#611428')
    rect(c,24,23,w-48,h-46,4,plate)
    for(const dx of [-1,1])for(const dy of [-1,1]){
      c.save()
      c.translate(dx<0?30:w-30,dy<0?30:h-30)
      c.scale(-dx,-dy)
      c.lineWidth=5;c.strokeStyle='#ffaf38'
      c.stroke(new Path2D('M0 66 V28 H28 V0 H91 M0 0 H14 V14 H0 V0 M33 14 H61 V27 H45 V50 H31 V36 H10'))
      c.restore()
    }
    c.save()
    c.shadowColor='#5e0d15';c.shadowOffsetY=8;c.shadowBlur=3
    text(c,'廟 街',w*.5,108,160,'#ffe491',445,900,'"STKaiti","KaiTi","Microsoft JhengHei",serif')
    text(c,'T E M P L E    S T R E E T',w*.5,211,37,'#ffde8d',492)
    c.restore()
    for(const x of [92,w-92]){
      c.translate(x,126)
      c.lineWidth=5;c.strokeStyle='#f7b24c'
      for(let i=0;i<5;i++){
        c.stroke(new Path2D('M0 -5 C-37 -44 38 -44 0 -5'))
        c.rotate(Math.PI*.4)
      }
      c.translate(-x,-126)
    }
  })
  movieBill(a)
  a.add('border',964,108,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#5d131d')
    rect(c,0,7,w,h-14,0,'#a9151d')
    for(let i=0;i<12;i++){
      c.save();c.translate(i*80,1)
      c.lineWidth=6;c.strokeStyle='#ffb942'
      c.stroke(new Path2D('M-4 12 H69 V75 H31 V43 H51 M14 31 V94 H95'));c.restore()
    }
  })
  pierBoard(a)
  a.add('windows',1008,158,(c,w,h)=>{
    const glass=c.createLinearGradient(0,0,0,h)
    glass.addColorStop(0,'#141942');glass.addColorStop(.225,'#9bd5dc')
    glass.addColorStop(.35,'#7d8fae');glass.addColorStop(1,'#173969')
    c.fillStyle=glass;c.fillRect(0,0,w,h)
    const r=random(7129)
    for(let i=0;i<16;i++){
      const x=67*i+29*r()
      const size=.85+.21*r()
      const ink=['#212042','#1f3353','#291b39','#6e253f','#645370'][i%5]
      c.save()
      c.translate(x,159);c.scale(size,size)
      rect(c,-11,-105,21,27,10,'#211d36')
      rect(c,-16,-80,32,61,11,ink)
      rect(c,-23,-67,17,42,8,ink)
      rect(c,-12,-45,9,48,3,'#211d36')
      rect(c,0,-45,10,52,3,'#211d36')
      c.restore()
    }
    for(let i=0;i<18;i++){
      c.fillStyle='#bbffff28'
      c.beginPath()
      const x=i*72
      c.moveTo(x,0);c.lineTo(x+14,0);c.lineTo(x-37,h);c.lineTo(x-49,h);c.fill()
    }
  })
  flowerBoard(a)
  for(const [n,zh,en,letter] of [['0','旺 角','Mong Kok','A1'],['1','佐 敦','Jordan','B2']]){
    a.add('subway'+n,806,174,(c,w,h)=>{
      rect(c,0,0,w,h,0,'#102237')
      rect(c,4,5,w-8,h-10,8,'#b6dfd9')
      rect(c,10,10,w-20,h-20,6,'#123347')
      rect(c,29,25,154,124,15,n==='0'?'#ad1931':'#06756c')
      text(c,letter,103,92,82,'#fffedb',138)
      text(c,zh,332,89,81,'#fffbed',214)
      text(c,en,571,93,54,'#f4fffb',211)
      c.lineWidth=14;c.strokeStyle='#fcfce4'
      c.stroke(new Path2D('M702 116 L763 54 V112 M763 54 H706'))
    })
    // Use the strip beside each lintel in the same atlas. The map reads
    // as a coloured street grid at speed and a wayfinding sign up close.
    a.add('area'+n,146,211,(c,w,h)=>{
      const colour=n==='0'?'#93203e':'#085c5d'
      rect(c,0,0,w,h,4,'#22344a')
      rect(c,5,5,w-10,h-10,2,'#adb7b5')
      rect(c,6,6,w-12,42,0,colour)
      text(c,zh,73,27,28,'#ffedd1',120)
      c.save()
      c.beginPath();c.rect(10,51,126,121);c.clip()
      c.translate(74,115);c.rotate(n==='0'?-.251:.328)
      for(let j=-6;j<7;j++)for(let k=-3;k<3;k++){
        const park=(j+12*k+20)%7===0
        rect(c,k*33+2,j*14+1.5,30,11,1.5,park?'#649674':'#7b827e')
      }
      rect(c,-5,-124,10,240,0,'#e0ae61')
      rect(c,-114,-3,240,6,0,'#eed8ac')
      rect(c,-2,-86,4,104,0,colour)
      for(let k=-3;k<=1;k++)rect(c,-4,27*k-5,8,8,4,'#eee7d3')
      rect(c,-10,-10,20,20,10,colour)
      rect(c,-4,-4,8,8,4,'#ffecd2')
      c.restore()
      rect(c,5,173,w-10,34,0,'#20334a')
      text(c,letter+'  ↗',72,189,25,'#eee1c8',105)
    })
    if(n==='0')bouquets(a)
    else clockAndDirections(a)
  }
  return a
}

// A swept roof, not a wedge: the outside tiles flare up and curl away
// from the ridge as they approach each corner of the canopy.
function eave(g:T.Group,cx:number,y:number,w:number,d:number,high:number,small=false) {
  const N=small?10:37
  for(const side of [-1,1]){
    const roof=(t:number,v:number):V=>{
      const edge=t**6
      return [cx+w*t*(.91+.09*v),y+high*((1-v)**1.67+edge*(.42+.22*v)),
        side*d*v*(1+.156*edge)]
    }
    const centerline=(u:number,v:number)=>roof(u*2-1,v)
    mesh(g,patch(N*2,6,centerline,side>0),jade)
    // The underside is a painted soffit, with a warm light tucked behind the fascia.
    mesh(g,patch(N,4,(u,v)=>{
      const [a,b,c]=centerline(u,v)
      return [a,b-.117,c]
    },side<0),oxblood)
    for(let i=0;i<=N;i++){
      const t=2*i/N-1
      const p=roof(t,1)
      line(g,i%2?verdigris:0x288e82,[roof(t,0),roof(t,.47),p],.054,5,5)
      oval(g,i%2?gold:honey,p[0],p[1]-.026,p[2],.064,.064,.061,true)
    }
    const curve=Array.from({length:17},(_,i)=>roof(i*.125-1,1))
    line(g,wood,curve.map(([x,h,z])=>[x,h-.132,z]),.103,30,6)
    line(g,torch,curve.map(([x,h,z])=>[x,h-.195,z+side*.062]),.027,30,5)
  }
  box(g,verdigris,cx,y+high,.01,w*1.61,.153,.195)
  box(g,gold,cx,y+high+.084,.01,w*1.568,.055,.212)
  for(const s of [-1,1]){
    const x=cx+w*s
    line(g,gold,[[cx+s*w*.711,y+high,0],[cx+s*w*.858,y+1.14*high,0],
      [x,y+1.679*high,0],[x-.019*s,y+2.041*high,.02]],.071,9,6)
    oval(g,honey,x,y+1.97*high,0,.094,.128,.094,true)
    for(const j of [-1,1]){
      const p:V=[x,y+.68*high,j*d*1.171]
      line(g,gold,[[cx+.885*w*s,y+1.36*high,0],p,[x+.17*s,y+1.061*high,j*d*1.204]],.069,8)
    }
  }
}

function temple(a:Atlas){
  const root=new T.Group()
  const g=group(root)
  g.name='Span'
  for(const s of [-1,1]){
    const x=s*5.82
    const foot=shadow(root,2.169,2.134,.872)
    foot.position.set(x,.11,0)
    // Lacquer, brass bands, granite plinths and the stepped brackets above.
    box(root,0x4c4455,x,.465,0,1.058,.93,1.22,.086)
    box(root,0x94453e,x,.96,0,1.092,.231,1.16,.041)
    cyl(root,0x61414d,x,1.194,0,.448,.288,10,.539)
    cyl(root,ruby,x,4.86,0,.301,7.33,14,.39)
    cyl(root,oxblood,x,1.42,0,.419,.247,14)
    for(const yy of [1.54,1.714,6.891,7.113,7.492,8.159])cyl(root,yy>7.5?torch:gold,x,yy,0,yy<2?.412:.37,.093,14)
    const xx=x-.187*s
    cyl(root,torch,xx,4.313,.299,.033,5.046,6)
    for(let n=0;n<4;n++){
      box(g,n%2===0?wood:jade,x,7.357+n*.247,0,1.134+n*.52,.223,.829+.21*n)
      box(g,n%2===0?gold:honey,x,7.477+n*.247,0,1.241+n*.54,.055,.831+.21*n)
    }
    for(let j=0;j<6;j++){
      const dx=x-s*(j*.397+.15),height=7.087+.234*j-.018*j*j
      box(g,ruby,dx,(height+8.48)*.5,.09,.177,8.48-height,.231)
      box(g,gold,dx,height,.09,.316,.122,.319)
    }
    const support:V[]=[[x,6.883,.22],[x-.634*s,7.253,.28],[x-1.623*s,7.553,.28],[x-2.442*s,8.311,.22]]
    line(g,wood,support,.145,13)
    line(g,honey,support.map(([xx,yy,zz])=>[xx,yy,zz+.14]),.034,13,5)
    box(g,oxblood,x,9.16,0,3.824,.635,.902)
    box(g,gold,x,9.363,0,4.275,.145,1.049)
    eave(g,x,9.696,2.412,1.148,.677,true)
    for(let i=0;i<2;i++){
      const lx=s*(4.138+i*.988)
      cyl(g,gold,lx,7.692,1.127,.024,.86,6)
      lanternAt(g,lx,7.013+i*.154,1.129)
    }
    for(let j=0;j<2;j++){
      const v=s*(2.41+.944*j)
      box(g,jade,v,9.699,0,.289,2.694,.637)
      box(g,honey,v,9.789,.387,.044,2.479,.072)
      cyl(g,oxblood,v,10.717,0,.311,.432,8,.195)
      cyl(g,gold,v,10.488,0,.25,.046,8)
    }
  }
  box(g,oxblood,0,8.626,0,13.11,.896,1.52)
  box(g,wood,0,9.047,0,13.377,.207,1.816)
  for(const k of [-1,1]){
    for(const y of [8.226,8.944])box(g,honey,0,y,k*.793,13.268,.054,.085)
    for(const s of [-1,1])a.stamp(g,'border',s*3.18,8.563,k*.767,6.34,.536,k>0?0:Math.PI)
    box(g,torch,0,8.142,k*.406,10.897,.047,.123)
  }
  box(g,jade,0,10.604,0,8.276,.158,1.928)
  for(let j=-10;j<=10;j++)box(g,j%2?gold:ruby,.38*j,10.739,0,.182,.318,2.062)
  eave(g,0,11.083,4.86,1.546,1.138)
  box(g,wood,0,9.829,0,5.264,2.122,2.071,.126)
  for(const j of [-1,1]){
    a.stamp(g,'temple',0,9.828,j*1.049,5.149,1.96,j>0?0:Math.PI)
    halo(g,0,9.856,j*1.186,0xffb02c,3.331,.214,1.481)
  }
  bakeStreet(g)
  return bakeStreet(root)
}

function footbridge(a:Atlas,id:number){
  const root=new T.Group()
  const g=group(root)
  g.name='Span'
  const glaze=id?0x1a6f69:marine
  for(const s of [-1,1]){
    const x=5.988*s
    box(root,steel,x,4.774,0,.657,9.424,1.382)
    const foot=shadow(root,1.83,3.06,.849)
    foot.position.set(x,.11,0)
    box(root,0x596265,x,.207,0,1.018,.264,1.833,.044)
    box(root,0x9d9d8f,x,.359,0,.974,.056,1.792,.017)
    box(root,0x364a53,x,1.133,0,.864,1.571,1.706,.066)
    box(root,steel,x,1.809,0,.903,.076,1.746)
    box(root,0x172536,x,1.105,.864,.729,1.087,.073,.035)
    a.stamp(root,(s<0?'area':'direction')+id,x,1.105,.903,.678,1.006)
    for(let j=-1;j<=1;j++)box(root,0x25343d,x-.439*s,.778+.085*j,0,.025,.046,.842)
    for(const k of [-1,1])box(root,0xce964a,x-.436*s,1.612,k*.681,.021,.135,.28)
    box(root,glaze,x,2.149,0,.908,.443,1.706)
    box(root,slate,x,7.269,0,.799,4.241,1.598)
    for(const k of [-1,1]){
      box(root,steel,x+k*.26,4.501,.712,.072,5.184,.119)
      box(root,led,x,4.179,k*.712,.078,3.278,.055)
    }
    box(g,steel,x-.77*s,8.911,0,2.721,.31,1.112).rotation.z=-s*.66
    for(const j of [-1,1]){
      box(g,slate,x,10.336,j*1.445,3.253,1.723,.147)
      a.stamp(g,'windows',x,10.393,j*1.546,3.614,1.742,j>0?0:Math.PI)
    }
  }
  box(g,slate,0,9.676,0,18.611,.557,3.438)
  box(g,glaze,0,9.989,0,18.451,.858,3.571)
  box(g,steel,0,12.133,0,18.468,.242,3.481)
  for(const side of [-1,1]){
    const z=side*1.732
    box(g,led,0,9.524,z,18.21,.034,.068)
    box(g,led,0,12.006,z,18.371,.059,.074)
    box(g,steel,0,10.47,z,18.456,.114,.136)
    for(const j of [-1,1])a.stamp(g,'windows',j*4.373,11.08,z*.661,8.714,1.787,side>0?0:Math.PI)
    for(let j=-7;j<=7;j++){
      const x=j*1.188
      box(g,slate,x,11.21,z,.11,1.642,.142)
      if(j<7)box(g,glaze,x+.587,11.21,z+.017,.103,1.971,.121).rotation.z=j%2?.614:-.614
    }
    box(g,slate,0,10.147,z*1.067,5.631,1.297,.164)
    a.stamp(g,'subway'+id,0,10.147,side*1.941,5.529,1.204,side>0?0:Math.PI)
    box(g,glow(0xfffbcc,3.21),0,9.367,z*.51,10.909,.055,.126)
    for(let j=-1;j<=1;j++)halo(g,j*3.765,9.274,z*.51,0x75faff,3.172,.228,1.175)
  }
  bakeStreet(g)
  return bakeStreet(root)
}

// Yellow trams, market flowers, cinema; gate, fish lanterns, Jordan;
// red sails, the old clock, then a last ferry at the turning point.
// Only the markers intersecting the same rolling view as a shop are drawn.
export function crossings(){
  const art=paint()
  return {
    station:footbridge(art,0),flowers:flowerMarket(art),cinema:cinema(art),
    temple:temple(art),river:lanternRiver(),jordan:footbridge(art,1),
    beacon:breakwater(),clock:clockTower(art),pier:ferryPier(art),
    basket:flowerLamps(art),premiere:pictureLights(),flags:bunting(),
    lamp:lifebuoy(),cat:pierCat(),mural:quayWall(),
    screen:roofCinema(),crimson:skyLanterns(-1),amber:skyLanterns(1)
  }
}
type Marker=keyof ReturnType<typeof crossings>
const placements:Record<number,Marker>[]=[
  {8:'basket',10:'basket',13:'basket',15:'basket',17:'premiere',19:'premiere',23:'premiere'},
  {8:'flags',10:'flags',14:'flags',16:'flags'},
  {1:'lamp',6:'lamp',10:'lamp',14:'lamp',17:'lamp',19:'cat',23:'lamp'}
]
// Each anchor is an actual plot on the selected city block, not an
// estimated world height. Its roof may change with the arrangement.
export const terraces=[
  {zone:0,block:20,slot:5,id:'screen'},
  {zone:1,block:18,slot:0,id:'crimson'},
  {zone:1,block:19,slot:3,id:'amber'}
] as const
for(const {id,zone,block} of [...sights,...terraces])placements[zone][block]=id
export const markerAt=(zone:number,block:number):Marker|undefined=>placements[zone][block]
