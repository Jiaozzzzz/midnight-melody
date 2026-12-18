import type {Action} from './run'

interface Controls {
  move:(a:Action)=>void
  canRide:()=>boolean
  pause:()=>void
  inactive:()=>void
  primary:()=>void
  hover:(x:number,y:number)=>void
  tap:(x:number,y:number)=>void
  turn:(dx:number,dy:number)=>boolean
  detail:(active?:boolean)=>void
}
const keys:Record<string,Action>={
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowDown:'down',KeyS:'down',ArrowUp:'up',KeyW:'up',Space:'board'
}

export function controls(canvas:HTMLCanvasElement,ui:HTMLElement,game:Controls) {
  let active=-1,x=0,y=0,axis=0,first=0,fromBoard=false
  let tapping=false
  let lastTap:{x:number;y:number;time:number;type:string}|undefined
  function forgetTap(){tapping=false;lastTap=undefined}
  function cancel(){active=-1;forgetTap()}
  // A phone can report a fine primary pointer with a connected mouse.
  // Prefer the last intentional input to guessing by viewport or user agent.
  const hints=(touch:boolean)=>{
    const mode=touch?'touch':'keys'
    if(ui.dataset.controls!==mode)ui.dataset.controls=mode
  }
  hints(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(hover:hover)').matches)
  window.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.target!==canvas)forgetTap()
    if(e.isPrimary)hints(e.pointerType==='touch'||e.pointerType==='pen')
  },true)
  window.addEventListener('keydown',e=>{
    forgetTap()
    if(ui.inert)return
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(e.code in keys||['Enter','Escape','Tab','KeyZ','KeyP'].includes(e.code))hints(false)
    if(e.code==='Escape'||e.code==='KeyP'){
      if(!e.repeat)game.pause()
      return
    }
    if((e.code==='Enter'||e.code==='Space')&&document.activeElement instanceof HTMLButtonElement &&
      document.activeElement.matches(':focus-visible'))return
    if(document.activeElement instanceof HTMLInputElement&&e.code!=='Enter')return
    if(e.code==='KeyZ'&&!e.repeat)game.detail()
    if(e.code==='Enter'){
      if(!e.repeat)game.primary()
      return
    }
    const action=keys[e.code]
    if(!action)return
    e.preventDefault()
    if(!e.repeat)game.move(action)
  })
  window.addEventListener('blur',()=>{cancel();game.inactive()})
  window.addEventListener('resize',forgetTap)
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();game.inactive()}})
  window.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    const board=e.pointerType!=='mouse'&&e.target instanceof Element?e.target.closest<HTMLButtonElement>('[data-do="ride"]'):null
    if(e.target!==canvas&&!board)return
    fromBoard=!!board
    tapping=!fromBoard&&game.canRide()
    if(!tapping)lastTap=undefined
    active=e.pointerId;x=e.clientX;y=e.clientY;axis=0;first=e.timeStamp
    const surface=board??canvas
    surface.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('wheel',e=>{
    if(!e.ctrlKey&&Math.abs(e.deltaY)>7)game.detail(e.deltaY<0)
  },{passive:true})
  function swipe(e:PointerEvent){
    if(e.pointerId!==active)return
    const dx=e.clientX-x,dy=e.clientY-y,ax=Math.abs(dx),ay=Math.abs(dy)
    // Reject the entire stroke, even if the finger then returns to its origin.
    if(tapping&&dx*dx+dy*dy>14*14)forgetTap()
    const turning=axis===3||Math.max(ax,ay)>=(e.pointerType==='touch'?8:4)
    const unit=turning?1/Math.min(innerWidth,innerHeight):0
    if(game.turn(dx*unit,dy*unit)){
      if(turning){axis=3;x=e.clientX;y=e.clientY}
      return
    }
    const threshold=Math.min(31,Math.max(17,Math.min(innerWidth,innerHeight)*.043))
    if(Math.max(ax,ay)<threshold*(axis===0?1:1.24))return
    const next=ax>ay?Math.sign(dx):Math.sign(dy)*2
    // A single long stroke changes one lane. A reversal or corner is a fresh action.
    if(next===axis){
      x=e.clientX;y=e.clientY
      return
    }
    if(axis&&Math.max(ax,ay)<1.49*Math.min(ax,ay))return
    axis=next;x=e.clientX;y=e.clientY
    game.move(next===-1?'left':next===1?'right':next===2?'down':'up')
  }
  window.addEventListener('pointermove',e=>{
    if(e.target===canvas&&e.pointerType==='mouse')game.hover(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)
    swipe(e)
  })
  window.addEventListener('pointerup',e=>{
    if(e.pointerId!==active)return
    swipe(e)
    active=-1
    const held=e.timeStamp-first
    if(tapping&&!axis&&held<=240&&game.canRide()){
      const prev=lastTap
      const radius=e.pointerType==='mouse'?12:Math.min(52,Math.max(34,Math.min(innerWidth,innerHeight)*.11))
      if(prev&&prev.type===e.pointerType&&e.timeStamp-prev.time<=320&&
        Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<=radius){
        forgetTap()
        game.move('board')
        return
      }
      lastTap={x:e.clientX,y:e.clientY,time:e.timeStamp,type:e.pointerType}
    }else forgetTap()
    if(!axis&&!fromBoard&&held<=330)game.tap(e.clientX/innerWidth,e.clientY/innerHeight)
  })
  window.addEventListener('pointercancel',e=>{if(e.pointerId===active)cancel()})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
}

// Browsers can suppress the synthetic click immediately following a swipe.
// Activate a real touch release once and keep click for mouse and keyboard.
export function buttons(root:HTMLElement,action:(button:HTMLButtonElement)=>void){
  let pressed:HTMLButtonElement|null=null
  let finger=-1,x=0,y=0
  const find=(target:EventTarget|null)=>target instanceof Element ? target.closest('button') : null
  const direct=(e:PointerEvent)=>e.pointerType==='touch'||e.pointerType==='pen'
  // The board button remains a single tap. A stroke starting there still
  // goes to the lane/jump recogniser above.
  const moved=(e:PointerEvent)=>Math.hypot(e.clientX-x,e.clientY-y)>14
  window.addEventListener('pointerdown',event=>{
    if(!direct(event))return
    pressed=event.isPrimary&&root.contains(event.target as Node)?find(event.target):null
    finger=event.pointerId;x=event.clientX;y=event.clientY
  })
  root.addEventListener('pointermove',event=>{
    if(pressed&&event.pointerId===finger&&moved(event))pressed=null
  })
  root.addEventListener('pointercancel',()=>{pressed=null})
  root.addEventListener('pointerup',event=>{
    if(!pressed||event.pointerId!==finger||!direct(event))return
    const up=find(document.elementFromPoint(event.clientX,event.clientY))
    if(up&&!up.disabled&&up===pressed&&!moved(event)){
      event.preventDefault()
      action(up)
    }
    pressed=null
  })
  root.addEventListener('click',event=>{
    if(direct(event as PointerEvent))return
    const button=find(event.target)
    if(button&&!button.disabled)action(button)
  })
}
