import {TAU,random} from '../math'
import type {Ctx} from './model'
import {Atlas,rect,text} from './signs'

const serif='"STKaiti","KaiTi","Kaiti SC","Songti TC","PMingLiU","Microsoft JhengHei",serif'

// The rooftop screening in Mong Kok and the painted seawall are two
// sightings of the same film, never two shops. Use the unused end of
// the apartment atlas rather than binding a new map in either scene.
export function lastFerry(a:Atlas,image:HTMLImageElement){
  a.add('ferryFilm',544,544,(c,w,h)=>{
    c.drawImage(image,0,0,w,h)
    for(let j=0;j<3;j++){
      const x=(j+.5)*w/3
      const lamp=c.createRadialGradient(x,0,0,x,0,260)
      lamp.addColorStop(0,'#ffdfa032');lamp.addColorStop(1,'#ffc66e00')
      c.fillStyle=lamp;c.fillRect(0,0,w,h)
    }
  })
  a.add('ferryTitle',274,544,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#112e30')
    for(let i=0;i<2;i++){
      const k=9+i*6
      c.strokeStyle='#dba857';c.lineWidth=i?1:2
      c.strokeRect(k,k,w-2*k,h-2*k)
    }
    text(c,'夜  場',137,54,32,'#fff9cf',138,600,serif)
    for(const [j,ch] of [...'月滿維港'].entries())
      text(c,ch,137,126+j*92,87,'#ffca6e',169,800,serif)
    rect(c,38,452,198,54,3,'#a0392e')
    text(c,'LAST FERRY',137,481,26,'#fff7cc',182,800,'Georgia')
  })
}

// The attractions occupy the column beside the original station artwork.
// No extra sampler, font download, or per-frame canvas drawing.
export function movieBill(a:Atlas){
  a.add('cinema',760,260,(c,w,h)=>{
    const curtain=c.createLinearGradient(0,0,0,h)
    curtain.addColorStop(0,'#241a30');curtain.addColorStop(.5,'#67303c');curtain.addColorStop(1,'#28182b')
    rect(c,0,0,w,h,0,curtain)
    const gold='#ffcc76'
    for(let i=0;i<2;i++){
      c.lineWidth=3-i
      const d=i*9+11
      c.strokeStyle=gold;c.strokeRect(d,d,w-2*d,h-2*d)
    }
    for(const s of [-1,1]){
      c.save()
      c.translate(380+s*246,130);c.scale(s,1)
      c.fillStyle='#ae583a'
      c.fill(new Path2D('M18 0 L92 -82 L67 -16 L100 -26 L83 0 L100 26 L67 16 L92 82 Z'))
      c.strokeStyle=gold;c.lineWidth=4
      c.stroke(new Path2D('M53 0 L96 -53 L72 0 L96 53 Z M20 0 L96 -84 M20 0 L96 84'))
      text(c,'✦',35,0,73,'#fff4c5',58)
      c.restore()
    }
    text(c,'香 港   •   首 映',380,54,30,'#ffc078',271,700,serif)
    c.shadowBlur=14;c.shadowColor='#ff8b48'
    text(c,'霓 虹 夜 映',380,128,91,'#fff1bf',444,900,serif)
    c.shadowBlur=0
    text(c,'M I D N I G H T    S H O W',380,210,27,gold,396,700,'Georgia')
  })
}
export function pierBoard(a:Atlas){
  a.add('boarding',534,106,(c,w,h)=>{
    rect(c,0,0,w,h,0,'#e9dfbf')
    rect(c,5,5,w-10,h-10,0,'#0d4a43')
    text(c,'往 中 環',208,54,57,'#ffefc4',216,800,serif)
    text(c,'CENTRAL',420,55,33,'#ffdf95',173,700,'Georgia')
    text(c,'★',54,54,55,'#ffdc7b',67)
  })
}
export function flowerBoard(a:Atlas){
  a.add('flowers',510,158,(c,w,h)=>{
    rect(c,0,0,w,h,24,'#ffc098')
    rect(c,4,4,w-8,h-8,21,'#153e3a')
    c.lineWidth=2;c.strokeStyle='#f3c897'
    c.beginPath();c.roundRect(11,11,w-22,h-22,16);c.stroke()
    for(const s of [-1,1]){
      c.save();c.translate(255+s*179,72);c.rotate(.3*s)
      for(let j=0;j<5;j++){
        c.rotate(TAU/5)
        c.fillStyle=j%2?'#ff9d9c':'#ffccc6'
        c.fill(new Path2D('M0 -6 Q-28 -29 -10 -37 Q11 -49 14 -32 Q17 -25 0 -6'))
      }
      rect(c,-7,-7,14,14,7,'#ffd67e');c.restore()
    }
    text(c,'花  墟',255,63,85,'#ffe9ca',216,800,serif)
    text(c,'F L O W E R    M A R K E T',255,126,20,'#ffba8f',294,700,'Georgia')
  })
}

