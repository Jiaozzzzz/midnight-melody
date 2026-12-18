import scenicURL from '../assets/journeys.webp'
import {milestones,type Save,type RideTicket,type NightPass} from '../profile'
import {cta,glyph,number} from './art'
import {lines,zones,zoneAt,lapLength,lapsAt,lapProgress} from '../circuit'
import looksURL from '../assets/melody-portraits.webp'

// A single-ride print is a snapshot, not a new unlock. The 520 and 1314
// souvenirs keep their original gates, artwork and download names.
export type Ticket=number|RideTicket|NightPass
const passport=(ref:Ticket):ref is NightPass=>typeof ref!=='number'&&'all' in ref
export function circuit(meters:number,length=lapLength,line=0){
  const n=lapsAt(meters,length)
  return n?'绕港 '+number(n)+' 圈':zones[zoneAt(meters,length,lines[line])]+' · 距环线终点 '+number(length-Math.floor(meters))+' m'
}


const stubs=[
  {section:'庙街',station:'廟街',en:'TEMPLE STREET',line:'廟街夜市',romance:'廟街夜市，尾班車到站',code:'0520',ink:'#971c42',tab:'#e74038',soft:'#ffcc9c'},
  {section:'维港',station:'維港',en:'VICTORIA HARBOUR',line:'維港夜航',romance:'維港燈火，映在海面上',code:'1314',ink:'#07498b',tab:'#108e95',soft:'#79eed6'}
]
// These little punches arrive in the middle of a jump or a descent.
// Rasterise them during loading instead of masking and filtering a new
// DOM tree (and a full-size city illustration) at both milestones.
const punches=stubs.map((s,id)=>{
  const card=document.createElement('canvas')
  card.width=604;card.height=164
  card.setAttribute('aria-label',s.section+'纪念票 · '+milestones[id]+' 米')
  card.setAttribute('role','img')
  card.className='stub'
  return card
})

