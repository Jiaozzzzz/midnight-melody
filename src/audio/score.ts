import type {Instrument} from './instruments'
import {beats,sixteenth} from '../coda'

type Note=[number,number,number]
type Play=(instrument:Instrument,at:number,note:number,level:number,span?:number,pan?:number,send?:number)=>void

// "尾班車 Last Tram" — Dmaj9 / E6 / C#m7 / F#m9, lifting into the relative
// major and a borrowed dominant. Notes are [sixteenth, MIDI, duration].
const chords=[
  [38,54,57,61,64],[40,52,56,59,61],[37,52,56,59,64],[42,52,56,57,61],
  [35,50,54,57,61],[40,50,56,59,61],[33,52,56,59,61],[37,53,56,59,63]
]
const verse:Note[][]=[
  [[0,69,3],[3,73,2],[6,76,4],[11,73,2],[14,69,2]],
  [[0,68,5],[6,71,3],[10,68,2],[12,66,5]],
  [[2,64,2],[4,68,4],[9,71,2],[12,73,2],[14,76,3]],
  [[2,73,6],[10,69,2],[12,68,2],[14,66,3]],
  [[0,66,4],[5,69,2],[8,73,3],[11,71,2],[14,69,2]],
  [[0,68,2],[3,71,2],[6,76,4],[10,78,1],[12,76,4]],
  [[2,73,6],[9,71,2],[12,69,3]],
  [[0,68,4],[4,65,4],[10,68,1],[12,69,2],[14,73,2]]
]
const reply:Note[][]=[
  [[0,76,5],[6,73,2],[8,69,3],[11,73,2],[14,78,2]],
  [[0,76,4],[4,71,2],[6,68,4],[12,71,3]],
  [[0,73,3],[3,76,2],[6,80,4],[10,76,2],[12,73,5]],
  [[3,69,4],[8,66,2],[11,69,2],[14,68,2]],
  [[0,66,2],[2,69,2],[5,71,2],[7,73,4],[12,78,4]],
  [[0,76,3],[3,71,2],[6,68,5],[12,69,2],[14,71,2]],
  [[0,73,5],[6,71,2],[8,69,2],[10,68,2],[12,64,4]],
  [[2,65,2],[4,68,2],[6,71,3],[10,73,2],[12,76,4]]
]
const broken=[1,3,4,2,1,4,3,2]
const bass=[0,3,6,8,11,14]

export function score(step:number,when:number,active:boolean,zone:number,sky:boolean,play:Play){
  const i=step%16,bar=Math.floor(step/16),part=bar%32
  const index=bar%8,chord=chords[index]
  const swing=i%2?.009:0
  const t=when+swing
  const harbour=zone===2,market=zone===1
  const forward=active&&(part<16||part>18)
  const drop=part===15&&i>11||part===31&&i>=10
  if(!i){
    for(let j=1;j<=4;j++){
      play('pad',when,chord[j],sky?.077:.062,sixteenth*16.17,(j%2?.58:-.54),.161)
    }
  }
  if(i===0||i===6||i===11&&index%2===1){
    const volume=i===0?.082:.051
    for(let j=1;j<=4;j++)play('keys',when+(j-1)*.012,chord[j]+(j===1&&sky?12:0),volume,i===0?1.31:.476,j%2?.24:-.18,.226)
  }
  if(!active){
    if(!i||i===10)play('bass',t,chord[0],.116,.633)
    if([2,7,12].includes(i))play('glass',t,chord[broken[(i+index)%8]]+12,.031,.47,.46,.477)
    return
  }

  if(!drop){
    if(i===0||i===8||forward&&(i===4||i===12||i===15&&index===3))
      play('kick',when,0,sky?.296:.402)
    if(i===4||i===12){
      play('snare',when,0,sky?.112:.203)
      play('clap',when+.013,0,.123,.288,.19,.216)
    }
    if(i%4===2)play('open',t,0,.1,.161,-.21,.08)
    else if(i%2===0||market||part>=24)
      play('hat',t,0,i%2?.047:.086,.089,i%2?.42:-.13,.018)
    if(market&&[3,6,9,14].includes(i))play('rim',t,0,.069,.127,.36,.29)
    const k=bass.indexOf(i)
    if(k>=0){
      const add=k===2&&index%2===0?7:k===4||k===5&&index%2?12:0
      play('bass',t,chord[0]+add,k===0?.253:k===3?.226:.162,sixteenth*(k===0||k===3?2.6:1.63))
    }
  }
  if(index%4===3&&i>=13){
    play(i%2?'snare':'clap',t,0,.081+(i-13)*.033,.111,i%2?-.4:.4,.09)
  }
  if(i%2===0&&(part>=4||sky||market)){
    const pitch=chord[broken[i/2]]
    play(market?'pluck':'keys',t,pitch+(sky?24:12),sky?.071:.051,.217,Math.sin(step*.42)*.61,.338)
  }
  const melody=part<8||part>=16&&part<24?verse:reply
  for(const [offset,note,length] of melody[index]){
    if(i!==offset)continue
    const velocity=length>=3?1:.84
    play(harbour?'pluck':'lead',t,note,.123*velocity,sixteenth*length*.924,.045,.329)
    if(sky||part>=24||harbour&&i===0)
      play('glass',t+.019,note+12,.057*velocity,sixteenth*length*.827,-.236,.441)
  }
}

