import jiaozi from '../assets/jiaozi.webp'
import * as T from 'three'
import {mesh,texture} from './model'
import type {Ctx} from './model'

export const fonts='"Noto Sans SC", "Microsoft JhengHei", "Microsoft YaHei", "PingFang TC", sans-serif'
export function text(c:Ctx,value:string,x:number,y:number,px:number,ink:string,w:number,weight=900,family=fonts){
  c.textAlign='center';c.textBaseline='middle'
  c.font=weight+' '+px+'px '+family
  c.fillStyle=ink
  c.fillText(value,x,y,w)
}
export function rect(c:Ctx,x:number,y:number,w:number,h:number,r:number,col:string|CanvasGradient){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()
}

// Paint a single decal, not a displaced full atlas. A self-copy of the
// 2048² destination forced a snapshot for every one of its four gutters.
const tile=document.createElement('canvas')
const paint=tile.getContext('2d',{willReadFrequently:true})!
export class Atlas{
  readonly map:T.CanvasTexture
  readonly material:T.MeshBasicMaterial
  private c:Ctx
  private x=0
  private y=0
  private row=0
  private pieces=new Map<string,T.BufferGeometry>()
  constructor(public size=2048,strength=1,alpha=false,private height=size) {
    const board=document.createElement('canvas')
    board.width=size
    board.height=height
    this.c=board.getContext('2d',{willReadFrequently:true})!
    this.map=texture(board)
    this.material=new T.MeshBasicMaterial({map:this.map,color:new T.Color(strength,strength,strength),alphaTest:alpha?.42:0,side:T.DoubleSide})
  }
  add(key:string,w:number,h:number,draw:(c:Ctx,w:number,h:number)=>void){
    if(this.pieces.has(key))return
    const margin=4
    if(this.x+w+2*margin>this.size){this.x=0;this.y+=this.row;this.row=0}
    if(this.y+h+margin*2>this.height)throw Error('Full decal atlas: '+key)
    const {c,size}=this
    const left=this.x+margin,top=this.y+margin
    tile.width=w
    tile.height=h
    draw(paint,w,h)
    c.drawImage(tile,left,top)
    for(const [sx,sy,sw,sh,x,y,dw,dh] of [
      [0,0,w,1,left,top-margin,w,margin],[0,h-1,w,1,left,top+h,w,margin],
      [0,0,1,h,left-margin,top,margin,h],[w-1,0,1,h,left+w,top,margin,h]
    ])c.drawImage(tile,sx,sy,sw,sh,x,y,dw,dh)
    const geo=new T.PlaneGeometry()
    const uv=geo.getAttribute('uv')
    for(let i=0;i<4;i++){
      uv.setXY(i,(left+w*uv.getX(i))/size,1-(top+h*(1-uv.getY(i)))/this.height)
    }
    this.pieces.set(key,geo)
    this.x+=w+margin*2;this.row=Math.max(this.row,h+2*margin)
    this.map.needsUpdate=true
  }
  // Read-only rectangle for the pooled street lettering. No clones or
  // canvas uploads when the address on a building changes.
  uv(key:string){
    const piece=this.pieces.get(key)
    if(!piece)throw Error('Missing sign '+key)
    return piece.getAttribute('uv').array
  }
  stamp(parent:T.Object3D,key:string,x:number,y:number,z:number,w:number,h:number,ry=0){
    const geo=this.pieces.get(key)
    if(!geo)throw Error('Missing sign '+key)
    const o=mesh(parent,geo,this.material,x,y,z)
    o.scale.set(w,h,1)
    o.rotation.y=ry
    return o
  }
}

