import * as T from 'three'
import {box,cyl,glow,line,mesh,oval,patch,ring} from './model'
import type {Ctx} from './model'
import {Atlas,rect,text} from './signs'
import {TAU} from '../math'
import {paintFoliage,planter} from './banyan'
import {streetPrints,drinks} from './hawkers'
import {tenant,wrap} from './addresses'
import {menus} from './menus'
import type {Shopline} from './shopline'

const metal=0x4b5576,mid=0x283552,iron=0x141830,tin=0x999198
const bulb=glow(0xffd079,2.98), ruby=glow(0xf03145,2.66),ice=glow(0x72ddfb,1.93)
const gold=0xd29e4e,wood=0x8b4f3d

function tube(c:Ctx,d:string,ink:string,thickness=11){
  const p=new Path2D(d)
  c.save()
  c.shadowColor=ink
  c.lineCap='round'
  c.lineJoin='round'
  c.strokeStyle=ink
  c.shadowBlur=17
  c.lineWidth=thickness
  c.stroke(p)
  c.lineWidth=thickness*.31
  c.strokeStyle='#fff3de'
  c.shadowBlur=0
  c.stroke(p)
  c.restore()
}
// Pin each crest to its business rather than to a building template.
// The cut-out pawnshop bat, aquarium fish, flower and bowl retain their
// original tube paths. The other badges use printed, unlit enamel.
const seals:[number,string,string,string,string][]=[
  [3,'#3d263a','#ffbe83','VINYL','M190 153 V62 L280 46 V133 M190 149 C94 112 102 231 182 185 Q190 178 190 153 M280 126 C198 102 192 213 269 168 Q280 156 280 126'],
  [25,'#83232d','#ffd578','花燈','M136 85 Q191 67 242 85 M180 57 H202 M154 86 C53 120 116 226 190 209 C276 220 315 111 227 86 M190 83 V214 M155 91 Q133 138 161 202 M224 91 Q244 138 218 202 M167 222 H212'],
  [38,'#1a5245','#ffc48c','FLORA','M186 157 C156 95 169 61 190 48 C218 72 226 99 192 157 M201 152 Q232 77 284 97 Q272 151 201 152 M182 152 Q109 148 99 94 Q149 82 182 152 M188 222 Q117 236 89 178 Q151 156 188 222 M196 222 Q220 164 293 177 Q268 237 196 222 M190 148 V222'],
  [10,'#243147','#edbb6e','FILM','M84 96 H137 L159 69 H222 L241 96 H295 V217 H84 Z M145 154 A44 44 0 1 1 234 154 A44 44 0 1 1 145 154 M257 117 H276'],
  [36,'#23364d','#9bded4','JAZZ','M69 159 H129 L171 119 V199 L129 159 M171 119 Q197 71 253 71 L297 231 Q202 228 171 199 M127 167 L111 221 H83 L94 166'],
  [37,'#954f4e','#fff0c6','ICES','M118 132 Q105 86 160 89 Q190 22 228 90 Q276 84 265 135 Z M134 145 L190 226 L250 144 M160 145 L214 188 M205 145 L168 188'],
  [57,'#182848','#8fb9ff','BLUE ROSE','M188 208 Q87 158 120 100 Q146 44 199 72 C239 32 305 118 250 155 Q220 188 188 151 Q149 121 191 100 Q222 94 226 122 M188 203 Q248 171 270 193 Q238 236 193 213'],
  [50,'#16554e','#fce595','JADE','M121 141 A68 68 0 1 1 257 141 A68 68 0 1 1 121 141 M158 141 A31 31 0 1 1 220 141 A31 31 0 1 1 158 141 M190 80 V43']
]
function badges(a:Atlas){
  for(const [id,bg,ink,title,path] of seals){
    a.add('crest'+id,144,144,c=>{
      c.scale(144/378,144/378)
      rect(c,6,6,366,366,183,bg)
      c.strokeStyle=ink;c.lineWidth=6
      c.beginPath();c.arc(189,189,166,0,TAU);c.stroke()
      c.lineCap='round';c.lineJoin='round';c.lineWidth=13
      c.stroke(new Path2D(path))
      text(c,title,189,273,42,ink,205,700)
    })
  }
}
// In travel order, with wayfinding for the flower arch, Jordan bridge,
// old clock and ferry on the approach, not a block after passing them.
const roads=[
  ['彌敦道','Nathan Road'],['西洋菜南街','Sai Yeung Choi St. South'],['亞皆老街','Argyle Street'],
  ['通菜街','Tung Choi Street'],['花園街','Fa Yuen Street'],['花墟道','Flower Market Road'],
  ['太子道西','Prince Edward Road West'],['洗衣街','Sai Yee Street'],['水渠道','Nullah Road'],
  ['旺角道','Mong Kok Road'],['奶路臣街','Nelson Street'],['豉油街','Soy Street'],
  ['眾坊街','Public Square Street'],['廟街','Temple Street'],['上海街','Shanghai Street'],
  ['甘肅街','Kansu Street'],['北海街','Pak Hoi Street'],['吳松街','Woosung Street'],
  ['寧波街','Ning Po Street'],['新填地街','Reclamation Street'],['西貢街','Saigon Street'],
  ['南京街','Nanking Street'],['佐敦道','Jordan Road'],['寶靈街','Bowring Street'],
  ['梳士巴利道','Salisbury Road'],['星光大道','Avenue of Stars'],['中間道','Middle Road'],
  ['太空館','Space Museum'],['文化中心','Cultural Centre'],['鐘樓','Clock Tower'],
  ['漢口道','Hankow Road'],['北京道','Peking Road'],['海防道','Haiphong Road'],
  ['天星碼頭','Star Ferry Pier'],['廣東道','Canton Road'],['九龍公園徑','Kowloon Park Drive']
]
const flats=['美華大廈','德安樓','永盛樓','安怡閣','明月居','昌榮大廈','利昌樓','永泰樓','青松樓','新興閣','好景大廈','富明樓',
  '金星樓','萬安閣','紫荊樓','雙福大廈','景和樓','和豐樓','疊翠居','寶麗樓','樂天大廈','榮安樓','常悅樓','碧天閣']
