// Keep the original touch-to-play musical flourish. The wordmark is live
// type, not a 1774 px image cut into dozens of canvases and read back from GL.
export class Marquee {
  private scene=document.createElement('span')
  private swivel=document.createElement('span')
  private plate=document.createElement('span')
  private still=matchMedia('(prefers-reduced-motion:reduce)')
  private sign?:HTMLElement
  private burst?:Animation
  private resize:ResizeObserver
  constructor(refit:()=>void){
    this.resize=new ResizeObserver(refit)
    this.scene.className='sign-scene'
    this.scene.setAttribute('aria-hidden','true')
    this.swivel.className='sign-swivel'
    this.plate.className='wordmark'
    this.plate.innerHTML='<span>Midnight</span> <span>Melody</span>'
    this.swivel.append(this.plate)
    this.scene.append(this.swivel)
  }
  mount(sign:HTMLElement){
    this.resize.disconnect()
    this.sign=sign
    this.swivel.style.transform=''
    sign.append(this.scene)
    this.resize.observe(sign)
  }
  hide(){
    if(!this.sign)return
    this.resize.disconnect()
    this.sign=undefined
    this.burst?.cancel()
    for(const e of this.plate.querySelectorAll('.sign-leaf'))e.remove()
  }
  follow(x:number,y:number){
    if(!this.sign||this.still.matches)return
    this.swivel.style.transform=`translate(${x*-3}px,${y*2}px)`
  }
  touch(x:number,y:number){
    const sign=this.sign
    if(!sign||this.still.matches||this.burst?.playState==='running')return false
    const box=sign.getBoundingClientRect()
    const u=(x*innerWidth-box.left)/box.width,v=(y*innerHeight-box.top)/box.height
    if(u<0||u>1||v<.04||v>.96)return false
    this.burst=this.swivel.animate([
      {scale:'1',rotate:'0deg'},{scale:'.961',rotate:'-1.4deg',offset:.12},
      {scale:'1.043',rotate:'1.55deg',offset:.37},{scale:'.993',rotate:'-.4deg',offset:.71},{scale:'1',rotate:'0deg'}
    ],{duration:860,easing:'ease-out'})
    for(let i=0;i<9;i++){
      const star=i===0
      const leaf=document.createElement('i')
      leaf.className=star?'sign-leaf sign-wish':'sign-leaf'
      this.plate.append(leaf)
      const end=star?40:8+i*5.4
      const drop=star?-11:4-(i%4)*2.7
      const height=star?12:11+2.6*(i%5)
      const path=Array.from({length:17},(_,n)=>{
        const t=n/16
        const y=drop*t-4*t*(1-t)*height
        const angle=t*(star?191:240+i*77)
        const scale=.16+1.03*Math.sin(Math.PI*t)**.58
        return {opacity:Math.min(1,7*t,3.2-3.2*t),
          transform:`translate(${end*t}cqw,${y}cqw) rotate(${angle}deg) scale(${scale})`}
      })
      const arc=leaf.animate(path,{duration:star?975:1175+i*55,delay:86+i*32,easing:'cubic-bezier(.26,.54,.34,.98)'})
      arc.onfinish=()=>leaf.remove()
    }
    return true
  }
}
