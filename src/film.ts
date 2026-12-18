import smooth from './assets/intro/dawang-intro-720p60.mp4'
import light from './assets/intro/dawang-intro-540p30.mp4'
import smooth50 from './assets/intro/dawang-intro-720p50.mp4'
import light25 from './assets/intro/dawang-intro-540p25.mp4'

type Hints=Navigator & {deviceMemory?:number;connection?:{downlink?:number;saveData?:boolean;effectiveType?:string}}
const hints=navigator as Hints
export const debug=import.meta.env.DEV?new URLSearchParams(location.search).get('intro'):null
// The previous screening wrote .2 at 46.8 s, before the wave and final
// notes. Do not treat that partial record as proof of a complete showing.
const seenKey='midnight.opening.full.3'
export function watched(){
  try{return localStorage.getItem(seenKey)==='1'}catch{return false}
}
export function remember(){
  try{localStorage.setItem(seenKey,'1')}catch{/* Private storage: stay first-run. */}
}

const standard={smooth,light,framerate:60,bitrate:3200000}
const alternate={smooth:smooth50,light:light25,framerate:50,bitrate:2900000}

// A nominal 120 Hz compositor can actually deliver ~103 ticks/s and
// submit a 60p video only every other tick. Sample the cover, before
// shader work starts. Use the median so a slow paint cannot set the rate.
export async function displayCuts(){
  const next=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
  const periods:number[]=[]
  let prev=await next()
  // Cold font rasterisation can consume hundreds of milliseconds between
  // two ordinary ticks. Bound the number of callbacks, not wall time.
  for(let i=0;i<9&&periods.length<5;i++){
    const now=await next()
    const dt=now-prev
    if(dt>0&&dt<24)periods.push(dt)
    prev=now
  }
  if(periods.length<3)return standard
  const ms=periods.sort((a,b)=>a-b)[Math.floor(periods.length/2)]
  return (ms>=9&&ms<=10.75)||(ms>=18&&ms<=21.5)?alternate:standard
}

async function choose({smooth,light,framerate,bitrate}:typeof standard){
  if(debug==='light')return light
  if(debug==='hd')return smooth
  const link=hints.connection
  const short=Math.min(innerWidth,innerHeight)*devicePixelRatio
  if(link?.saveData||link?.effectiveType==='slow-2g'||link?.effectiveType==='2g'||
    navigator.hardwareConcurrency<=4||(hints.deviceMemory??8)<=3||short<600)return light
  // A network hint often reflects an unrelated previous connection. Prefer
  // bytes actually received for this game; don't add parallel transfer times.
  const assets=(performance.getEntriesByType('resource') as PerformanceResourceTiming[])
    .filter(r=>r.transferSize>32768&&r.responseEnd>r.responseStart)
  const bytes=assets.reduce((sum,r)=>sum+r.encodedBodySize,0)
  const ms=Math.max(...assets.map(r=>r.responseEnd))-Math.min(...assets.map(r=>r.responseStart))
  const mbps=bytes>512000&&ms>0?bytes*.008/ms:link?.downlink
  if(mbps&&mbps<5.5)return light
  if(navigator.mediaCapabilities){
    try{
      const result=await navigator.mediaCapabilities.decodingInfo({type:'file',video:{
        contentType:'video/mp4; codecs="avc1.640020"',width:720,height:1280,bitrate,framerate
      }})
      if(!result.supported||!result.smooth)return light
    }catch{/* Some WebViews expose the interface but reject file queries. */}
  }
  return smooth
}

// The slow-link fallback needs a complete light cut. Stream it into a native
// Blob, not an array of chunks on the JS heap. The immutable MP4 path serves
// identity bytes, so a broken transfer can continue at the exact next byte.
async function lightFile(url:string,signal:AbortSignal,progress:(p:number)=>void){
  const first=await fetch(url,{signal})
  if(!first.ok)throw Error('无法下载开场影片')
  const total=Number(first.headers.get('Content-Length'))
  if(!first.body||!total||first.headers.has('Content-Encoding')||
    first.headers.get('Accept-Ranges')!=='bytes')return first.blob()
  let reader=first.body.getReader()
  let received=0,resumed=false
  const stream=new ReadableStream<Uint8Array>({
    async pull(sink){
      for(;;){
        try{
          const {done,value}=await reader.read()
          if(done){
            if(received!==total)throw Error('影片传输不完整')
            sink.close()
          }else{
            received+=value.byteLength
            sink.enqueue(value)
            progress(.98*received/total)
          }
          return
        }catch(error){
          if(signal.aborted||resumed||received>=total)throw error
          resumed=true
          performance.mark('film:resume')
          const rest=await fetch(url,{signal,headers:{Range:'bytes='+received+'-'}})
          const expected='bytes '+received+'-'+(total-1)+'/'+total
          if(rest.status!==206||!rest.body||rest.headers.get('Content-Range')!==expected||
            rest.headers.has('Content-Encoding')){
            await rest.body?.cancel()
            throw error
          }
          reader=rest.body.getReader()
        }
      }
    },
    cancel:()=>reader.cancel()
  })
  return new Response(stream,{headers:{'Content-Type':'video/mp4'}}).blob()
}