const adverts=[
  ['飛越香港','HONG KONG AFTER DARK','#942442','#ffd09e'],['今晚見','MEET ME AT MIDNIGHT','#18426a','#9fead7'],
  ['花開半島','KOWLOON IN BLOOM','#6b2338','#ffb798'],['風從海上來','OCEAN BREEZE','#1b555c','#ede5b9'],
  ['電台之夜','MIDNIGHT ON AIR','#773628','#ffcb85'],['一杯半糖','HALF SUGAR','#80343e','#ffe0c5'],
  ['維港夜航','NIGHT FERRY','#182953','#a7eced'],['霓虹夜跑','MIDNIGHT MELODY','#503365','#ffcb75']
]
export function makeEstate(){
  const a=new Atlas(2048,1.024,true)
  badges(a)
  a.add('crest29',152,216,c=>{
    c.translate(18,0);c.scale(116/380,216/529)
    const edge='M190 26 L243 61 Q318 41 356 91 L307 105 L320 123 L298 154 Q348 227 301 344 Q278 415 213 448 L212 495 L166 495 L166 448 Q85 404 68 335 Q37 229 84 154 L59 123 L71 105 L23 91 Q76 39 137 61 Z'
    c.fillStyle='#421829';c.fill(new Path2D(edge))
    tube(c,edge,'#ffcf56',14)
    tube(c,'M75 103 L111 85 L136 101 L191 64 L243 101 L270 85 L306 100 M85 154 Q190 112 298 154','#50ff97')
    tube(c,'M97 180 Q190 135 282 180 Q341 336 190 430 Q35 336 97 180','#fd374b',14)
    text(c,'押',192,290,188,'#ffd578',195)
  })
  for(const [j,id] of [18,58,1,9].entries())a.add('crest'+id,144,144,c=>{
    const w=378,h=378
    c.scale(144/w,144/h)
    const x=w/2
    const hi=['#ffc845','#3ef3d7','#fc4f89','#74dcff'][j]
    rect(c,7,7,w-14,h-14,x,['#58193a','#113834','#3f1a4d','#122954'][j])
    for(const r of [165,177]){
      c.beginPath();c.arc(x,x,r,0,TAU)
      c.strokeStyle=r===165?'#fdefc3':hi;c.lineWidth=r===165?3.2:11;c.stroke()
    }
    if(!j){
      tube(c,'M74 192 Q190 159 303 192 Q190 222 74 192 Q108 282 189 289 Q267 280 303 192 M151 293 L228 293','#ff7331',13)
      tube(c,'M135 158 C166 126 95 123 141 82 M193 158 C222 119 156 123 197 72 M261 189 L318 98 M238 185 L288 85','#ffe077',10)
    }else if(j===1){
      tube(c,'M85 136 H244 V183 Q232 240 164 234 Q94 237 85 181 Z M247 148 C331 121 313 203 248 200 M124 114 Q97 90 129 67 M170 114 Q143 90 173 67','#f7df94',12)
      text(c,'LATTE',188,278,39,hi,215)
    }else if(j===2){
      for(let i=0;i<5;i++){
        c.save();c.translate(x,x-16);c.rotate(i*TAU/5)
        tube(c,'M0 -15 C-150 -155 150 -155 0 -15',hi,10);c.restore()
      }
      text(c,'BLOOM',188,310,31,'#ffdb74',182)
    }else{
      tube(c,'M71 193 Q110 119 236 186 L294 117 L291 238 L236 210 Q110 278 71 193 M154 145 Q173 103 197 135 M128 176 L120 196 L129 214',hi)
      text(c,'鮮',180,286,60,'#ff9f6e',86)
    }
  })
  for(const [n,[zh,en]] of roads.entries()){
    a.add('road'+n,216,58,c=>{
      const w=456,h=122
      c.scale(216/w,58/h)
      rect(c,0,0,w,h,12,'#edeee7')
      rect(c,4,4,w-8,h-8,8,'#1b3248')
      rect(c,9,9,w-18,h-18,5,'#fbf4d9')
      const pier=[25,27,28,29,33].includes(n)
      c.fillStyle='#212e48'
      c.fill(new Path2D(pier?'M423 62 L368 31 L368 94 Z':'M33 62 L88 31 L88 94 Z'))
      text(c,zh,pier?199:257,40,54,'#14223d',299)
      text(c,en,pier?199:257,89,34,'#162039',309)
    })
  }
  menus(a)
  for(const [n,title] of flats.entries()){
    a.add('flat'+n,160,34,(c,w,h)=>{
      rect(c,0,0,w,h,0,'#142128')
      text(c,title,80,18,27,'#c6a57c',139,600)
    })
  }
  for(const [n,[title,en,bg,ink]] of adverts.entries()){
    a.add('roof'+n,246,94,(c,w,h)=>{
      const wash=c.createLinearGradient(0,0,w,h)
      wash.addColorStop(0,bg);wash.addColorStop(1,ink)
      rect(c,0,0,w,h,0,wash)
      rect(c,3,3,w-6,h-6,0,bg)
      text(c,[...title].join(' '),123,36,42,ink,212,900)
      text(c,en,123,74,15,'#ffefcf',212,700,'Arial')
    })
  }
  streetPrints(a)
  paintFoliage(a)
  drinks(a)
  return a
}

