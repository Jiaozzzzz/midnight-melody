import * as T from 'three'
import {shape,type Solid} from '../route'
import {bake,box,cyl,glow,group,line,oval,ring,shadow,surface} from './model'
import {Atlas,vehicleDecals} from './signs'
import {cab,glassPanel,windowAt} from './cabin'
import {halo} from './halation'
import {metro} from './metro'
import {taxi} from './taxi'
import {wheel,enamel,busRoof,incline} from './coachwork'

const black=0x171729, gold=0xf29739, pale=0xffe7bc, red=0xec1934
const chrome=surface(0xb8ceeb,.31,.41)
const glass=surface(0x1a3753,.22,.23)
const lamp=glow(0xffefd6,3.87),brake=glow(0xff231b,3.2)
const amber=glow(0xffb439,3.4),tube=glow(0xffda9f,1.93)
const lite=glow(0x78d9ff,1.85),positionGold=glow(0xffc578,2.1)
function headlamp(g:T.Group,x:number,y:number,z:number,r:number,back=false) {
  cyl(g,black,x,y,z,r*1.3,.08).rotation.x=Math.PI/2
  ring(g,chrome,x,y,z+.045,r*1.09,r*.126,16)
  oval(g,back?brake:lamp,x,y,z+.06,r,r,r*.26,true)
}
function tramOrBus(a:Atlas,isBus:boolean,service:number){
  const kind=isBus?'bus':'tram', g=new T.Group()
  const {w,h,d}=shape[kind]
  const suffix=service||''
  const finish=enamel((isBus?[0xca1527,0x1c4286,0xa63342]:[0x08715b,0x993647,0x264f8d])[service],.381,.179)
  const top=enamel((isBus?[0xdc2e29,0xf6ba3b,0xefe2d3]:[0xeed5a5,0xffce7d,0x96dee8])[service],.409,.123)
  const x=w*.5,z=d*.5
  const lining=isBus?black:0x42332c
  box(g,black,0,.407,0,w-.27,.52,d-.295,.16)
  box(g,lining,0,h*.534,0,w-.147,h-.547,d-.134,.088)
  box(g,finish,0,.905,0,w,.991,d,.115,2)
  box(g,glass,0,1.906,0,w-.034,1.387,d-.044,.138,2)
  box(g,top,0,2.864,0,w,.69,d,.099,2)
  box(g,glass,0,h-.838,0,w-.041,1.39,d-.035,.127)
  box(g,top,0,h-.102,0,w,.227,d,.087,2)
  if(!isBus){
    box(g,finish,0,3.228,0,w-.011,.18,d-.011,.046)
    box(g,0xca9a57,0,3.182,0,w+.019,.041,d+.041,.018)
  }
  for(const y of [1.227,2.53,h-1.43,h-.226]){
    box(g,isBus?black:finish,0,y,0,w+.018,.072,d+.024,.02)
  }
  for(const j of [-1,1]){
    for(const y of [1.88,h-.847]){
      const posZ=j*(z-.01)
      const upper=y>2.5
      const topDeck=isBus&&upper
      const idx=upper?(isBus?[cab.cat,cab.passengers,cab.tramSide]:[cab.passengers,cab.cat,cab.metroSide])[service]:
        (isBus?cab.bus:cab.tram)
      box(g,black,0,y,posZ,w-.17,1.17,.031,.012)
      const inset=service===2?.108:service===1?.031:0
      glassPanel(g,idx,(u,v)=>{
        const rise=isBus?.103:.038
        const bow=(1-(u*2-1)**2)*rise
        return [(u-.5)*(w-.274)*j,y+(topDeck?.061:0)+(v-.5)*(topDeck?1.007:1.082),posZ+j*(.034+bow)]
      },[inset,.02,1-inset,.982],6)
      for(const s of [-1,1]){
        box(g,isBus?black:top,x*s*.896,y,posZ+j*.053,.065,1.169,.075)
        box(g,finish,x*s*.953,y,posZ-j*.061,.123,1.2,.134,.02)
        if(upper&&!isBus){
          box(g,0xa56834,.605*s,y,posZ+j*.074,.047,1.093,.041)
          box(g,0xf9cf87,.614*s,y,posZ+j*.098,.013,1.077,.013)
        }
        if(!upper){
          const lift=j*(isBus?.155:.096)
          line(g,black,[[s*.121,y-.537,posZ+lift],[s*.59,y-.138,posZ+lift]],.016,1,4)
          line(g,black,[[s*.446,y-.461,posZ+lift],[s*.783,y+.211,posZ+lift]],.022,1,4)
        }
      }
      if(!isBus||!upper)box(g,isBus?black:finish,0,y,posZ+j*(isBus?.146:.077),.046,1.137,.037)
      box(g,isBus?black:top,0,y-(topDeck?.452:.547),posZ+j*.047,w-.16,.063,.064)
      if(!isBus)box(g,finish,0,y+.364,posZ+j*.086,w-.243,.037,.031)
      box(g,lining,0,y+.514,posZ+j*.094,w-.177,.029,.097)
      if(upper){
        for(const k of [-1,1])box(g,positionGold,k*x*.818,h-.121,posZ+j*.013,.206,.049,.047,.017)
      }
    }
    box(g,black,0,2.857,z*j,w-.127,.631,.062,.026)
    box(g,isBus?black:finish,0,3.152,z*j,w-.05,.068,.126,.022)
    if(!isBus){
      box(g,finish,0,h+.167,(z-.315)*j,.621,.365,.155,.061)
      a.stamp(g,'car'+service,0,h+.176,(z-.23)*j,.53,.312,j===1?0:Math.PI)
      for(const k of [-1,1]){
        line(g,chrome,[[k*.261,h-.057,(z-.32)*j],[k*.261,h+.21,(z-.31)*j]],.019,1,4)
      }
    }
    a.stamp(g,kind+suffix,0,2.858,(z+.035)*j,w-.22,.49,j===1?0:Math.PI)
  }
  for(const s of [-1,1]){
    const face=x*s
    for(const y of [1.88,h-.84]){
      const count=isBus?8:9,spacing=(d-.31)/count
      for(let k=0;k<count;k++){
        const zz=-z+.155+(k+.5)*spacing
        box(g,black,face,y,zz,.055,1.16,spacing-.036)
        const c=(k+service*3+(y>2.5?3:0)+(s>0?1:0))%8
        const picture=[cab.tramSide,cab.tramSide,cab.metroSide,cab.metroSide,cab.cat,cab.passengers,cab.tramSide,cab.metroSide][c]
        const col=(c%2)*.461
        windowAt(g,picture,face+s*.042,y+.018,zz,spacing-.125,1.022,s*Math.PI*.5,[.023+col,.148,.513+col,.961])
        box(g,finish,face+.055*s,y+.319,zz,.014,.039,spacing-.12)
        box(g,top,face+.05*s,y,zz-spacing/2,.039,1.221,.06)
      }
    }
    for(const zz of [z-1.135,isBus?-.698:-z+1.123]){
      box(g,black,face+s*.076,1.39,zz,.053,2.489,1.235)
      for(const j of [-1,1]){
        box(g,glass,face+s*.119,1.46,zz+j*.287,.044,2.099,.493)
        windowAt(g,cab.metroSide,face+s*.151,1.708,zz+j*.287,.464,1.367,s*Math.PI*.5,[.511+j*.107,.048,.718+j*.107,.943])
        box(g,gold,face+s*.157,1.373,zz+j*.102,.014,.621,.036)
        box(g,tube,face+s*.167,2.411,zz+j*.287,.017,.061,.443)
      }
    }
    box(g,isBus?0xbaaf84:0xd9b971,face,.58,0,.08,.062,d-.21)
    box(g,lining,face,.425,0,.087,.106,d-.236)
    for(const k of [-1,1]){
      const end=k*(z-.966)
      box(g,black,face+s*.034,2.873,end,.127,.414,1.466,.051)
      if(isBus)a.stamp(g,'side'+service,face+s*.104,2.872,end,1.404,.379,s*Math.PI*.5)
      else{
        a.stamp(g,'car'+service,face+s*.103,2.878,end,.55,.345,s*Math.PI*.5)
        for(const a of [-1,1])box(g,0xb58d57,face+s*.107,2.856,end+a*.521,.017,.043,.279)
      }
      box(g,amber,face+s*.051,.722,end,.043,.056,.164)
    }
    a.stamp(g,'ad'+suffix,s*(x+.065),2.835,0,5.88,.546,s*Math.PI/2)
    for(const zp of isBus?[2.6,-2.18,-3.35]:[2.52,-2.52])wheel(g,s*(x-.071),.47,zp,.452)
    for(const j of [1,-1]){
      if(s<0)box(g,chrome,0,.46,z*j,w+.035,.146,.193,.055)
      box(g,black,.8*s,.892,z*j,.541,.312,.102,.044)
      if(j>0&&isBus){
        box(g,chrome,.792*s,.916,z+.056,.497,.257,.063,.028)
        box(g,black,.781*s,.912,z+.088,.477,.221,.044,.021)
        for(let k=0;k<2;k++){
          const u=(.679+.171*k)*s
          cyl(g,lamp,u,.908,z+.123,.072,.019,12).rotation.x=Math.PI/2
          ring(g,chrome,u,.908,z+.135,.077,.011,13)
        }
        box(g,lamp,.793*s,1.012,z+.127,.433,.023,.019)
      }
      else if(j>0)headlamp(g,.729*s,.897,z+.041,.119)
      else box(g,brake,.792*s,.894,-z-.062,.346,.156,.034,.012)
      box(g,amber,s*.988,.899,j*(z+(isBus?.123:.059)),.087,.155,.044)
      halo(g,.741*s,.898,j*(z+.115),j>0?0xffda8b:0xff161d,j>0?1.078:.701,j>0?.427:.421)
      box(g,isBus?chrome:pale,s*.968,.661,j*(z+.012),.08,.144,.036)
    }
    line(g,black,[[s*x,2.33,z-.088],[s*(x+.21),2.312,z+.09],[s*(x+.187),2.033,z+.233]],.034,6)
    box(g,finish,s*(x+.178),2.039,z+.225,.122,.29,.105,.05)
  }
  a.stamp(g,'fplate'+service,0,.723,z+.039,.595,.154)
  a.stamp(g,'p'+suffix,0,.758,-z-.038,.595,.154,Math.PI)
  if(isBus){
    box(g,black,0,1.164,z,1.085,.099,.045)
    for(let i=0;i<3;i++)box(g,black,0,.947+i*.066,z+.012,1.009,.033,.046)
    box(g,chrome,0,.558,z+.013,w*.925,.09,.038)
    busRoof(g,h)
    for(let i=0;i<7;i++)box(g,black,0,.931+i*.046,-z-.024,1.002,.022,.058)
    box(g,black,0,.565,z+.047,.954,.051,.086,.02)
  }else{
    headlamp(g,0,1.024,z+.027,.164)
    halo(g,0,1.024,z+.149,0xffeada,1.083,.645)
    for(const s of [-1,1]){
      line(g,chrome,[[.98*s,.567,z+.062],[.855*s,.548,z+.079],[.331*s,.546,z+.077],[.287*s,.696,z+.082]],.021,4,5)
      box(g,pale,x*s,.708,0,.09,.045,d-.403)
      box(g,finish,x*s,h-.222,0,.086,.071,d-.352)
    }
    const battens=0x655341
    box(g,0xc1bba8,0,h+.014,0,2.113,.039,9.728,.018)
    for(const side of [-1,1]){
      box(g,battens,side*.748,h+.051,-.064,.096,.06,9.265)
      box(g,finish,side*x,h-.277,0,.053,.079,d-.264)
      for(let j=0;j<4;j++){
        const zz=j*1.96-2.912
        box(g,battens,side*.749,h+.076,zz,.169,.089,.218)
        box(g,chrome,side*.746,h+.126,zz,.07,.036,.083)
      }
      line(g,black,[[side*.224,h+.095,.529],[side*.092,h+.561,-.46],[0,h+.647,-.584]],.028,4,4)
    }
    box(g,black,0,h+.141,.065,.402,.168,1.031,.052)
    for(let i=0;i<4;i++)box(g,battens,0,h+.041,-3.55+i*2.23,2.022,.04,.094)
    line(g,black,[[0,h+.181,.314],[0,h+.652,-.543],[0,h+2.781,-3.811]],.032,5,6)
    box(g,chrome,0,h+2.78,-3.826,.411,.073,.192,.023)
  }
  return g
}