export async function printStubs(){
  const art=new Image()
  art.src=scenicURL
  await Promise.all([art.decode(),document.fonts.ready])
  const ah=art.naturalHeight*.5
  for(const [id,s] of stubs.entries()){
    const c=punches[id].getContext('2d')!
    const paper='#fff3d7'
    c.fillStyle=paper
    c.shadowColor='#190a30cc'
    c.shadowBlur=12
    c.shadowOffsetY=6
    c.beginPath()
    c.roundRect(13,9,578,136,18)
    c.fill()
    c.shadowColor='transparent'
    c.save()
    c.beginPath()
    c.roundRect(20,16,564,122,12)
    c.clip()
    const crop=ah*1.29
    c.drawImage(art,(art.naturalWidth-crop)*(id?.87:.81),id*ah,crop,ah,20,16,157,122)
    c.fillStyle=s.tab
    c.fillRect(402,16,183,122)
    c.fillStyle=paper
    for(let y=14;y<138;y+=16)c.fillRect(402,y,4,9)
    c.textAlign='center'
    c.fillStyle=s.ink
    c.font='900 37px "Microsoft YaHei","PingFang SC",sans-serif'
    c.fillText(s.section+'纪念票',290,80,202)
    c.font='850 20px "Outfit Variable",sans-serif'
    c.fillText(s.en,289,111,196)
    c.fillStyle='white'
    c.font='900 56px "Outfit Variable",sans-serif'
    c.fillText(String(milestones[id]),475,96,112)
    c.font='800 31px "Outfit Variable",sans-serif'
    c.fillText('m',546,96)
    c.restore()
    c.globalCompositeOperation='destination-out'
    for(const x of [13,591]){
      c.beginPath();c.arc(x,77,13,0,2*Math.PI);c.fill()
    }
  }
}
export function stub(id:number){return punches[id]}
export function passes(save:Save){
  return `<div class="passes">${stubs.map((stamp,i)=>{
    const active=save.longest>=milestones[i]
    return `<button data-do="ticket" data-index="${i}" ${active?'':'disabled'} aria-label="${stamp.section}纪念票 · ${active?'已收集':'跑到'+milestones[i]+'米解锁'}">
      <b>${active?stamp.section+'纪念票':stamp.section+' · '+milestones[i]+' m'}</b>
      ${glyph(active?'arrow':'lock')}
    </button>`
  }).join('')}</div>`
}
const wide={width:1760,height:840,x:1289,y:519}
const tall={width:1080,height:1440,x:729,y:795}
const booklet={...tall,x:732,y:475}
const sealSize=300
const seals=['連星','合拍','凌空','花信','雙響','星橋']
export function ticket(ref:Ticket,postcard:boolean){
  const all=passport(ref)
  const title=all?'全线通行证':typeof ref==='number'?stubs[ref].section+'纪念票':'香港环线票'
  const label=all?'第 '+ref.races+' 趟集齐六枚印章':typeof ref==='number'?milestones[ref]+' 米':
    circuit(ref.meters,ref.lapLength,ref.line)+'，'+number(ref.meters)+' 米，'+number(ref.score)+' 分'
  const {width,height,x,y}=all?booklet:postcard?tall:wide
  const heading=typeof ref==='number'||all?`<h2>${title}</h2>`:`<div class="print-format" role="group" aria-label="保存样式">
      <button data-do="pass" aria-pressed="${!postcard}">环线票</button>
      <button data-do="postcard" aria-pressed="${postcard}">明信片</button>
    </div>`
  return `${heading}
    <div class="ticket-print ${postcard?'tall':''}" style="--seal-x:${100*(x+sealSize*.72)/width}%;--seal-y:${100*y/height}%">
      <canvas width="${width}" height="${height}" role="img" aria-label="大王的${title} · ${label}"></canvas>
      <canvas class="postmark" width="${sealSize}" height="${sealSize}" aria-hidden="true"
        style="left:${100*x/width}%;top:${100*y/height}%;width:${100*sealSize/width}%"></canvas>
      <img class="keepsake" alt="">
    </div>
    ${cta('keep',all?'保存通行证':postcard?'保存明信片':'保存票面','done')}`
}