// The top silhouette matters on the climb: condensers, tanks, roof parapets,
// advertising gantries and old domestic aerials break up the roofline.
export function rooftop(g:T.Group,a:Atlas,print:Shopline,x:number,h:number,z:number,id:number,advert:boolean){
  const s=Math.sign(x),cx=x+s*2.96
  const edge=0x48516b
  for(const k of [-1,1]){
    box(g,edge,cx+s*2.879*k,h+.241,z,.145,.49,7.91)
    box(g,mid,cx,h+.247,z+k*3.861,5.703,.512,.148)
  }
  const p=cx+s*1.078
  box(g,mid,p,h+.713,z-1.321,2.766,1.438,2.712)
  box(g,edge,p,h+1.455,z-1.321,2.886,.16,2.918)
  box(g,metal,p-s*1.396,h+.603,z-1.336,.041,1.164,.862)
  for(let j=0;j<2;j++){
    const q=cx-s*1.641,b=z-1.478+j*1.479
    box(g,tin,q,h+.35,b,1.158,.741,1.285)
    cyl(g,iron,q,h+.731,b,.444,.058,10)
    for(let m=0;m<4;m++)box(g,metal,q,h+.783,b-.27+m*.178,.718,.04,.045)
  }
  // The stairwell has one little window. The parapet is not an ad slot
  // unless this block was specifically chosen for a skyline sign.
  box(g,id%4===1?bulb:iron,p,h+.909,z+.061,.988,.429,.04)
  box(g,tin,p,h+.931,z+.096,.061,.479,.038)
  if(!advert&&id%3===0){
    cyl(g,metal,cx,h+.581,z+1.94,.68,1.14,9)
    cyl(g,tin,cx,h+1.495,z+1.94,.998,1.65,12)
    cyl(g,mid,cx,h+2.418,z+1.94,.417,.289,12,1.153)
    for(let i=0;i<3;i++)cyl(g,mid,cx,h+.76+i*.706,z+1.94,1.015,.064,12)
    cyl(g,metal,p,h+2.549,z-1.804,.059,3.766,6)
    for(let j=0;j<3;j++)box(g,tin,p,h+3.61+j*.246,z-1.804,1.292,.047,.033)
    oval(g,ruby,p,h+4.433,z-1.804,.104,.131,.104,true)
  }else if(advert){
    for(let j=-1;j<=1;j++){
      box(g,mid,cx+j*2.172,h+1.978,z+2.55,.152,3.911,.144)
      line(g,metal,[[cx+j*2.172,h,z+.777],[cx+j*2.172,h+2.427,z+2.56]],.079,1,4)
    }
    box(g,iron,cx,h+2.663,z+2.71,5.826,2.262,.178)
    box(g,id%2?ice:bulb,cx,h+1.496,z+2.752,5.816,.076,.127)
    print.skyline(block=>'roof'+wrap(block,8),cx,h+2.663,z+2.81,5.741,2.19)
  }else if(id%3===1){
    // Laundry rail on older walk-ups. A second line tilts with the roof.
    for(const k of [-1,1]){
      cyl(g,metal,cx+1.85*k,h+1.181,z+1.88,.04,2.35,6)
      box(g,iron,cx+k*1.85,h+.142,z+1.88,.379,.212,.532)
    }
    line(g,metal,[[cx-1.85,h+2.31,z+1.88],[cx,h+2.166,z+1.89],[cx+1.85,h+2.31,z+1.88]],.029,6,4)
    for(let i=0;i<4;i++){
      const xx=cx-1.224+i*.786
      const h0=.765+.221*Math.sin(i*1.872+id)
      const yy=h+2.161+.061*Math.abs(i-1.51)
      const cloth=[0xb1bec6,0x447987,0xa25c4c,0xeac689][(id+i)%4]
      box(g,cloth,xx,yy-h0*.477,z+1.962,.647,h0,.053).rotation.x=-.16
      box(g,0x6582aa,xx,yy-.065,z+1.856,.632,.156,.044)
    }
    for(let i=0;i<3;i++)a.stamp(g,'bough0',cx+.95*i-1,h+.792,z+2.898,1.615,1.312,i*2.16)
  }else{
    box(g,tin,cx+.521,h+.277,z+1.751,1.49,.616,2.44)
    for(let i=0;i<5;i++)box(g,mid,cx+.521,h+.611,z+.786+i*.467,1.25,.047,.181)
    for(let j=-1;j<=1;j+=2){
      cyl(g,tin,p,h+2.241,z-1.321+.72*j,.221,1.71,8)
      cyl(g,mid,p,h+3.168,z-1.321+.72*j,.288,.143,8)
    }
  }
}

