import {buffer,debug,displayCuts,protect,remember,watched} from './film'
import {showSpeed} from './speed'
import type {Game} from './main'

async function open(){
  const boot=document.getElementById('boot')!
  const layer=document.getElementById('opening')!
  const video=layer.querySelector('video')!
  const bar=boot.querySelector<HTMLElement>('.progress')!
  const begin=boot.querySelector<HTMLButtonElement>('.begin')!
  const label=begin.querySelector('span')!
  const note=boot.querySelector<HTMLElement>('.note')!
  const volume=layer.querySelector<HTMLButtonElement>('.volume')!
  const resume=layer.querySelector<HTMLButtonElement>('.resume')!
  const status=layer.querySelector<HTMLElement>('[role=status]')!
  const repeat=watched()
  const bypass=debug==='skip'
  const onDemand=repeat&&!debug
  const less=matchMedia('(prefers-reduced-motion:reduce)').matches
  const lifetime=new AbortController()
  const {signal}=lifetime
  if(new URLSearchParams(location.search).get('speed')==='1')showSpeed(boot,signal)
  let stage:'loading'|'ready'|'film'|'leaving'='loading'
  let reload=false
  let media=0,city=0,progress=0
  function report(){
    const next=Math.round(100*(onDemand||bypass?city:.76*city+.24*media))
    if(next<=progress)return
    progress=next
    bar.style.setProperty('--ready',String(next/100))
    bar.setAttribute('aria-valuenow',String(next))
  }
  // Ignore the cold first paint. Let the compositor settle before evaluating
  // the scene modules: their startup stalls are not display intervals.
  await new Promise(requestAnimationFrame)
  const cuts=bypass?null:await displayCuts()
  const core=import('./main')
  const reel=cuts?buffer(video,cuts,p=>{media=p;report()},onDemand):null
  const game=core.then(m=>m.prepare(p=>{city=p;report()}))
  const [scene,film]=await Promise.all([game,reel])
  if(video.error)throw Error('影片连接中断')
  const complete=protect(video,signal)
  function enter(full:boolean){
    if(stage==='leaving')return
    const fromCover=stage==='ready'
    stage='leaving'
    lifetime.abort()
    // The replay path has no decoded frame until the user asks for one.
    // Dissolve the paper itself onto the warm street, not an empty player.
    if(fromCover){
      boot.inert=true
      boot.classList.add('depart')
      Promise.allSettled(boot.getAnimations().map(a=>a.finished)).then(()=>boot.remove())
    }else boot.remove()
    layer.inert=true
    // Some WebViews stop delivering picture callbacks before ended.
    // Only cut away instantly if the last presented frame really faded.
    const dissolved=full&&layer.style.opacity!==''&&Number(layer.style.opacity)<.1
    layer.classList.add('depart')
    layer.classList.remove('interrupted')
    layer.style.removeProperty('opacity')
    // Start the actual scene before tearing down the top layer. The last
    // decoded picture stays on the compositor until the dissolve has ended.
    scene.enter()
    if(full)remember()
    const clear=()=>{
      film?.dispose()
      layer.remove()
      performance.mark('film:released')
    }
    if(fromCover||!film||dissolved){clear();return}
    Promise.allSettled(layer.getAnimations().map(a=>a.finished)).then(clear)
  }
  if(bypass){enter(false);return}
  const play=()=>{
    if(stage==='leaving'||document.hidden)return
    if(reload){location.reload();return}
    if(stage==='ready'&&film?.replayURL){
      if(!video.hasAttribute('src'))video.src=film.replayURL
      label.textContent='正在缓冲…'
    }
    // No await, fetch, animation or timer between this gesture and play().
    const promise=video.play()
    if(stage==='ready')scene.awaken()
    begin.disabled=true
    resume.hidden=true
    promise.catch(()=>{
      if(reload||stage==='leaving')return
      if(stage==='ready'){
        begin.disabled=false
        if(repeat)label.textContent='重试播放'
        else note.textContent='请再点一次开始'
      }
      else if(stage==='film'&&!document.hidden)resume.hidden=false
    })
  }
  begin.addEventListener('click',play,{signal})
  resume.addEventListener('click',play,{signal})
  if(repeat){
    label.textContent='重看开场'
    function skip(parent:Element,label:string){
      const button=document.createElement('button')
      button.className='opening-skip'
      button.textContent=label
      button.type='button'
      button.addEventListener('click',()=>{
        scene.awaken()
        video.pause()
        enter(false)
      },{signal})
      parent.append(button)
      return button
    }
    const jump=skip(layer.querySelector('.film-controls')!,'跳过')
    skip(note,'跳过开场')
    window.addEventListener('keydown',e=>{
      if(e.code==='Escape'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();jump.click()}
    },{capture:true,signal})
  }
  const mute=()=>{
    video.muted=!video.muted
    volume.setAttribute('aria-pressed',String(!video.muted))
    volume.setAttribute('aria-label',video.muted?'打开声音':'关闭声音')
  }
  volume.addEventListener('click',mute,{signal})
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab'||e.isComposing)return
    if((e.code==='Enter'||e.code==='Space')&&document.activeElement instanceof HTMLButtonElement)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(stage==='ready'&&['Space','Enter'].includes(e.code))begin.click()
    if(stage==='film'&&e.code==='KeyM')mute()
    if(stage==='film'&&!resume.hidden&&['Space','Enter'].includes(e.code))resume.click()
  },{capture:true,signal})
  layer.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  video.addEventListener('playing',()=>{
    layer.classList.remove('interrupted')
    resume.hidden=true
    status.textContent=''
    if(stage!=='ready')return
    stage='film'
    performance.mark('film:playing')
    layer.inert=false
    // Cut to a decoded frame. Cross-fading full-screen paper over NV12
    // at playback start triggered a cold Skia render pass on Windows.
    boot.remove()
  },{signal})
  let interrupted=false
  document.addEventListener('visibilitychange',()=>{
    if(stage!=='film')return
    if(document.hidden){
      interrupted=!video.paused
      video.pause()
    }else if(interrupted&&!video.ended){interrupted=false;play()}
  },{signal})
  video.addEventListener('pause',()=>{
    if(stage==='film'&&!video.ended){
      layer.classList.add('interrupted')
      resume.hidden=false
    }
  },{signal})
  video.addEventListener('waiting',()=>{
    if(stage==='film')status.textContent='正在缓冲…'
  },{signal})
  function failed(message:string){
    if(stage==='leaving')return
    reload=true
    const button=stage==='ready'?begin:resume
    button.disabled=false
    button.hidden=false
    button.textContent='重新加载'
    if(stage==='ready'){
      if(!repeat)note.textContent=message
    }else{
      layer.classList.add('interrupted')
      status.textContent=message
    }
  }
  video.addEventListener('error',()=>failed('影片连接中断'),{signal})
  video.addEventListener('ended',()=>{
    if(stage==='film'&&complete())enter(true)
    else if(stage==='film')failed('影片未完整播放')
  },{signal})
  matchShot(scene,video,layer,less,signal)
  if(!less){
    const eyes=boot.querySelector<HTMLElement>('.eyes')!
    boot.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return
      eyes.style.setProperty('--ex',((e.clientX/innerWidth-.5)*8)+'px')
      eyes.style.setProperty('--ey',((e.clientY/innerHeight-.35)*6)+'px')
    },{signal})
  }
  stage='ready'
  performance.mark('cover:ready')
  boot.setAttribute('aria-busy','false')
  boot.classList.add('ready')
  begin.hidden=false
}

