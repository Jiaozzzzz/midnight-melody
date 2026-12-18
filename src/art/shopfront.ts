import * as T from 'three'
import shopArt from '../assets/hk-windows.webp'
import ferryArt from '../assets/last-ferry.webp'
import {rolls,shops} from './addresses'
import {random} from '../math'
import {Atlas,rect,text,fonts} from './signs'
import type {Ctx} from './model'

function neon(c:Ctx,str:string,x:number,y:number,sz:number,w:number,col:string) {
  c.save()
  c.lineJoin='round'
  c.lineWidth=sz*.086
  c.font='900 '+sz+'px '+fonts
  c.textAlign='center'
  c.textBaseline='middle'
  c.shadowColor=col
  c.shadowBlur=sz*.18
  c.strokeStyle=col
  c.strokeText(str,x,y,w)
  c.strokeText(str,x,y,w)
  c.shadowBlur=0
  c.lineWidth=sz*.024
  c.strokeStyle='#fff3ec'
  c.strokeText(str,x,y,w)
  c.fillStyle=col
  c.fillText(str,x,y,w)
  c.restore()
}
// Painted porcelain and printed acrylic outnumber tube signs. Adjacent
// premises use different eras of lettering, not a row of luminous frames.
const enamel=[
  ['#8c3025','#eeddb6','#d9b078'],['#311f1b','#ecc481','#d65f31'],
  ['#155348','#f8efcf','#e7b158'],['#bca78c','#5a271f','#7c2930'],
  ['#243d53','#d1d9d6','#bc994f'],['#ccba91','#7a2421','#28362a'],
  ['#1a3c45','#e6cba8','#9cb9ad'],['#314661','#c8d2cb','#dc8d54'],
  ['#862e22','#ffeece','#d9a759'],['#282630','#ecc988','#c59763'],
  ['#146371','#f6e3ab','#ffb655'],['#d6c8aa','#862a24','#53352d'],
  ['#381916','#d7ae65','#bb8456'],['#592827','#f6c459','#e5ba68'],
  ['#32483d','#ffdbb1','#dca89b'],['#112b35','#e9d7ae','#a5885f'],
  ['#79291b','#ffdc86','#c9854c'],['#416c68','#edecdb','#c0ccaf'],
  ['#b59969','#611e1b','#752c24'],['#503342','#eddbc6','#9f8b7c'],
  ['#344345','#dfc3a3','#9e7064'],['#6b8254','#ece3b8','#d8cb92'],
  ['#b8b8ac','#113e48','#777c69'],['#22222b','#ebc67e','#d29d52']
]
const brush='"STKaiti","KaiTi","Kaiti SC","Songti TC","PMingLiU","Microsoft JhengHei",serif'
const lettering=(i:number)=>[0,3,5,8,10,11,12,13].includes(i)?brush:fonts