function gate(a:Atlas,low:boolean) {
  const g=new T.Group(),height=low?.633:1.911
  const rail=low?g:group(g)
  if(!low)rail.name='clearance'
  for(const s of [-1,1]){
    const x=1.158*s
    box(g,black,x,.076,0,.401,.141,.67,.043)
    box(g,gold,x,height*.5,0,.135,height,.142)
    if(!low){
      // An inner chrome section travels with the sign, inside the fixed posts.
      box(rail,chrome,x,height-.477,0,.088,.714,.09)
    }
    box(rail,black,x,height+.363,0,.187,.095,.131)
    cyl(rail,chrome,x,height+.421,0,.104,.046,12)
    cyl(rail,amber,x,height+.493,0,.082,.143,12,.091)
    oval(rail,amber,x,height+.566,0,.081,.047,.081,true)
    for(let j=0;j<3;j++)cyl(rail,0xef8321,x,height+.457+j*.039,0,.092,.011,12)
    halo(rail,x,height+.501,.072,0xff9e28,.873,.962)
    cyl(g,chrome,x,.172,0,.129,.077,8)
    for(const k of [-1,1])cyl(g,0x6d6d82,x,.154,.226*k,.03,.04,6)
    if(!low)for(let j=0;j<5;j++)box(g,black,x,.235+j*.282,0,.144,.128,.15)
  }
  box(rail,black,0,height,0,2.595,.729,.196,.061,2)
  box(rail,chrome,0,height+.329,0,2.514,.041,.208,.018)
  box(rail,0x482f28,0,height-.304,.093,2.478,.077,.039,.015)
  a.stamp(rail,low?'stripe0':'stripe2',0,height,.109,2.52,.58)
  box(rail,low?amber:lite,0,height-.337,.121,2.398,.039,.043,.017)
  if(!low) {
    box(rail,gold,0,height+.768,0,2.375,.094,.155)
    for(const s of [-1,1])box(rail,gold,s*.934,height+.576,0,.081,.389,.082)
    box(rail,black,0,height+.741,0,1.182,.367,.205)
    a.add('duck',512,128,(c,w,h)=>{
      c.fillStyle='#1e243f';c.fillRect(0,0,w,h)
      c.font='bold 89px sans-serif';c.textAlign='center';c.fillStyle='#59ffff'
      c.fillText('↓ 低 頭 ↓',256,95)
    })
    a.stamp(rail,'duck',0,height+.738,.11,1.094,.316)
  }
  return g
}
function ramp() {
  const g=new T.Group()
  const {w,h,d}=shape.ramp
  const ang=Math.atan2(h,d),len=Math.hypot(h,d)
  const deck=group(g,0,h/2,0)
  deck.rotation.x=ang
  box(deck,0x35495e,0,-.072,0,w,.153,len)
  incline(deck,w,len)
  for(const s of [-1,1]){
    box(deck,chrome,s*(w*.5-.043),.033,0,.094,.129,len)
    for(let j=0;j<7;j++)box(deck,lite,s*(w*.5-.039),.096,(j-3)*len/7,.059,.027,len/7-.116)
    for(let i=0;i<6;i++){
      const y=h*(1-i/6)
      box(g,black,s*1.15,y/2,(i/6-.5)*d,.106,y,.115)
      box(g,gold,s*1.15,y-.127,(i/6-.5)*d,.111,.188,.142)
      line(g,0x636770,[[s*1.15,y-.13,(i/6-.5)*d],[s*1.15,.064,((i+1)/6-.5)*d]],.036,1,4)
    }
    line(g,chrome,[[s*1.14,0,-d/2],[s*1.14,0,d/2]],.055,1)
  }
  return g
}

export function makeTraffic(){
  const a=vehicleDecals()
  // Distinct routes share the interior and decal atlases. Geometry is
  // batched once for each livery, never rebuilt during a lane change.
  const lines=[0,1,2]
  const assets:Record<Solid,T.Group[]>={
    jump:[gate(a,true)],slide:[gate(a,false)],ramp:[ramp()],
    tram:lines.map(i=>tramOrBus(a,false,i)),bus:lines.map(i=>tramOrBus(a,true,i)),
    train:lines.map(i=>metro(a,i)),taxi:lines.map(i=>taxi(a,i))
  }
  for(const [k,list] of Object.entries(assets))for(const model of list){
    model.name=k
    bake(model,true)
    const {w,d}=shape[k as Solid]
    shadow(model,w*1.78,d*1.37+.73,.97)
  }
  return assets
}