export function disc(g:T.Group,print:Shopline,x:number,y:number,z:number,roll:number){
  const pole=x-Math.sign(x)*1.224
  for(const k of [-1,1])box(g,iron,(x+pole)*.5,y+k*.469,z,1.312,.084,.116)
  for(const r of [-1,1]){
    print.picture(block=>'crest'+tenant(block,roll),pole,y,z+r*.066,1.948,1.948,r===1?0:Math.PI)
  }
}

// Base fabric, woven contrast, panel count, projection and scallop depth.
// The last three cuts belong to stores with an enamel medallion.
const canvasCuts=[
  [0x932c42,0xd9bd95,9,1.3,.105], [0x195950,0x195950,7,1.19,0],
  [0x9c522d,0xd8be8d,7,1.427,0], [0x243659,0x243659,9,1.1,.088],
  [0x744050,0xc2a390,13,1.17,.075], [0xaa6235,0xaa6235,5,1.49,0],
  [0x1c4f4a,0xb5b395,11,1.259,.11], [0x376883,0xb5c0b9,7,1.431,.081],
  [0x822934,0x822934,9,1.27,.103]
]
export function awning(g:T.Group,x:number,z:number,n:number,w:number,h:number) {
  const [base,trim,count,reach,dip]=canvasCuts[n]
  const s=Math.sign(x),edge=x-s*reach
  const hem=h-.126,dz=w*(n<6?.872:.766)/count
  const angle=.263
  const panels=base===trim?1:count
  for(let i=0;i<panels;i++){
    const width=count*dz/panels,zz=z+(i-(panels-1)*.5)*width
    box(g,i%2?trim:base,(x+edge)*.5,hem+.134*reach,zz,reach/Math.cos(angle),.061,width).rotation.z=s*angle
  }
  if(dip>0){
    for(let i=0;i<count;i++){
      const valance=patch(6,1,(u,v)=>[
        edge-s*.025,hem+.029-(1-v)*(.206+dip*Math.sin(Math.PI*u)),z+(i+u-count*.5)*dz
      ],s<0)
      mesh(g,valance,i%2?trim:base)
    }
  }else{
    box(g,base,edge,hem-.103,z,.068,.263,dz*count)
    box(g,ivoryPaint,edge-s*.033,hem-.184,z,.013,.034,dz*count)
  }
  for(const i of [-1,1]){
    const at=z+i*(dz*count*.5-.143)
    line(g,metal,[[x,h-.576,at],[edge,hem-.031,at]],.044,1,4)
  }
}