function trafficBoard(c:Ctx,w:number,h:number,i:number){
  const up=i===0
  const paint=c.createLinearGradient(0,0,0,h)
  const colors=up?['#851833','#e23b43','#b51833']:['#08575c','#069890','#036263']
  paint.addColorStop(0,colors[0]);paint.addColorStop(.44,colors[1]);paint.addColorStop(1,colors[2])
  rect(c,0,0,w,h,0,paint)
  // Retroreflective enamel, inset rubber seal and four recessed studs.
  for(let y=6;y<h;y+=11)for(let x=y%2?4:9;x<w;x+=11){
    c.fillStyle='#ffe89618';c.fillRect(x,y,4.1,4.1)
  }
  for(const y of [6,h-12]){
    rect(c,0,y,w,7,0,'#2c1c28bb')
    rect(c,0,y-2,w,2,0,'#fff4da96')
  }
  c.save()
  c.translate(w*.5,h*.5);c.scale(1,up?1:-1)
  const arrow=new Path2D('M -59 13 L0 -61 L59 13 L59 63 L0 -12 L-59 63 Z')
  for(let j=-2;j<=2;j++){
    c.save();c.translate(j*135,0)
    const k=1-Math.abs(j)*.098
    c.scale(k,k)
    c.fillStyle='#34232f93';c.shadowBlur=7;c.shadowColor='#41262e8e'
    c.fill(arrow);c.shadowBlur=0
    c.translate(0,-4)
    c.fillStyle=up?'#fff2cd':'#dcffee';c.fill(arrow)
    c.restore()
  }
  c.restore()
  for(const x of [18,w-18]){
    rect(c,x-7,23,14,h-46,6,'#28293988')
    for(const y of [34,h-34]){
      rect(c,x-6,y-5,12,12,6,'#273039')
      rect(c,x-4,y-4,8,8,4,'#e9d2a4')
      rect(c,x-3,y,7,1.5,0,'#394252')
    }
  }
}