type Context=CanvasRenderingContext2D
function stamp(c:Context,ink:string,station:string,ride:RideTicket|null){
  c.save()
  c.translate(sealSize/2,sealSize/2)
  c.textBaseline='alphabetic'
  c.rotate(-.268)
  c.lineWidth=7;c.strokeStyle=ink;c.fillStyle=ink;c.textAlign='center'
  c.globalAlpha=.83
  for(const [r,w] of [[135,7],[122,2],[92,3]]){
    c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke()
  }
  c.font='900 20px Arial'
  const caption='HONG KONG   •   MIDNIGHT MELODY   •   '
  for(let j=0;j<caption.length;j++){
    c.save();c.rotate(Math.PI*2*j/caption.length)
    c.fillText(caption[j],0,-100);c.restore()
  }
  c.font='900 46px "Microsoft JhengHei",sans-serif'
  c.fillText(station,0,10,164)
  c.font='bold 26px Arial'
  const line=ride?.earned?lines[ride.line??0]:undefined
  c.fillText(line?'★  '+line.code+'  ★':'★  H K  ★',0,-39)
  if(line)c.font='900 33px "Microsoft JhengHei",sans-serif'
  c.fillText(line?seals[line.id]:'✿',0,55)
  c.restore()
}
function lineMap(c:Context,ride:RideTicket,accent:string,vertical=false){
  const x=102,y=vertical?654:434,span=vertical?tall.width-x*2:708
  const progress=lapProgress(ride.meters,ride.lapLength)
  c.save()
  c.lineCap='round';c.lineWidth=10
  c.strokeStyle='#fff9e16b'
  c.beginPath();c.moveTo(x,y);c.lineTo(x+span,y);c.stroke()
  c.strokeStyle=accent
  c.beginPath();c.moveTo(x,y);c.lineTo(x+span*progress,y);c.stroke()
  c.textAlign='center'
  c.font='800 '+(vertical?44:34)+'px "Microsoft JhengHei","PingFang TC",sans-serif'
  for(const [i,name] of (lines[ride.line??0]??lines[0]).names.entries()){
    const t=i/zones.length,at=x+span*t
    c.fillStyle='#230f32';c.strokeStyle=t<=progress?accent:'#f6f2e5a6'
    c.lineWidth=5.5
    c.beginPath();c.arc(at,y,12,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle=t<=progress?'#fff2d8':'#eee7e9d9'
    c.fillText(name,at,y+(vertical?73:65))
  }
  c.fillStyle='#fff';c.shadowColor=accent;c.shadowBlur=18
  c.beginPath();c.arc(x+span*progress,y,9,0,Math.PI*2);c.fill()
  c.restore()
}
function mug(c:Context,img:HTMLImageElement,id:number,ink:string,x=144,y=692,r=99){
  c.save()
  c.beginPath();c.arc(x,y,r,0,Math.PI*2)
  c.fillStyle='#ffca85';c.fill()
  c.lineWidth=11;c.strokeStyle=ink;c.stroke()
  c.clip()
  const size=img.naturalWidth*.5
  c.drawImage(img,id*size,0,size,img.naturalHeight,x-r,y-r,r*2,r*2)
  c.restore()
}

function lettering(c:Context){
  return function label(txt:string,x:number,y:number,size:number,tone:string,weight=800,width=1470){
    c.fillStyle=tone
    c.font=weight+' '+size+'px "Outfit Variable","Microsoft JhengHei","Microsoft YaHei",sans-serif'
    c.fillText(txt,x,y,width)
  }
}

function rideLine({meters,lapLength:length,line=0}:RideTicket){
  const n=lapsAt(meters,length),station=zones[zoneAt(meters,length,lines[line])]
  return n?'和大王一起，繞了香港 '+number(n)+' 圈':'這一站，'+station+'。下一班，繼續出發'
}

function serialBars(c:Context,start:number,y:number){
  c.fillStyle='#211f45'
  for(let x=start,i=1;x<start+437;i++){
    const w=2+(i*i*5+i*3)%9
    c.fillRect(x,y,w,83)
    x+=w+4+i%3
  }
}

function perforate(c:Context,width:number,height:number,tear:number){
  c.globalCompositeOperation='destination-out'
  c.fillStyle='black'
  for(let x=6;x<width;x+=27){
    for(const y of [0,height]){
      c.beginPath();c.arc(x,y,6.3,0,2*Math.PI);c.fill()
    }
  }
  for(const x of [0,width]){c.beginPath();c.arc(x,tear,37,0,2*Math.PI);c.fill()}
}

const dateOf=(ride:RideTicket|NightPass)=>String(ride.day).replace(/(....)(..)(..)/,'$1.$2.$3')

// A portrait print has its own composition: retain the red sail or
// tram at the right of each panorama, then set the route above the tear.
function drawCard(c:Context,art:HTMLImageElement,portrait:HTMLImageElement,ride:RideTicket,id:number,code:string){
  const {width:w,height:h}=tall,s=stubs[id],label=lettering(c)
  const {meters,score,look}=ride
  const deep='#211f45',cream='#fff2d1'
  const horizon=782,ah=art.naturalHeight/2,aw=ah*w/horizon
  c.save()
  const paper=c.createLinearGradient(0,790,0,h)
  paper.addColorStop(0,'#fff6e1');paper.addColorStop(.67,'#ffeac4');paper.addColorStop(1,'#fff6dc')
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.drawImage(art,(art.naturalWidth-aw)*(id ? .921 : .812),id*ah,aw,ah,0,0,w,horizon)
  const shade=c.createLinearGradient(0,0,0,horizon)
  shade.addColorStop(0,'#0d093adb');shade.addColorStop(.29,'#1208328a')
  shade.addColorStop(.5,'#150e3900');shade.addColorStop(.66,'#060e2331')
  shade.addColorStop(.84,'#150d33d8');shade.addColorStop(1,'#120c2ff5')
  c.fillStyle=shade;c.fillRect(0,0,w,horizon)
  label('✿  大 王 專 線',55,76,42,'#ffdc93')
  label('MIDNIGHT   MELODY     /     HONG KONG',430,74,32,cream,750,590)
  c.shadowColor='#1305279c';c.shadowBlur=10;c.shadowOffsetY=4
  label('香港環線',47,211,121,cream,900)
  label(rideLine(ride),57,291,53,'#fff4d7',800,971)
  c.shadowColor='transparent';c.shadowOffsetY=0
  lineMap(c,ride,'#ffcf63',true)
  c.fillStyle=s.tab;c.fillRect(0,horizon,w,14)
  c.strokeStyle=s.ink+'18';c.lineWidth=1.3
  for(let i=0;i<22;i++){
    c.beginPath()
    for(let x=0;x<=w;x+=8)c.lineTo(x,805+i*10+Math.sin((x+i*4)*.025)*8)
    c.stroke()
  }
  mug(c,portrait,look,s.ink,182,938,119)
  label('乘客   PASSENGER',345,915,34,s.ink,800)
  label('大王  Melody',340,1003,64,deep,900,370)
  label('里程   DISTANCE',71,1138,36,s.ink)
  label(number(meters)+' m',67,1227,79,deep,900,459)
  label('得分   SCORE',588,1138,36,s.ink)
  label(number(score),584,1227,79,deep,900,425)
  c.strokeStyle=s.ink+'87';c.lineWidth=4;c.setLineDash([16,10])
  c.beginPath();c.moveTo(0,1286);c.lineTo(w,1286);c.stroke()
  label('Nº  '+code+'    /    '+dateOf(ride),64,1379,41,s.ink,800,474)
  serialBars(c,572,1320)
  perforate(c,w,h,1286)
  c.restore()
}

function drawPass(c:Context,art:HTMLImageElement,portrait:HTMLImageElement,ride:RideTicket|null,id:number,code:string){
  const label=lettering(c),s=stubs[id]
  const deep='#211f45',cream='#ffeed0'
  c.save()
  const paper=c.createLinearGradient(0,0,0,840)
  paper.addColorStop(0,'#fff7e1');paper.addColorStop(.68,'#ffebc5');paper.addColorStop(1,'#fff6d5')
  c.fillStyle=paper;c.fillRect(0,0,1760,840)
  c.lineWidth=1.3;c.strokeStyle=s.ink+'18'
  for(let j=-6;j<37;j++){
    c.beginPath()
    for(let x=0;x<1760;x+=10){
      const y=561+j*9+Math.cos((x+j*3)*.038)*19
      c.lineTo(x,y)
    }
    c.stroke()
  }
  c.fillStyle=s.tab;c.fillRect(0,0,1760,89)
  label('✿   大 王 專 線',48,60,44,'#fff5d5')
  label('MIDNIGHT  MELODY    /    HONG KONG',450,58,31,'#ffedc9',700)
  label(ride?'本 趟 車 票':'紀 念 車 票',1258,60,37,'#fff5d5')
  const ah=art.naturalHeight*.5
  c.drawImage(art,0,id*ah+24,art.naturalWidth,ah-46,0,89,1614,464)
  const shade=c.createLinearGradient(0,0,ride?1106:952,0)
  shade.addColorStop(0,'#120e35e3');shade.addColorStop(.56,'#120c3fa4');shade.addColorStop(1,'#120b3700')
  c.fillStyle=shade;c.fillRect(0,88,ride?1106:971,466)
  c.fillStyle=s.tab;c.fillRect(0,553,1760,9)
  if(ride){
    const {meters,score,look}=ride
    label('Nº  '+code+'    /    '+dateOf(ride),60,163,39,s.soft)
    label('香港環線',52,296,116,cream,900)
    label(rideLine(ride),60,372,43,'#ffe6bf',700,923)
    lineMap(c,ride,'#ffce61')
    mug(c,portrait,look,s.ink)
    label('乘客   PASSENGER',284,660,27,s.ink)
    label('大王  Melody',280,740,51,deep,900,344)
    label('里程   DISTANCE',694,660,27,s.ink)
    label(number(meters)+' m',690,740,56,deep,900,268)
    label('得分   SCORE',994,660,27,s.ink)
    label(number(score),990,740,56,deep,900,282)
  }else{
    label('Nº  '+s.code,55,168,45,s.soft,800)
    label(s.line,52,349,129,cream,900)
    label(s.romance,61,457,48,'#ffe2be',700)
    label('從   FROM',56,616,26,s.ink,700)
    label('至   TO',466,616,26,s.ink,700)
    label('乘客   PASSENGER',932,616,26,s.ink,700)
    label('旺 角',53,719,75,deep)
    label('→',305,726,89,s.tab)
    label(s.station,467,719,75,deep)
    label('大 王',930,719,75,deep)
    label('MONG KOK',58,777,32,deep)
    label(s.en,468,777,32,deep)
    label('MELODY  +  1',935,777,32,deep)
  }
  c.save()
  c.translate(1613,840);c.rotate(-Math.PI/2)
  c.fillStyle='#fff0cc';c.fillRect(0,0,840,147)
  c.lineWidth=3;c.strokeStyle=s.ink;c.setLineDash([13,9]);c.beginPath();c.moveTo(0,1);c.lineTo(840,1);c.stroke()
  label('HK  •  '+code,51,95,42,s.ink,800,272)
  serialBars(c,352,35)
  c.restore()
  perforate(c,wide.width,wide.height,420)
  c.restore()
}

// A full book folds both old illustrations around the six service stamps.
// Opened only from a completed collection; no new full-size image to load.
function drawBook(c:Context,art:HTMLImageElement,face:HTMLImageElement,pass:NightPass){
  const {width:w,height:h}=booklet,ah=art.naturalHeight/2
  const label=lettering(c),red='#a52f3c',green='#105b56',cream='#fff1cb'
  c.save()
  c.fillStyle=cream;c.fillRect(0,0,w,h)
  c.fillStyle=green;c.fillRect(0,0,w,85)
  label('✿  大 王 專 線',50,59,41,cream)
  label('MIDNIGHT  MELODY     /     HONG KONG',403,56,34,cream,750,625)
  c.drawImage(art,74,0,ah*w/408,ah,0,85,w,408)
  const shade=c.createLinearGradient(0,0,769,0)
  shade.addColorStop(0,'#0a1135e6');shade.addColorStop(.61,'#100b3696');shade.addColorStop(1,'#100b3600')
  c.fillStyle=shade;c.fillRect(0,85,772,408)
  label('N01   —   N06',56,175,43,'#ffd68d')
  label('全線通行證',50,314,107,cream,900,620)
  label('ALL-LINE   NIGHT   PASS',58,392,38,'#ffdd98')
  c.fillStyle='#ce7841';c.fillRect(0,493,w,10)
  c.strokeStyle='#8c5d371b';c.lineWidth=1.5
  for(let i=0;i<28;i++){
    c.beginPath()
    for(let x=0;x<=w;x+=10)c.lineTo(x,516+i*8+Math.sin(x*.029+i*.23)*8)
    c.stroke()
  }
  mug(c,face,pass.look,green,160,630,93)
  label('乘客   PASSENGER',295,585,30,green)
  label('大王  Melody',291,666,61,'#241638',850,420)
  label('Nº  '+String(pass.races).padStart(4,'0')+'   /   '+dateOf(pass),296,718,29,green)
  c.textAlign='center'
  for(const {id,code} of lines){
    c.save()
    c.translate(140+id*160,854);c.rotate([-.067,.048,-.04,.067,-.049,.042][id])
    const ink=id<3?green:red
    c.strokeStyle=ink;c.lineWidth=6
    c.beginPath();c.roundRect(-67,-76,134,152,12);c.stroke()
    c.lineWidth=2;c.beginPath();c.roundRect(-59,-68,118,136,8);c.stroke()
    label(code,0,-20,36,ink,900)
    c.fillStyle=ink;c.fillRect(-52,-5,104,2)
    label(seals[id],0,47,46,ink,900,110)
    c.restore()
  }
  const tear=976
  c.setLineDash([15,9]);c.strokeStyle=green;c.lineWidth=3
  c.beginPath();c.moveTo(0,tear);c.lineTo(w,tear);c.stroke()
  c.drawImage(art,art.naturalWidth-ah*w/447,ah,ah*w/447,ah,0,993,w,447)
  const dusk=c.createLinearGradient(0,1220,0,h)
  dusk.addColorStop(0,'#0a103700');dusk.addColorStop(1,'#0a1037f2')
  c.fillStyle=dusk;c.fillRect(0,1220,w,220)
  label('霓虹亮起，夜班環線再出發。',w/2,1376,49,cream,750)
  perforate(c,w,h,tear)
  c.restore()
}

export async function renderTicket(canvas:HTMLCanvasElement,ref:Ticket){
  const art=new Image()
  art.src=scenicURL
  const sheet=canvas.parentElement!
  const ink=sheet.querySelector<HTMLCanvasElement>('.postmark')!.getContext('2d')!
  const button=sheet.parentElement!.querySelector<HTMLButtonElement>('[data-do=keep]')!
  button.disabled=true
  const book=passport(ref)?ref:null
  const ride=typeof ref==='number'||passport(ref)?null:ref
  const portrait=new Image()
  if(ride||book)portrait.src=looksURL
  await Promise.all([art.decode(),document.fonts.ready,(ride||book)&&portrait.decode()])
  if(!sheet.isConnected)return
  const c=canvas.getContext('2d')!
  const laps=ride?lapsAt(ride.meters,ride.lapLength):0
  const station=ride?zoneAt(ride.meters,ride.lapLength,lines[ride.line??0]):0
  const id=typeof ref==='number'?ref:Number(laps>0||station===2)
  const s=stubs[id]
  const code=ride?String(ride.races).padStart(4,'0'):s.code
  const stock=book?booklet:canvas.width===tall.width?tall:wide
  if(book)drawBook(c,art,portrait,book)
  else if(ride&&stock===tall)drawCard(c,art,portrait,ride,id,code)
  else drawPass(c,art,portrait,ride,id,code)
  stamp(ink,book?'#a52f3c':s.ink,book?'全線':!ride?s.station:laps?number(laps)+' 圈':zones[station],ride)
  sheet.classList.add('printed')

  // Resolve the seal at its final position offscreen. The native image
  // also supports touch-and-hold saving when the browser offers it.
  const print=document.createElement('canvas')
  print.width=canvas.width;print.height=canvas.height
  const copy=print.getContext('2d')!
  copy.drawImage(canvas,0,0)
  copy.drawImage(ink.canvas,stock.x,stock.y)
  const blob=await new Promise<Blob|null>(resolve=>print.toBlob(resolve,'image/png'))
  if(!sheet.isConnected)return
  if(!blob)throw Error('票面未能生成')
  sheet.querySelector('img')!.src=URL.createObjectURL(blob)
  button.disabled=false
}

export function keep(photo:HTMLImageElement,ref:Ticket){
  const link=document.createElement('a')
  const variant=photo.parentElement!.classList.contains('tall')?'-明信片':''
  link.download=passport(ref)?'大王专线-全线通行证.png':typeof ref==='number'?
    '大王的夜跑-'+milestones[ref]+'m.png':`香港环线-第${ref.races}趟-${ref.meters}m${variant}.png`
  link.href=photo.src
  link.click()
}