function bench(g:T.Group,x:number,z:number){
  for(let i=0;i<3;i++){
    box(g,wood,x+i*.203,.58,z,.181,.102,2.374)
    box(g,wood,x+.501,.764+i*.154,z,.093,.131,2.374)
  }
  for(const j of [-1,1]){
    box(g,iron,x+.19,.361,z+j*.967,.657,.523,.082)
    box(g,iron,x+.549,.8,z+j*.967,.085,.693,.077)
  }
}
function recycle(g:T.Group,x:number,z:number){
  cyl(g,0xee7124,x,.528,z,.296,.834,10,.246)
  cyl(g,0xf78c26,x,1.036,z,.237,.183,10,.319)
  cyl(g,iron,x,.927,z,.308,.086,10)
  cyl(g,iron,x,1.137,z,.133,.041,10)
  cyl(g,0xefe6cf,x,.774,z,.307,.082,10)
}
const poster=(block:number)=>'print'+wrap(block,12)
export function promenade(g:T.Group,a:Atlas,print:Shopline,z:number,id:number){
  const x=7.966
  if(id%3===0){
    bench(g,x-.477,z-.551)
    recycle(g,x-.761,z-2.465)
  }else if(id%3===1)planter(g,a,x,z)
  else {
    box(g,iron,x,1.442,z,.229,2.692,.219)
    box(g,metal,x,1.775,z,.329,1.863,1.195)
    print.picture(poster,x-.171,1.763,z,1.051,1.763,-Math.PI/2)
    box(g,bulb,x,2.736,z,.527,.082,1.213)
    cyl(g,metal,x,.179,z,.461,.179,8)
  }
}