function flower(c:Ctx,x:number,y:number,r:number,ink:string,light:string,angle:number){
  c.save();c.translate(x,y);c.rotate(angle)
  c.fillStyle=ink
  for(let j=0;j<5;j++){
    c.rotate(TAU/5)
    c.beginPath();c.ellipse(0,-r*.59,r*.448,r*.61,0,0,TAU);c.fill()
  }
  c.fillStyle=light
  for(let j=0;j<5;j++){
    c.rotate(TAU/5)
    c.beginPath();c.ellipse(r*.11,-r*.59,r*.19,r*.47,.28,0,TAU);c.fill()
  }
  rect(c,-r*.22,-r*.22,r*.44,r*.44,r*.22,'#ffdd65')
  c.restore()
}

// Several angled sprays are planted per basket, not one flat photograph
// of a cart. Each spray has open edges, stems, buds and catching lights.
export function bouquets(a:Atlas){
  for(const i of [0,1])a.add('bouquet'+i,250,211,c=>{
    const r=random(520+304*i)
    const petals=i?[['#ba324b','#ff9891'],['#ff893d','#ffcb76'],['#e99579','#fff3c0']]:
      [['#a22b5b','#ff9ebe'],['#f0889a','#ffe0d6'],['#a478ba','#eec6ff']]
    const stems=Array.from({length:34},()=>{
      const x=32+r()*186,y=24+r()*93+Math.abs(125-x)*.442
      return {x,y,t:r()*TAU}
    }).sort((a,b)=>a.y-b.y)
    for(const {x,y} of stems){
      c.strokeStyle='#387554';c.lineWidth=3
      c.beginPath();c.moveTo(125,209);c.lineTo(x,y);c.stroke()
      for(let j=0;j<5;j++){
        const q=j*.128+r()*.26
        c.save();c.translate(x+(125-x)*q,y+(209-y)*q)
        c.rotate(-.88+r()*.61+j%2*1.546)
        c.fillStyle=['#163535','#1f5946','#467c52','#6e9758'][Math.floor(r()*4)]
        c.beginPath();c.ellipse(0,-15,6+r()*4,20+r()*14,0,0,TAU);c.fill();c.restore()
      }
    }
    for(const {x,y,t} of stems){
      const [ink,light]=petals[Math.floor(r()*3)]
      flower(c,x,y,6+r()*13,ink,light,t)
      if(r()>.55)flower(c,x+7,y+14,5,'#ffdcaa','#fffad0',t)
    }
  })
}
export function clockAndDirections(a:Atlas){
  a.add('dial',208,208,c=>{
    c.translate(104,104)
    const glow=c.createRadialGradient(0,0,8,0,0,102)
    glow.addColorStop(0,'#fff1cd');glow.addColorStop(.79,'#ffdb91');glow.addColorStop(1,'#bc603c')
    rect(c,-104,-104,208,208,104,glow)
    for(let i=0;i<60;i++){
      c.rotate(TAU/60)
      const major=i%5===0,w=major?7:2.5
      rect(c,-w*.5,-94,w,major?18:7,1,'#361e23')
    }
    for(const [angle,len,width] of [[TAU*10/12,51,10],[TAU*2/12,71,6]]){
      c.save();c.rotate(angle);rect(c,-width*.5,-len,width,len+13,3,'#2b1921');c.restore()
    }
    rect(c,-8,-8,16,16,8,'#582b21')
  })
  for(const i of [0,1])a.add('direction'+i,146,211,(c,w,h)=>{
    rect(c,0,0,w,h,5,i?'#104545':'#203858')
    rect(c,6,6,w-12,h-12,3,'#dacad1')
    rect(c,10,10,w-20,h-20,1,'#112637')
    c.strokeStyle='#f3c974';c.lineWidth=11
    c.stroke(new Path2D('M40 101 L104 37 V88 M104 37 H52'))
    text(c,i?'車站入口':'行人天橋',73,141,29,'#fff2d5',110)
    text(c,i?'STATION':'FOOTBRIDGE',73,177,16,'#ffe4bc',109,700,'Arial')
  })
}