function boardBase(c:Ctx,w:number,h:number,i:number){
  const [base,ink,rim]=enamel[shops[i][2]]
  rect(c,0,0,w,h,0,base)
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#140b1760');g.addColorStop(.15,'#1d0f171e')
  g.addColorStop(.57,'#ffffff02');g.addColorStop(1,'#0e0c2025')
  rect(c,0,0,w,h,0,g)
  if(i%3!==1){
    c.strokeStyle=rim;c.lineWidth=i%3?1.25:2
    c.strokeRect(7.5,7.5,w-15,h-15)
  }
  for(const x of [4,w-4])for(const y of [4,h-4]){
    c.fillStyle='#0e1116a0';c.fillRect(x-1.1,y,2.5,2.52)
    c.fillStyle='#fff6e67a';c.fillRect(x-1.1,y-1.1,2.5,1.28)
  }
  return ink
}
// A projecting sign already carries the name. Beneath it, smaller hand
// lettering lists the speciality rather than repeating the same marquee.
const tubes:Record<number,string>={
  0:'#ff7449',8:'#ffbd62',16:'#ff6e51',59:'#ff6276',40:'#5cdbc1'
}
export function makeShopSigns(){
  const a=new Atlas(2048,.93)
  // Each projecting sign already has two separately lettered faces.
  a.material.side=T.FrontSide
  for(const i of rolls[0]){
    const [title,en,paint]=shops[i]
    a.add('v'+i,160,556,(c,w,h)=>{
      const x=w/2
      const gap=Math.min(112,456/title.length)
      const hue=tubes[i]
      if(hue){
        rect(c,0,0,w,h,0,i===40?'#111f32':'#311426')
        c.shadowBlur=8;c.shadowColor=hue;c.strokeStyle=hue;c.lineWidth=4.2
        c.beginPath();c.roundRect(9,8,w-18,h-16,i===8?54:7);c.stroke()
        c.shadowBlur=0
        for(const [j,t] of [...title].entries())neon(c,t,x,253+(j-(title.length-1)*.5)*gap,gap*.865,118,hue)
        text(c,i===8?'✦':en.split(' ')[0],x,505,i===8?40:24,'#ffe5a1',118)
      }else{
        const ink=boardBase(c,w,h,i)
        for(const [j,t] of [...title].entries())text(c,t,x,244+(j-(title.length-1)*.5)*gap,gap*.88,ink,117,800,lettering(paint))
        rect(c,24,477,w-48,2,0,enamel[paint][2])
        text(c,en.split(' ')[0],x,509,24,ink,119,600)
      }
    })
  }
  for(const [i,[title,en,paint]] of shops.entries()){
    if(rolls[0].includes(i))continue
    a.add('h'+i,400,101,c=>{
      c.scale(400/470,101/128)
      const ink=boardBase(c,470,128,i)
      const [base,,trim]=enamel[paint]
      const font=lettering(paint)
      const layout=(i+paint*3)%7
      if(layout===0||layout===3){
        // Porcelain tiles with a typographic seal or an embossed monogram.
        const round=layout===3
        rect(c,19,19,89,89,round?46:5,trim)
        const monogram=round?en[0]:title[0]
        text(c,monogram,63.5,65,round?72:58,base,70,900,round?'Georgia':brush)
        text(c,title,284,48,56,ink,320,800,font)
        text(c,en,284,94,23,ink,302,600,'Arial')
      }else if(layout===2){
        // Split bilingual sign, English set in tall condensed capitals.
        const pieces=en.split(' '),last=pieces.pop()!
        rect(c,277,16,175,96,3,trim)
        text(c,title,144,67,64,ink,232,800,font)
        if(pieces.length)text(c,pieces.join(' '),364,46,29,base,155,700,'Arial')
        text(c,last,364,pieces.length?82:67,37,base,151,900,'Arial')
      }else if(layout===4){
        for(const [j,ch] of [...title].entries()){
          const dx=407/title.length
          const x=31.5+dx*(j+.5)
          rect(c,x-dx*.45,17,dx*.9,68,4,j%2?trim:ink)
          text(c,ch,x,52,59,base,dx*.76,800,font)
        }
        text(c,en,235,103,20,ink,360,700,'Georgia')
      }else{
        const letter=[...title].join(' ')
        c.shadowColor='#100c1773';c.shadowOffsetY=2.7
        text(c,letter,235,51,68,ink,418,800,font)
        c.shadowOffsetY=0
        const spaced=[...en].join(' ')
        for(const x of [29,381])rect(c,x,97,60,1.5,0,trim)
        text(c,spaced,235,98,20,ink,274,600,'Georgia')
      }
    })
  }
  for(const i of [...rolls[0],...rolls[1]]){
    a.add('f'+i,248,50,(c,w,h)=>{
      const cream=i%4===1,wood=i%2===0
      const base=cream?'#c4b89d':wood?'#392422':'#182c2a'
      const ink=cream?'#632e27':wood?'#eac382':'#d0cca9'
      rect(c,0,0,w,h,0,base)
      if(!cream)for(let j=0;j<w;j+=wood?10:18){
        rect(c,j,0,1.3,h,0,'#120c1699')
        rect(c,j+1.4,0,1,h,0,'#ffd49335')
      }
      for(const y of [4,45])rect(c,6,y,w-12,1,0,ink)
      c.shadowColor='#0c090e';c.shadowOffsetY=cream?0:1.6
      text(c,shops[i][3]!,w/2,h/2,24,ink,w-35,600,brush)
      for(const x of [12,w-12])rect(c,x-2,h/2-2,4,4,2,ink)
    })
  }
  return a
}
export function makeWindows() {
  const a=new Atlas(1744,.511,false,1520)
  a.material.side=T.FrontSide
  for(let index=0;index<4;index++){
    a.add('flats'+index,428,952,(c,w,h)=>{
      const r=random(index*108+67)
      const wall=['#41464b','#364a4f','#37404b','#4c4243'][index]
      rect(c,0,0,w,h,0,wall)
      for(let y=0;y<h;y+=136){
        c.fillStyle='#0a1123a9';c.fillRect(0,y,w,9)
        c.fillStyle='#dbb7ba70';c.fillRect(0,y+10,w,5)
        for(let x=0;x<w;x+=107){
          const shade=['#15232d','#12212b','#273034','#29363b','#ce995c','#1a2530','#606e72','#141e29','#a6b9a5','#242b33','#182533','#141e2d'][Math.floor(r()*12)]
          rect(c,x+7,y+24,92,93,3,'#1c1f32')
          rect(c,x+10,y+28,86,84,1,shade)
          rect(c,x+12,y+31,81,12,1,'#11122655')
          for(const u of [35,68])rect(c,x+u,y+24,4,88,1,'#24283d')
          rect(c,x+9,y+54,89,6,1,'#1d2337')
          if(r()>.56)rect(c,x+11,y+55,82*r(),51,1,'#171c37a3')
          if(r()>.49){
            rect(c,x+48,y+92,55,36,3,'#363448')
            rect(c,x+48,y+90,52,32,2,'#a2a2a3')
            rect(c,x+52,y+93,27,27,11,'#4c5968')
            for(let k=0;k<5;k++)rect(c,x+81,y+95+k*4,12,2,0,'#4b4257')
          }
        }
        if(index%2){
          for(let i=0;i<28;i++)rect(c,i*16,y+98,3,38,0,'#1b1d33')
          rect(c,0,y+97,w,5,0,'#1b1d33')
        }
      }
      for(let i=0;i<12000;i++){
        c.fillStyle=r()>.5?'#dcd0a210':'#0708260f'
        c.fillRect(r()*w,r()*h,1+r()*3,1+r()*4)
      }
    })
  }
  // Walk-up entrances share a narrow strip with a shop. Directory
  // plates, mailboxes and a grille make a separate residential doorway.
  for(let i=0;i<3;i++)a.add('lobby'+i,286,551,(c,w,h)=>{
    const r=random(833+i*71)
    rect(c,0,0,w,h,0,['#54686b','#706557','#796c69'][i])
    for(let x=0;x<w;x+=14)for(let y=0;y<h;y+=21){
      rect(c,x,y,12,19,1,r()>.48?'#b8dfbe34':'#30242624')
    }
    rect(c,18,96,249,459,0,'#171c23')
    rect(c,27,103,233,451,0,'#344446')
    for(let j=0;j<6;j++)rect(c,31,119+62*j,225,47,0,j%2?'#383f42':'#364343')
    for(let j=0;j<15;j++){
      const x=28+j*15.5
      rect(c,x,105,6,446,0,'#9b9f91')
      rect(c,x+5,105,2,446,0,'#252937')
    }
    for(const y of [109,171,405,539])rect(c,27,y,233,6,1,'#9b9f8c')
    rect(c,136,107,14,444,0,'#a09b88')
    rect(c,118,276,48,66,2,'#444945')
    rect(c,135,296,8,14,4,'#eec27a')
    rect(c,4,222,74,153,0,'#464847')
    for(let row=0;row<6;row++)for(let k=0;k<2;k++){
      const x=8+k*34,y=225+25*row
      rect(c,x,y,32,22,1,'#858378')
      rect(c,x+4,y+5,24,4,1,'#332a25')
      rect(c,x+4,y+11,14,8,0,r()>.32?'#d3cec0':'#ad5446')
    }
    rect(c,15,12,256,62,2,'#162128')
    rect(c,56,88,173,9,3,i===1?'#ede3c0':'#b6dccf')
  })
  return a
}

// Nine 2×4 sheets in one upload. Inset the illustration to exclude gutters
// and protect tiny oblique windows when the sampler switches mip levels.
export const glass=new T.MeshBasicMaterial({color:new T.Color(.84,.82,.795)})
export const windowReady=Promise.all([
  new T.TextureLoader().loadAsync(shopArt),
  new T.ImageLoader().loadAsync(ferryArt)
]).then(([map,film])=>{
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  glass.map=map
  glass.needsUpdate=true
  return film
})
export const windowUV=shops.map((_,id)=>{
  const page=Math.floor(id/8)
  const x=page%3*2+id%2,y=Math.floor(page/3)*4+Math.floor((id%8)/2)
  const l=(x+.017)/6,r=(x+.983)/6,t=1-(y+.034)/12,b=1-(y+.966)/12
  return new Float32Array([l,t,r,t,l,b,r,b])
})