export function vehicleDecals(){
  const labels=new Atlas(2048,1.23,true)
  const dest=[
    ['tram','上 環','SHEUNG WAN','120','#102525','#fff1b8'],
    ['bus','尖沙咀','TSIM SHA TSUI','6X','#160f18','#ffab31'],
    ['train','中 環','CENTRAL','港島綫','#0a121b','#94ffcb'],
    ['tram1','跑馬地','HAPPY VALLEY','18','#240e19','#ffdf99'],
    ['tram2','北 角','NORTH POINT','66','#111e38','#c4fdff'],
    ['bus1','天星碼頭','STAR FERRY','8','#171527','#ffdc62'],
    ['bus2','機 場','AIRPORT','N21','#131927','#ffb833'],
    ['train1','荃 灣','TSUEN WAN','荃灣綫','#171121','#ffb2aa'],
    ['train2','金 鐘','ADMIRALTY','東鐵綫','#0f1f29','#9df4ff'],
    ['taxi','TAXI','','','#fff7de','#bb1423']
  ]
  for(const [key,title,en,id,bg,ink] of dest){
    labels.add(key,640,150,(c,w,h)=>{
      c.fillStyle=bg;c.fillRect(0,0,w,h)
      if(key==='taxi'){
        text(c,title,w*.5,83,156,ink,480,900,'Arial')
        return
      }
      const x=384
      text(c,title,x,52,82,ink,386)
      text(c,en,x,116,38,ink,380)
      text(c,id,99,85,91,ink,165)
      c.fillStyle='#12102444'
      for(let i=0;i<w;i+=6)c.fillRect(i,0,1,h)
      for(let i=0;i<h;i+=6)c.fillRect(0,i,w,1)
    })
  }
  labels.add('area',512,112,(c,w,h)=>{
    text(c,'的 士    T A X I',w/2,56,84,'#fff7dd',468)
  })
  labels.add('notice',512,112,(c,w,h)=>{
    c.fillStyle='#1d2f48';c.fillRect(0,0,w,h)
    text(c,'請 勿 靠 近 車 門',w/2,56,60,'#ffe0bd',476)
  })
  for(const [key,id] of [['p','MY  0520'],['p1','DW  1314'],['p2','HK  0521']]){
    labels.add(key,256,64,(c,w,h)=>{
      c.fillStyle='#ffcc53';c.fillRect(0,0,w,h)
      text(c,id,128,34,54,'#10111e',226)
    })
  }
  labels.add('ad',960,160,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h)
    grad.addColorStop(0,'#341636');grad.addColorStop(1,'#c92954')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    text(c,'✿',91,80,130,'#ffba72',125)
    text(c,'花好月圓',391,80,112,'#fffbe6',445)
    text(c,'MELODY',770,63,58,'#ffe7a3',272)
    text(c,'FLOWER SHOP',771,113,29,'#ffcba1',272)
  })
  labels.add('ad1',960,160,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,w,h)
    wash.addColorStop(0,'#054346');wash.addColorStop(1,'#168765')
    c.fillStyle=wash;c.fillRect(0,0,w,h)
    // The decal uses the same portrait as the conductor in the HUD.
    const origin=c.getTransform()
    const badge=new Image()
    badge.onload=()=>{
      c.save();c.setTransform(origin)
      c.drawImage(badge,5,0,160,160)
      c.restore();labels.map.needsUpdate=true
    }
    badge.src=jiaozi
    text(c,'餃子快線',391,80,112,'#fff9c9',445)
    text(c,'DUMPLING',778,60,51,'#ffed83',285)
    text(c,'E X P R E S S',778,113,33,'#aaffdf',285)
  })
  labels.add('ad2',960,160,(c,w,h)=>{
    c.fillStyle='#632039';c.fillRect(0,0,w,h)
    c.beginPath();c.roundRect(92,68,52,48,22);c.strokeStyle='#ffdfa7';c.lineWidth=10;c.stroke()
    c.fillStyle='#ffedc2';c.fill(new Path2D('M33 60 H115 V97 Q110 132 74 132 Q38 132 33 97Z'))
    c.fillStyle='#e6415e';c.fill(new Path2D('M74 112 C35 84 68 73 74 87 C84 73 112 84 74 112'))
    c.lineWidth=5
    for(let i=0;i<3;i++) {
      const x=49+i*25
      c.beginPath();c.moveTo(x,47);c.bezierCurveTo(x-16,37,x+14,26,x+3,16);c.stroke()
    }
    text(c,'零卡拿鐵',391,80,112,'#fff3dd',445)
    text(c,'LATTE',778,62,63,'#ffe286',275)
    text(c,'0  K C A L',778,113,32,'#ffd4ce',275)
  })
  for(const i of [0,2])labels.add('stripe'+i,768,192,(c,w,h)=>trafficBoard(c,w,h,i))
  labels.add('capacity',128,128,(c,w,h)=>{
    rect(c,0,0,w,h,64,'#f2fcf1')
    rect(c,7,7,w-14,h-14,57,'#16804b')
    text(c,'5',64,52,79,'#fefcf1',74,900,'Arial')
    text(c,'SEATS',64,96,23,'#f8fbea',79,700,'Arial')
  })
  for(const [i,route] of ['120','18','66'].entries()){
    labels.add('car'+i,144,96,(c,w,h)=>{
      rect(c,0,0,w,h,7,'#151c21')
      rect(c,5,5,w-10,h-10,3,'#ffe1a6')
      text(c,route,73,50,80,'#141a1f',119,700,'Georgia')
    })
  }
  for(const [n,id] of ['MY 0520','DW 1314','HK 0521'].entries()){
    labels.add('fplate'+n,298,78,(c,w,h)=>{
      rect(c,0,0,w,h,4,'#212530')
      rect(c,4,4,w-8,h-8,2,'#e0e1d7')
      text(c,id,149,42,67,'#121722',258,700,'Arial')
    })
    labels.add('side'+n,396,112,(c,w,h)=>{
      rect(c,0,0,w,h,8,'#16181f')
      text(c,['6X','8','N21'][n],71,59,77,'#ffbf55',107)
      text(c,['尖沙咀','天星碼頭','機場'][n],259,40,56,'#ffbf55',224)
      text(c,['TSIM SHA TSUI','STAR FERRY','AIRPORT'][n],258,84,26,'#e0a14a',239)
      for(let j=0;j<26;j++)rect(c,0,j*5,w,1,0,'#14132886')
    })
  }
  return labels
}
