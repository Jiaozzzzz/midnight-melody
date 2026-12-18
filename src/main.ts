import '@fontsource-variable/outfit'
import './style.css'
import {DefaultLoadingManager} from 'three'
import {Run} from './run'
import {View} from './view'
import {Sound} from './audio/sound'
import {Display} from './display'
import {Profile,milestones} from './profile'
import {Screen} from './ui/screen'
import {printStubs} from './ui/ticket'
import sync from './assets/intro/opening-sync.json'

const nextFrame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
type Progress=(fraction:number)=>void

// A returned renderer.render() only means commands were queued. Let the
// compositor keep painting the cover while the GPU finishes the actual plate.
async function presented(gl:WebGL2RenderingContext){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  gl.flush()
  try{
    await nextFrame()
    while(fence&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)await nextFrame()
    if(gl.isContextLost())throw Error('WebGL context lost')
  }finally{if(fence)gl.deleteSync(fence)}
}

export async function prepare(progress:Progress){
  const world=document.querySelector<HTMLCanvasElement>('#world')!
  const ui=document.getElementById('ui')!
  const run=new Run()
  const profile=new Profile()
  let assembled=0,loaded=0
  // The slowest links spend most of their time between construction and
  // compilation. Credit real loads (including embedded model textures)
  // instead of leaving the album progress line parked for that interval.
  const previous=DefaultLoadingManager.onProgress
  DefaultLoadingManager.onProgress=(url,done,total)=>{
    previous?.(url,done,total)
    loaded=Math.max(loaded,done/total)
    progress(assembled+.34*loaded)
  }
  const stepReady=(part:number)=>{assembled=part;progress(part+.34*loaded)}
  stepReady(.05)
  const sound=new Sound(profile.data)
  const stamps=printStubs()
  stepReady(.1)
  await nextFrame()
  const view=new View(world)
  const display=new Display(view,profile.data.quality)
  const screen=new Screen(ui,world,run,view,profile,sound,display)
  run.cue=(cue,source)=>{
    if(cue==='stamp'&&profile.data.longest>=milestones[run.stamp])return
    sound.cue(run,cue,source)
    view.sparks.cue(run,cue,view.gear.tint)
    screen.cue(cue)
  }
  stepReady(.21)
  try{
    await Promise.all([view.prepare(run,p=>stepReady(.21+.31*p)),stamps,sound.ready])
  }finally{DefaultLoadingManager.onProgress=previous}
  screen.frame()
  // The last shot uses the actual menu camera. Park the game clock on that
  // exposure, not at t=0; no city, sound or simulation loop during playback.
  run.elapsed=sync.match-sync.home
  run.clock=sync.clock+run.elapsed
  let live=false,dirty=false
  function plate(){
    if(dirty)display.resize()
    dirty=false
    view.render(run,0)
    display.dirty=false
    const {x,y,z}=view.lens.framing
    const h=Math.min(innerWidth*16/9,innerHeight)
    const scale=z*innerHeight/(h*sync.scale)
    return {scale,x:(x-.5)*innerWidth-(sync.px-.5)*scale*h*9/16,
      y:(.5-y)*innerHeight-(sync.py-.5)*scale*h}
  }
  addEventListener('resize',()=>{
    if(live)display.resize()
    else dirty=true
  })
  // Compile the mirror, depth pass, lens, bloom and rain too, not just
  // the scene materials. Drain uploads before declaring the cover ready.
  const gl=view.renderer.getContext() as WebGL2RenderingContext
  for(let i=0;i<3;i++){
    plate()
    await presented(gl)
    progress(.88+.04*i)
  }
  let alignment=plate()
  await presented(gl)
  progress(1)

  const fps:number[]=[]
  if(import.meta.env.DEV)Object.assign(window,{melody:{run,view,fps,profile,display,sound,screen}})
  let last=0,deadline=0,spare=0,raf=0
  const step=1/120,period=1000/60
  function draw(now:number){
    raf=requestAnimationFrame(draw)
    // Keep a fixed time base on 90/120/144 Hz panels. Only skip redundant
    // draws; simulation, movement, audio and score still use elapsed time.
    if(now<deadline-1)return
    deadline=deadline&&now<deadline+period?deadline+period:now+period
    const frame=last?(now-last)*.001:1/60
    last=now
    const dt=Math.min(.1,frame)
    if(import.meta.env.DEV){
      if(fps.length>3600)fps.shift()
      fps.push(frame)
    }
    // A menu sheet must not advance the parked character's animation.
    // In a run, pause and settlement remain owned by Run itself.
    if(!screen.holdingScene||run.mode!=='menu')spare+=dt
    while(spare>=step){run.tick(step);spare-=step}
    screen.frame(dt)
    sound.frame(run)
    const hold=screen.holdingScene
    display.sample(frame,hold)
    if(!hold||display.dirty){
      view.render(run,dt)
      screen.drawDelivery(dt)
      display.dirty=false
    }
  }
  function enter(){
    if(live)return
    live=true
    if(dirty)display.resize()
    world.inert=ui.inert=false
    ui.classList.add('arrive')
    ui.addEventListener('transitionend',function finish(e){
      if(e.target!==ui||e.propertyName!=='opacity')return
      ui.classList.remove('arrive')
      ui.removeEventListener('transitionend',finish)
    })
    window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')sound.awaken()},true)
    window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')sound.awaken()},true)
    window.addEventListener('keydown',sound.awaken,true)
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)cancelAnimationFrame(raf)
      else{last=deadline=0;raf=requestAnimationFrame(draw)}
    })
    performance.mark('game:enter')
    void screen.restoreJewelry()
    raf=requestAnimationFrame(draw)
  }
  return {enter,awaken:sound.awaken,look:profile.data.look,
    alignment:()=>dirty?(alignment=plate()):alignment}
}
export type Game=Awaited<ReturnType<typeof prepare>>