type Fitting='poster'|'planter'|'drinks'|'cabinet'|'postbox'|'rack'|'bollards'
export function sidewalk(g:T.Group,a:Atlas,print:Shopline,x:number,z:number,n:Fitting){
  const s=Math.sign(x)
  if(n==='poster'){
    const xx=x-s*.781
    box(g,iron,xx,.747,z,1,.962,.171)
    box(g,metal,xx,.313,z,1.123,.183,.621)
    print.picture(poster,xx,.766,z+.096,.619,.891)
    recycle(g,x-s*.626,z+1.464)
  }else if(n==='planter'){
    planter(g,a,x-s*.698,z)
  }else if(n==='drinks'){
    const p=x-s*.675
    box(g,0x852836,p,1.252,z,1.129,2.277,1.671,.062)
    box(g,ivoryPaint,p,2.396,z,1.249,.123,1.754)
    a.stamp(g,'drinks',p-s*.574,1.209,z,1.427,2.119,-s*Math.PI*.5)
    box(g,bulb,p-s*.573,2.312,z,.053,.053,1.41)
    print.picture(poster,p,1.286,z+.843,.937,1.706)
  }else if(n==='cabinet'){
    const p=x-s*1.066
    box(g,mid,p,.602,z,.659,1.071,.777)
    box(g,gold,p,1.136,z,.735,.142,.861)
    for(let i=0;i<4;i++)box(g,tin,p-s*.336,.874-i*.113,z,.027,.048,.574)
    cyl(g,metal,p,1.366,z,.069,.538,6)
  }else if(n==='postbox'){
    const p=x-s*.94,letter=0x176151
    box(g,iron,p,.216,z,.612,.206,.839)
    box(g,letter,p,.858,z,.567,1.193,.793,.046)
    box(g,0x23806d,p,1.481,z,.674,.121,.884,.046)
    for(const k of [-1,1]){
      box(g,iron,p-s*.286,1.237,z+k*.184,.038,.068,.315)
      box(g,k>0?0xf1d5a3:0x8ebec5,p-s*.287,1.079,z+k*.184,.03,.147,.226)
    }
    box(g,0xb5c49a,p,.526,z,.578,.041,.809)
  }else if(n==='rack'){
    for(const k of [-1,1]){
      const zz=z+k*.435
      line(g,tin,[[x-s*.476,.112,zz],[x-s*.476,.754,zz],[x-s*.601,.891,zz],
        [x-s*1.247,.891,zz],[x-s*1.38,.754,zz],[x-s*1.38,.112,zz]],.039,9,5)
    }
  }else{
    for(const i of [-1,1]){
      cyl(g,ruby,x-s*.71,.521,z+i*.53,.111,.842,8)
      cyl(g,ivoryPaint,x-s*.71,.726,z+i*.53,.119,.127,8)
    }
  }
}
const ivoryPaint=0xf1dfbd
