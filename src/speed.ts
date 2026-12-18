// Read this navigation only; no probe fetches,
// IP lookup, analytics, storage writes or changes to the playback gate.
export function showSpeed(boot:HTMLElement,signal:AbortSignal){
  const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined
  const box=document.createElement('div')
  box.className='timing'
  const seconds=(t?:number)=>t===undefined?'—':(t/1000).toFixed(2)+' s'
  const mark=(name:string)=>performance.getEntriesByName(name)[0]?.startTime
  function render(){
    const first=mark('first-contentful-paint')
    const ready=mark('cover:ready')
    const path=nav?[nav.nextHopProtocol?.toUpperCase(),'DNS '+seconds(nav.domainLookupEnd-nav.domainLookupStart),
      '首字节 '+seconds(nav.responseStart)]:[]
    box.textContent=path.filter(Boolean).join('  ·  ')+'\n首屏 '+seconds(first)+'  ·  就绪 '+seconds(ready)
  }
  boot.append(box)
  render()
  if('PerformanceObserver' in window){
    const observer=new PerformanceObserver(render)
    observer.observe({entryTypes:['paint','mark']})
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
  }
}