// 「捉到你喇」 — a two-bar answer to Last Tram. The opening A–C#–E
// runs backwards on the way down, landing on F#. The inspector replies
// on the offbeat (Bm9 → E6), and the scare resolves into A6/9. The last
// two notes are also common tones of the Dmaj9 on the street.
const landing=[50,57,61]
const sunrise=[52,57,61,66,71]
export function signOff(step:number,t:number,record:boolean,play:Play){
  switch(step){
    case 0:
      play('bass',t+.042,42,.158,.311)
      play('keys',t+.059,57,.173,.242,-.225)
      play('keys',t+.069,64,.142,.282,.26)
      play('lead',t+.108,76,.152,.236,.227,.151)
      break
    case 1:play('mallet',t+.008,76,.257,.282,.197,.161);break
    case 2:play('mallet',t+.001,73,.312,.295,-.058,.174);break
    case 3:play('mallet',t+.009,69,.344,.335,-.216,.153);break
    case beats.sit:
      play('bass',t+.029,35,.266,.418)
      for(const [i,n] of landing.entries())play('keys',t+.018*i,n,.149,.518,i===1?.283:-.213,.135)
      play('mallet',t+.015,66,.344,.446,-.172,.217)
      break
    case 7:
      play('glass',t+.003,78,.223,.459,-.441,.226)
      play('glass',t+.105,81,.198,.428,.457,.228)
      break
    case beats.perch:
      play('bass',t,40,.218,.207)
      play('mallet',t,68,.237,.202,.086,.153)
      play('keys',t+.015,56,.183,.234,-.227)
      break
    case beats.hop:
      play('mallet',t,71,.295,.257,-.129,.237)
      play('keys',t+.013,59,.146,.344,.186)
      break
    case beats.card:
      play('bass',t,33,.287,.596)
      play('kick',t,2,.229)
      for(const [i,n] of sunrise.entries())play('keys',t+i*.018,n,.168,1.124,i%2?.341:-.32,.198)
      play('lead',t+.025,73,.163,.538,.072,.292)
      break
    case 15:play('mallet',t+.011,76,.168,.3,-.233,.218);break
    case 16:
      for(const [i,n] of sunrise.entries())play('pad',t,n,.076,2.134,i%2?.448:-.47,.164)
      play('pluck',t,record?81:71,.174,.476,.189,.237)
      break
    case 18:
      play('bass',t+.018,45,.14,.262)
      play('keys',t,record?76:69,.156,.484,-.16,.292)
      if(record)play('glass',t+.035,85,.113,.492,.268,.325)
      break
    case 21:
      play('rim',t,-5,.091,.12,-.271,.18)
      play('pluck',t+.023,71,.135,.236,.305,.274)
      break
    case 22:play('pluck',t+.032,73,.153,.28,.028,.199);break
    case 24:
      play('bass',t,38,.156,.475)
      play('keys',t+.016,54,.142,.911,-.219)
      play('keys',t+.029,61,.113,.874,.065)
      play('keys',t+.042,64,.108,.811,.251,.172)
      break
    case 26:play('mallet',t,69,.107,.352,-.232,.163);break
    case beats.wake:
      play('keys',t+.008,73,.145,.633,.216,.273)
      play('glass',t+.092,76,.104,.512,-.122,.206)
      break
  }
}
