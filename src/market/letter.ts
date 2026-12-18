import type {Gift} from './gifts'
import artwork from '../assets/harbour-delivery.webp'

export const greeting='致夜跑者，'
export const signature='香港环线 · 夜班车组'

export function dayOf(stamp:number){
  const date=String(stamp)
  return date.slice(0,4)+'.'+date.slice(4,6)+'.'+date.slice(6,8)
}

const ink='"Kaiti SC","STKaiti","KaiTi","Microsoft YaHei","PingFang SC",sans-serif'
const type='"Outfit Variable","PingFang SC","Microsoft YaHei",sans-serif'

// This is an album print, not a screenshot of the purchase panel. The
// receipt stores only the date; the card can be printed again offline
// once its artwork is cached, at the same resolution on every screen.
export async function letter(gift:Gift,date:number){
  const art=new Image()
  art.fetchPriority='low'
  art.src=artwork
  await Promise.all([art.decode(),document.fonts.ready])
  const page=document.createElement('canvas')
  page.width=1180
  page.height=1476
  // This canvas only goes to a PNG. Keep its readback off the WebGL queue.
  const c=page.getContext('2d',{willReadFrequently:true,alpha:false})!
  c.fillStyle='#ffefd1'
  c.fillRect(0,0,1180,1476)
  const paper=c.createLinearGradient(20,787,440,1500)
  paper.addColorStop(0,'#fff7e5')
  paper.addColorStop(1,'#ffedcf')
  c.fillStyle=paper
  c.fillRect(18,18,1144,1440)
  c.lineWidth=3
  c.strokeStyle='#c49049'
  c.strokeRect(19,19,1142,1438)
  c.drawImage(art,38,38,1104,736)

  c.save()
  c.translate(1008,878)
  c.rotate(-.153)
  c.textAlign='center'
  c.fillStyle=c.strokeStyle='#ad4a36'
  c.lineWidth=4
  for(const r of [98,85]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  c.font='750 22px '+type
  c.fillText('香港环线',0,-34)
  c.fillText('H K',0,54)
  c.fillStyle='#ffefcf'
  c.fillRect(-105,-25,210,50)
  c.beginPath()
  for(const y of [-25,25]){
    c.moveTo(-106,y);c.lineTo(106,y)
  }
  c.stroke()
  c.fillStyle='#ad4a36'
  c.font='700 32px '+type
  c.fillText(dayOf(date),0,11)
  c.restore()

  c.fillStyle='#114e52'
  c.font='bold 68px '+ink
  c.fillText(greeting,106,922)
  const spacing=gift.note.length<=2?122:96
  for(let i=0;i<gift.note.length;i++){
    const y=1046+spacing*i
    c.lineWidth=2
    c.strokeStyle='#dbb887aa'
    c.beginPath();c.moveTo(104,y+22);c.lineTo(1078,y+22);c.stroke()
    c.fillStyle='#382b32'
    c.font='500 64px '+ink
    c.fillText(gift.note[i],108,y,964)
  }
  c.textAlign='right'
  c.font='bold 59px '+ink
  c.fillStyle='#234749'
  c.fillText(signature,1074,1353)
  const blob=await new Promise<Blob|null>(done=>page.toBlob(done))
  if(!blob)throw Error('Print failed')
  return blob
}