export type Reel={dispose:()=>void,replayURL?:string}
// Wait for decoded pictures AND a playable time range. Use native, seekable
// HTTP video by default; on preload-restricting phones a small complete Blob
// avoids a metadata-only deadlock. No base64, canvas sampling or VideoTexture.
export async function buffer(video:HTMLVideoElement,cuts:typeof standard,progress:(p:number)=>void,replay=false):Promise<Reel>{
  const {light}=cuts
  const source=await choose(cuts)
  const fallback=new AbortController()
  let blob=''
  const release=()=>{
    fallback.abort()
    if(!video.hasAttribute('src'))return
    video.pause()
    video.removeAttribute('src')
    video.load()
    if(blob)URL.revokeObjectURL(blob)
  }
  // A returning player may never request the film. Select a supported cut
  // now, but leave src unset until the replay gesture, even on slow links.
  if(replay)return {dispose:release,replayURL:source}
  async function load(url:string){
    return new Promise<void>((resolve,reject)=>{
      const listeners=new AbortController()
      const {signal}=listeners
      let timeout=0
      const stop=()=>{listeners.abort();clearTimeout(timeout)}
      const fail=()=>{stop();reject(Error('无法缓冲开场影片'))}
      const check=(expired=false)=>{
        const sec=video.buffered.length?video.buffered.end(0)-video.buffered.start(0):0
        // Chromium can finish a small range and deliberately stop
        // preloading until play(). Do not throw away that playable range
        // and download the whole light cut a second time.
        const idle=video.networkState===video.NETWORK_IDLE
        const minimum=2.5
        const target=idle&&video.readyState===4?minimum:4
        progress(Math.min(1,sec/target))
        // A local Blob is already completely buffered. Some WebViews
        // defer decoding until the gesture even with preload="auto".
        if((url===blob&&video.readyState>=1)||(video.readyState>=2&&sec>=target)){
          progress(1)
          stop()
          resolve()
          return
        }
        // A suspend event can arrive with 13 s already buffered, while the
        // first decoded frame is queued behind scene construction. Only
        // abandon a metadata-only preload if it is still empty at expiry.
        clearTimeout(timeout)
        if(url!==blob&&idle&&video.readyState<=1&&sec<minimum){
          if(expired)fail()
          else timeout=window.setTimeout(()=>check(true),1600)
        }else timeout=window.setTimeout(fail,20000)
      }
      // This is an inactivity limit, not a deadline for a slow connection
      // or a busy main thread to finish an otherwise healthy transfer.
      timeout=window.setTimeout(fail,20000)
      for(const t of ['progress','loadedmetadata','loadeddata','canplay','canplaythrough','suspend'])video.addEventListener(t,()=>check(),{signal})
      video.addEventListener('error',fail,{signal})
      video.src=url
      video.load()
    })
  }
  async function download(){
    blob=URL.createObjectURL(await lightFile(light,fallback.signal,progress))
    try{await load(blob)}catch(e){release();throw e}
  }
  if(source===light&&(['2g','slow-2g'].includes(hints.connection?.effectiveType??'')||
      (hints.connection?.downlink??10)<1.8)){
    await download()
  }else{
    try{await load(source)}catch{
      video.removeAttribute('src')
      video.load()
      await download()
    }
  }
  performance.mark('film:buffered')
  return {dispose:release}
}

// Native media controls, external playback and dragging are disabled in
// markup. OS transport controls and script-driven seeks still fire seeking.
export function protect(video:HTMLVideoElement,signal:AbortSignal){
  let checkpoint=0,repair=false
  video.addEventListener('timeupdate',()=>{
    if(!video.seeking&&!repair)checkpoint=video.currentTime
  },{signal})
  video.addEventListener('ratechange',()=>{
    if(video.playbackRate!==1)video.playbackRate=1
  },{signal})
  video.addEventListener('seeking',()=>{
    if(Math.abs(video.currentTime-checkpoint)<.04)return
    repair=true
    video.currentTime=checkpoint
  },{signal})
  video.addEventListener('seeked',()=>{repair=false},{signal})
  const media=navigator.mediaSession
  if(media){
    for(const action of ['seekbackward','seekforward','seekto','nexttrack','previoustrack'] as const){
      try{
        media.setActionHandler(action,()=>{})
        signal.addEventListener('abort',()=>media.setActionHandler(action,null))
      }catch{/* Action unavailable on this device. */}
    }
  }
  return ()=>{
    let end=0
    const ranges=video.played
    for(let i=0;i<ranges.length;i++){
      if(ranges.start(i)>end+.06)break
      end=Math.max(end,ranges.end(i))
    }
    return !repair&&video.ended&&Math.abs(video.duration-50)<.1&&end>=video.duration-.08
  }
}