// The clean plate contains no painted menu buttons. Match the projected
// player's chest and metres-to-screen ratio. Only the last 2 s need a
// frame callback; through the rest of the film the GPU belongs to <video>.
function matchShot(scene:Game,video:HTMLVideoElement,layer:HTMLElement,less:boolean,signal:AbortSignal){
  if(less)return
  const projection=video.parentElement!
  const ease=(p:number)=>{p=Math.min(1,Math.max(0,p));return p*p*(3-2*p)}
  let matching=false
  const frame=(time:number)=>{
    if(signal.aborted)return
    const remain=video.duration-time
    const {x,y,scale}=scene.alignment()
    // Resolve both cameras first, then reveal the edges. Letting the wet
    // rails show through earlier would leave a straight, moving seam.
    const t=ease((2-remain)/1.39)
    projection.style.transform='translate3d('+x*t+'px,'+y*t+'px,0) scale('+(1.001+(scale-1.001)*t)+')'
    if(remain<.66){
      layer.classList.add('landing')
      if(scene.look===1)layer.style.opacity=String(ease(remain/.43))
    }
    if(!video.ended){
      if('requestVideoFrameCallback' in HTMLVideoElement.prototype)
        video.requestVideoFrameCallback((_,m)=>frame(m.mediaTime))
      else requestAnimationFrame(()=>frame(video.currentTime))
    }
  }
  video.addEventListener('timeupdate',()=>{
    if(matching||video.seeking||video.duration-video.currentTime>2.32)return
    matching=true
    layer.classList.add('tracking')
    frame(video.currentTime)
  },{signal})
}

open().catch(error=>{
  console.error(error)
  const cover=document.getElementById('boot')!
  cover.setAttribute('aria-busy','false')
  cover.querySelector('.note')!.textContent=String(error).includes('WebGL')?'请启用 WebGL 2 和硬件加速':'未能载入街景或影片'
  const button=cover.querySelector<HTMLButtonElement>('.begin')!
  button.textContent='重新加载'
  button.hidden=false
  button.onclick=()=>location.reload()
})
