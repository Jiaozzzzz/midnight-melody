import {rect,text} from './signs'
import type {Atlas} from './signs'
import type {Ctx} from './model'
import {TAU} from '../math'

// Small street graphics share the same atlas as the large light boxes.
// Artwork is lit ink, with an off-white paper stock instead of backlit white.
// Twelve different street posters; keep the original artwork coordinates.
const posterTitles=[
  ['夜香港','MIDNIGHT','#294059','#c7414b'],
  ['長洲','ISLAND TIME','#1c6c78','#e5a556'],
  ['粵劇','CANTONESE OPERA','#771e24','#d37a41'],
  ['留聲','ON AIR','#423047','#6c889c'],
  ['藍花市','IN BLOOM','#172e55','#537bb7'],
  ['星河','OBSERVATORY','#19354f','#47998e'],
  ['唐樓','OLD TOWN','#6c3932','#d05b40'],
  ['私房菜','SUPPER CLUB','#3c5340','#c16343'],
  ['菲林','ANALOG','#76374c','#455b7b']
]
export function streetPrints(a:Atlas){
  const print=(i:number,draw:(c:Ctx,w:number,h:number)=>void)=>{
    a.add('print'+i,142,238,c=>{c.scale(142/220,238/369);draw(c,220,369)})
  }
  for(const [i,[title,en,ink,accent]] of posterTitles.entries())print(i+3,(c,w,h)=>{
    const stock='#ffdc98'
    rect(c,0,0,w,h,0,stock)
    rect(c,6,6,w-12,h-12,2,ink)
    text(c,title,110,64,56,stock,168,800)
    text(c,en,110,112,18,'#fff0c8',178,600,'Georgia')
    rect(c,19,135,182,187,91,accent)
    c.save();c.translate(110,223)
    if(i===4){
      for(let j=0;j<6;j++){
        c.rotate(Math.PI/3);rect(c,-20,3,40,72,23,j%2?stock:'#ffeac5')
      }
      rect(c,-17,-17,34,34,17,ink)
    }else if(i===2||i===5||i===8){
      c.rotate(i===5?.44:-.3)
      for(let j=0;j<7+i;j++){
        c.rotate(TAU/(7+i))
        rect(c,-6,23,12,51,j%3?5:0,stock)
      }
      rect(c,-17,-17,34,34,17,ink)
    }else{
      rect(c,-21,-71,81,82,42,stock)
      for(let j=0;j<6;j++){
        const y=i===1?14+j*9:(j%3)*17-25
        rect(c,-79+j*27,y,24,68-y,1,ink)
        for(let k=0;k<3;k++)rect(c,-74+j*27,y+6+k*10,12,4,1,stock)
      }
      rect(c,-80,68,162,28,0,ink)
    }
    c.restore()
    text(c,'H K    /    0 '+(i+1),110,337,15,stock,166)
  })
  print(0,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#d6cba7')
    rect(c,7,7,w-14,h-14,0,'#0c3843')
    const gold='#efc57e'
    text(c,'渡 海',110,49,53,gold,168)
    text(c,'S T A R    P I E R',110,92,17,'#ebedcf',176)
    c.fillStyle=gold;c.beginPath();c.arc(142,167,51,0,TAU);c.fill()
    for(let j=0;j<9;j++){
      const y=[126,170,144,183,161,201,187,168,148][j]
      rect(c,j*21+15,y,21,94,0,'#18585d')
      for(let k=0;k<4;k++)rect(c,j*21+19,y+6+12*k,5,3,0,'#c5dac4')
    }
    c.fillStyle='#f3dfad';c.fill(new Path2D('M18 230 L201 230 L180 264 L37 264 Z M29 223 L34 200 H180 L189 223 Z M45 194 L53 174 H161 L169 194 Z'))
    for(let j=0;j<9;j++){
      rect(c,40+15.6*j,205,10,14,1,'#124640')
      if(j<7)rect(c,57+15.6*j,179,9,11,0,'#16524b')
    }
    for(let j=0;j<3;j++)rect(c,21+j*17,269+j*9,178-34*j,3,1,gold)
    text(c,'尖沙咀 • 中環',110,323,24,'#f6e0b4',176)
  })
  print(1,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#dfad76')
    rect(c,7,7,w-14,h-14,0,'#823739')
    text(c,'黑 膠 之 夜',110,50,38,'#eccb96',183)
    text(c,'T H E   V I N Y L   C L U B',110,86,13,'#f8e9c3',179)
    c.fillStyle='#241a27';c.beginPath();c.arc(109,199,96,0,TAU);c.fill()
    for(let j=0;j<12;j++){
      c.strokeStyle=j%3?'#7e585968':'#ce9e6d88';c.lineWidth=1.5
      c.beginPath();c.arc(109,199,37+j*4.8,0,TAU);c.stroke()
    }
    c.fillStyle='#e48e43';c.beginPath();c.arc(109,199,34,0,TAU);c.fill()
    rect(c,104,194,10,10,5,'#391127')
    rect(c,188,114,7,96,3,'#ffe0b7')
    c.strokeStyle='#f4d9b8';c.lineWidth=6;c.beginPath();c.moveTo(192,207);c.lineTo(153,249);c.stroke()
    text(c,'33 ⅓  •  SIDE A',110,329,22,'#f2d69e',174)
  })
  print(2,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#112b2f')
    rect(c,6,6,w-12,h-12,0,'#388063')
    text(c,'冰涼一夏',110,58,46,'#ffdf9c',184)
    for(let j=0;j<11;j++){
      c.save();c.translate(110,202);c.rotate(TAU*j/11)
      rect(c,-3,82,6,18,2,'#dacf90');c.restore()
    }
    c.fillStyle='#efd8be';c.fill(new Path2D('M49 140 H171 L155 277 H68 Z'))
    c.fillStyle='#aa5931';c.fill(new Path2D('M56 148 H163 L148 267 H76 Z'))
    c.fillStyle='#dd9452';c.fill(new Path2D('M62 155 L157 160 L145 257 L80 257 Z'))
    for(let j=0;j<3;j++)rect(c,70+29*j,154+j*9,23,22,5,'#ffe8c3b4')
    rect(c,43,134,134,13,5,'#f2dfbd')
    rect(c,131,97,10,39,3,'#953c33')
    text(c,'港 式 奶 茶',110,329,27,'#f8e4bf',181)
  })
}
export function drinks(a:Atlas){
  a.add('drinks',192,351,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#202630')
    rect(c,5,4,w-10,h-10,0,'#74403a')
    rect(c,12,8,w-24,220,2,'#c6c9aa')
    for(let i=0;i<3;i++){
      const y=19+i*72
      for(let j=0;j<6;j++)bottle(c,18+j*27,y,(j+2*i)%7)
      rect(c,12,y+48,w-24,7,1,'#fcebb7')
      for(let j=0;j<6;j++)rect(c,20+27*j,y+58,12,4,1,'#14233d')
    }
    rect(c,127,236,53,36,3,'#1c2533')
    rect(c,136,242,24,8,1,'#6ea697')
    rect(c,138,259,34,3,0,'#d8c29a')
    rect(c,18,289,158,40,4,'#1c2533')
    rect(c,22,294,151,17,4,'#394452')
    text(c,'冷 飲',65,255,26,'#f9dec1',78)
  })
}
function bottle(c:Ctx,x:number,y:number,id:number){
  const ink=['#be4d35','#357755','#b6752c','#e2b844','#3763a7','#bc5244','#d7cbaa'][id]
  rect(c,x,y+8,21,39,5,ink)
  rect(c,x+5,y,11,12,2,ink)
  rect(c,x+3,y,15,5,2,'#f5d295')
  rect(c,x,y+17,21,17,2,'#efddb3')
  rect(c,x+3,y+21,14,6,3,ink)
  rect(c,x+3,y+10,3,31,1,'#ffffff47')
}
