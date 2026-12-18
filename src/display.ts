import type {Quality} from './profile'
import type {View} from './view'

// Use wall frame times before simulation clamping. Do not treat a hidden tab,
// loading frame, pause or orientation change as GPU pressure.
export class Display {
  private elapsed=0
  private samples=0
  private warmup=1.7
  private pressure=0
  private recovery=0
  private retried=false
  private setting:Quality
  fps=0
  dirty=true
  constructor(private view:View,setting:Quality){
    this.setting=setting
    this.mirrorBudget()
    if(setting==='medium')this.level(0)
  }
  private mirrorBudget(){
    this.view.economyMirror=this.setting==='medium'||this.setting==='auto'&&(
      !this.view.quality||navigator.hardwareConcurrency<=4||matchMedia('(pointer:coarse)').matches)
  }
  get levelName(){return this.view.quality?'高':'中'}
  private level(level:number){
    if(level===this.view.quality)return
    this.view.quality=level
    this.mirrorBudget()
    this.resize()
  }
  resize(){
    this.view.resize()
    this.dirty=true
    this.warmup=.91
    this.clear()
  }
  select(setting:Quality){
    this.setting=setting
    this.retried=false
    this.mirrorBudget()
    this.clear()
    this.level(setting==='medium'?0:1)
  }
  private clear(){
    this.pressure=this.recovery=0
    this.samples=this.elapsed=0
  }
  sample(seconds:number,paused:boolean){
    if(paused||document.hidden||seconds<=0||seconds>.43){
      this.elapsed=this.samples=0
      return
    }
    if(this.warmup>0){
      this.warmup-=seconds
      return
    }
    this.elapsed+=seconds
    this.samples++
    if(this.elapsed<1.067)return
    this.fps=Math.round(this.samples/this.elapsed)
    this.elapsed=this.samples=0
    if(this.setting!=='auto')return
    if(this.view.quality) {
      this.pressure=this.fps<52?this.pressure+1:Math.max(0,this.pressure-1)
      if(this.fps<39||this.pressure>=(this.fps<45?2:4))this.level(0)
    }else if(!this.retried) {
      this.recovery=this.fps>=59?this.recovery+1:0
      if(this.recovery>=19){
        this.retried=true
        this.level(1)
      }
    }
  }
}
