import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {Lens} from './art/lens'
import {Studio} from './art/studio'
import {Run,introDuration} from './run'
import {coda} from './coda'
import type {Shelf} from './profile'
import {frontAt,pitch,shape,zoneLength} from './route'
import {clamp,damp,mix,span} from './math'
import {Melody,Conductor} from './art/actor'
import {City} from './art/city'
import {makeTraffic} from './art/traffic'
import {Skyline} from './art/skyline'
import {Sparks} from './art/sparks'
import {Weather} from './art/weather'
import {StreetLife} from './art/life'
import {Harbour} from './art/port'
import {Festival} from './art/festival'
import {Sky,RainStreet} from './art/rain'
import {Gear} from './art/gear'
import {Collectibles} from './art/tokens'
import {group,place} from './art/model'

class Vehicles {
  private models=makeTraffic()
  private pool=new Map<T.Group,T.Group[]>()
  private counts=new Map<T.Group,number>()
  private screens=new Map<T.Group,{surfaces:T.Material[];rail:T.Object3D}>()
  readonly lamps=Array.from({length:4},()=>new T.Vector4(0,0,0,0))
  private stage:T.Group
  private tram:T.Group
  private taxi:T.Group
  private bus:T.Group
  private streetTime=0
  constructor(private scene:T.Scene){
    for(const list of Object.values(this.models))for(const model of list)this.pool.set(model,[])
    const stage=this.stage=group(scene)
    this.tram=place(this.models.tram[0].clone(),stage,-3.05)
    this.taxi=place(this.models.taxi[0].clone(),stage,3.05)
    this.bus=place(this.models.bus[0].clone(),stage)
    this.tram.rotation.y=this.taxi.rotation.y=this.bus.rotation.y=Math.PI
  }
  update(run:Run) {
    this.stage.visible=run.mode==='menu'||run.mode==='intro'
    this.stage.position.z=run.distance
    // Four pairs of lights at most. Use the same leading edge as the
    // collision test so reflected beams keep pace with approaching traffic.
    for(const lamp of this.lamps)lamp.w=0
    let light=0
    if(this.stage.visible){
      // Queuing for the crossing. Let each driver brake separately and
      // keep the reflection tied to the front bumper through the orbit.
      if(run.mode==='menu')this.streetTime=run.elapsed
      const t=this.streetTime+(run.mode==='intro'?run.elapsed:0)
      const tram=this.tram.position.z=14.68-2.18*span(1.62,7.12,t)
      const taxi=this.taxi.position.z=15.41-6.16*span(-.92,5.87,t)
      const bus=this.bus.position.z=41.68-12.76*span(-1.18,11.1,t)
      this.lamps[light++].set(-3.05,this.stage.position.z+tram-shape.tram.d*.5,.741,-.768)
      this.lamps[light++].set(3.05,this.stage.position.z+taxi-shape.taxi.d*.5,.777,-.62)
      this.lamps[light++].set(0,this.stage.position.z+bus-shape.bus.d*.5,.741,-.624)
    }
    this.counts.clear()
    const finish=run.mode==='crash'||run.mode==='result'
    for(const b of run.route.blocks){
      const k=b.kind,z=run.distance-frontAt(b,run.distance)
      if(b.broken||z>shape[k].d+9||z< -111)continue
      // Keep a clear sight line to the two characters when the camera
      // comes down for the finish. Keep their actual rooftop underfoot.
      const gate=k==='jump'||k==='slide'
      const struck=finish&&gate&&b===run.collision
      if(struck?run.finale>.576:finish&&b!==run.landingRamp&&z>.22&&run.ground<shape[k].h-.21)continue
      if(z<3.85&&z> -38&&light<this.lamps.length&&
        (k==='train'||k==='bus'||k==='tram'||k==='taxi')){
        const strength=span(-38,-28,z)*span(3.85,1.4,z)
        this.lamps[light++].set(b.lane*pitch,z,k==='train'?.938:k==='taxi'?.777:.741,strength)
      }
      const models=this.models[k],model=models[(b.service??0)%models.length]
      const pool=this.pool.get(model)!, n=this.counts.get(model)||0
      if(!pool[n]){
        const instance=pool[n]=place(model.clone(),this.scene)
        if(k==='slide'){
          const surfaces:T.Material[]=[]
          instance.traverse(m=>{
            if(m instanceof T.Mesh&&!m.material.transparent){
              const mat=m.material=m.material.clone()
              mat.transparent=true
              mat.forceSinglePass=true
              surfaces.push(mat)
            }
          })
          this.screens.set(instance,{surfaces,rail:instance.getObjectByName('clearance')!})
        }
      }
      const o=pool[n]
      o.visible=true
      o.position.set(b.lane*pitch,0,z-shape[k].d*.5)
      if(gate){
        // Fold only the bar we actually hit. Pooled frames must stand
        // upright again on the next run, including a same-lane retry.
        const drop=struck?span(.009,.391,run.finale):0
        o.rotation.x=-1.61*drop
        o.position.z-=.34*drop
        o.position.y-=.377*span(.684,1,drop)
      }
      const reflect=run.y<12&&z> -44
      if(o.userData.reflect!==reflect){
        o.traverse(m=>{if(m instanceof T.Mesh)m.layers.set(reflect?0:1)})
        o.userData.reflect=reflect
      }
      // After clearing a low lintel it lies between the camera and the
      // runner for a fraction of a second. Let that one gate dissolve.
      if(k==='slide'){
        const centre=Math.abs(o.position.x-run.x)
        const alpha=1-span(.63,1.964,o.position.z)*span(2.2,1.185,centre)
        const {rail,surfaces}=this.screens.get(o)!
        // The deep jade hull lifts both soles. Give a crouching rider
        // that extra clearance, still well below her standing height.
        rail.position.y=run.jade&&run.shield?.436*span(-19,-9,z):0
        for(const mat of surfaces){
          mat.opacity=alpha
          mat.depthWrite=alpha>=.99
        }
        o.visible=alpha>.014
      }
      this.counts.set(model,n+1)
    }
    for(const [k,pool] of this.pool)for(let i=this.counts.get(k)||0;i<pool.length;i++)pool[i].visible=false
  }
}

export class View {
  renderer:T.WebGLRenderer
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(46,1,.067,340)
  composer:EffectComposer
  bloom:UnrealBloomPass
  lens=new Lens()
  studio=new Studio()
  sky:Sky
  skyline:Skyline
  sparks:Sparks
  weather:Weather
  life:StreetLife
  port:Harbour
  festival:Festival
  city:City
  rain:RainStreet
  vehicles:Vehicles
  hero:Melody
  chaser:Conductor
  tokens:Collectibles
  gear:Gear
  private key:T.DirectionalLight
  private neon:T.PointLight
  private follow=0
  private rise=0
  private aim=new T.Vector3()
  private width=1
  private height=1
  private headroom=0
  private resultLift=.151
  private resultSpan=4.51
  quality=1
  economyMirror=false
  private mirroredAt=-1
  preview?:Shelf
  turn=0
  private yaw=0
  private fitting=0
  private focus=0
  detail=false
  private close=0
  private pan=0
  private elevation=0
  frameLook(active:boolean){
    this.detail=active
    this.pan=0
  }
  rotateLook(dx:number,dy:number){
    this.turn+=2*Math.PI*dx
    if(this.detail)this.pan=clamp(this.pan+dy*2.12,-.912,.052)
  }
  constructor(canvas:HTMLCanvasElement){
    const gl=this.renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
    gl.setClearColor(0x272754,1)
    gl.toneMapping=T.ACESFilmicToneMapping
    gl.toneMappingExposure=.93
    gl.info.autoReset=false
    this.scene.fog=new T.FogExp2(0x2a3946,.0151)
    const s=this.scene
    this.sky=new Sky(s)
    this.skyline=new Skyline(s)
    this.rain=new RainStreet(s)
    this.sparks=new Sparks(s)
    this.camera.layers.enable(1)
    this.port=new Harbour(s)
    this.festival=new Festival(s)
    this.city=new City(s)
    this.life=new StreetLife(s)
    this.vehicles=new Vehicles(s)
    this.weather=new Weather(s,this.vehicles.lamps)
    this.tokens=new Collectibles(s)
    this.hero=new Melody(s)
    this.chaser=new Conductor(s)
    this.gear=new Gear(s,this.hero,this.tokens)
    s.add(new T.HemisphereLight(0xd8ece8,0xffc6a9,.956))
    this.key=place(new T.DirectionalLight(0xffdfc5,2.57),s,-2,4,-4)
    place(new T.DirectionalLight(0xa4beff,1.43),s,2,3,4)
    this.neon=place(new T.PointLight(0xff8b78,5.8,8,2),s,-2,2.55,1.23)
    place(new T.PointLight(0x72e2ed,7.54,7,2),s,2.48,2.31,.53)
    this.composer=new EffectComposer(gl)
    this.composer.addPass(new RenderPass(s,this.camera))
    this.bloom=new UnrealBloomPass(new T.Vector2(512,320),.223,.434,1.147)
    // The bloom chain contains only full-screen colour filters. The
    // street's depth texture stays intact for focus, AA and speed trails.
    const {renderTargetBright,renderTargetsHorizontal,renderTargetsVertical}=this.bloom
    for(const t of [renderTargetBright,...renderTargetsHorizontal,...renderTargetsVertical])t.depthBuffer=false
    this.composer.addPass(this.bloom)
    this.composer.addPass(this.lens)
    for(const target of [this.composer.renderTarget1,this.composer.renderTarget2]){
      target.depthTexture=new T.DepthTexture(1,1)
    }
    this.resize()
  }
  async prepare(run:Run,progress?:(p:number)=>void){
    // Queue the scene's GLSL variants before uploading the large textures.
    // Both the mirror and the scene render to linear offscreen targets.
    // Include both shop and market materials, including rooftop and steam
    // shaders first seen on the ascent. The real run stays at the origin.
    await Promise.all([this.gear.ready,this.city.ready])
    progress?.(.26)
    this.city.update(zoneLength-66,false,16)
    this.vehicles.update(run)
    this.rain.update(0,0,this.vehicles.lamps)
    this.tokens.update(run,this.gear.winged)
    const sample=group(this.scene,0,.5,-19)
    this.city.prime(sample)
    this.tokens.prime(sample)
    const compile=(root:T.Object3D)=>{
      this.renderer.setRenderTarget(this.composer.readBuffer)
      const work=this.renderer.compileAsync(root,this.camera,this.scene)
      this.renderer.setRenderTarget(null)
      return work
    }
    const street=compile(this.scene)
    await this.hero.ready
    progress?.(.5)
    this.studio.bind(this)
    const programs=Promise.all([street,compile(this.hero.root)])
    // Stream the large maps to the driver in groups while shaders link.
    // A single warm-up draw used to stall on two complete 4K outfits, all
    // the shop signs and the route atlases in the same browser task.
    if(progress){
      const maps=new Set<T.Texture>()
      this.scene.traverse(object=>{
        if(object instanceof T.Mesh&&object.material.map?.image)maps.add(object.material.map)
      })
      let pixels=0
      for(const map of maps){
        this.renderer.initTexture(map)
        pixels+=map.image.width*map.image.height
        if(pixels>4500000){pixels=0;await new Promise(requestAnimationFrame)}
      }
    }
    await programs
    progress?.(.74)
    if(progress)await new Promise(requestAnimationFrame)
    // compileAsync does not populate vertex buffers or upload the maps.
    // Draw the first stretch into a tiny viewport before the curtain lifts;
    // the board, airborne gear and conductor are all still in the scene.
    const target=this.composer.readBuffer
    const viewport=target.viewport.clone()
    const c=new T.PerspectiveCamera(63,1.8,.05,210)
    c.layers.enable(1)
    c.layers.enable(2)
    c.position.set(0,3.56,6.25)
    c.lookAt(0,1.05,-10)
    target.viewport.set(0,0,16,9)
    this.renderer.setRenderTarget(target)
    try{
      const draw=()=>this.renderer.render(this.scene,c)
      if(this.quality&&matchMedia('(pointer:fine)').matches)this.hero.primeOutfits(draw)
      else draw()
    }finally{
      this.renderer.setRenderTarget(null)
      target.viewport.copy(viewport)
      sample.clear()
      sample.removeFromParent()
    }
    progress?.(1)
  }
  frameMenu(){
    // The title sits in the space between the phone's safe area and the hat.
    const notch=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--notch'))
    this.headroom=this.width<=this.height?span(.025,.08,notch/this.height)*.385:0
  }
  frameResult(headerBottom:number,scoreTop:number){
    // Badges, tickets, wrapped stats and the home indicator take real space.
    // Fit her hat and both shoes between them at the portrait camera's FOV.
    const top=headerBottom/this.height+.006,bottom=scoreTop/this.height-.039
    this.resultLift=clamp(.51-(top+bottom)*.5,.1,.272)
    this.resultSpan=(2.058+(this.hero.denim?.069:0))/clamp(bottom-top,.29,.564)
  }
  resize(){
    const w=this.width=window.innerWidth, h=this.height=window.innerHeight
    this.mirroredAt=-1
    this.frameMenu()
    this.studio.resize(w,h)
    const ratio=Math.min(window.devicePixelRatio,Math.sqrt((this.quality?2120000:1060000)/(w*h)),this.quality?2:1.45)
    const rw=Math.round(w*ratio),rh=Math.round(h*ratio)
    this.renderer.setSize(rw,rh,false)
    this.composer.setSize(rw,rh)
    const bloomRatio=Math.min(this.quality?.708:.54,(this.quality?952:638)/Math.max(rw,rh))
    this.bloom.setSize(rw*bloomRatio,rh*bloomRatio)
    this.rain.size(rw,rh,this.quality?.43:.31)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
  }
  // Shoot the turn from the running camera. Stay centred for the reaction,
  // follow the seat down, then make room for the score as the cap lands.
  private curtain(run:Run,phone:number){
    const c=this.camera,t=run.finale,hat=this.hero.denim?1:0
    const near=span(.036,.491,t),down=span(.399,.792,t)
    const show=span(.87,1.841,t),up=span(.733,1.284,t)
    const refit=run.mode==='result'?phone*span(.0,.319,run.elapsed):0
    const width=this.width,height=this.height
    const dip=t-coda.sit
    const thump=dip<0?0:Math.sin(dip*39.8)*Math.exp(-dip*12.1)
    const punch=span(.054,.282,t)*span(.71,.351,t)
    const loft=span(.741,.973,t)*span(1.332,1.134,t)
    const gaze=.157+.139*punch+.022*Math.sin(t*1.173)*show
    const distance=4.864+1.09*phone+.188*show
    const incline=this.hero.incline
    const elevation=.202+.037*down-.103*show-.81*incline
    // She can be well above the street after leaping off a roof. Ride
    // down with her, leaving room to see the landing before pushing in.
    const air=run.y-run.ground
    const y=this.hero.root.position.y+1.146-.451*down+.163*up+hat*.037-.049*thump+.131*loft-.164*incline
    const z=.434+.571*down+.906*incline
    const radius=distance*Math.cos(elevation)
    const x=run.x+.041*hat*show
    this.aim.x=mix(this.aim.x,x,near)
    this.aim.y=mix(this.aim.y,y,near)
    this.aim.z=mix(this.aim.z,z,near)
    c.position.x=mix(c.position.x,x-Math.sin(gaze)*radius,near)
    c.position.y=mix(c.position.y,y+Math.sin(elevation)*distance+.073*thump,near)
    c.position.z=mix(c.position.z,z+Math.cos(gaze)*radius,near)
    c.lookAt(this.aim)
    c.rotateZ(.048*punch-.017*thump+run.shake*Math.sin(71*run.clock)*.027)
    const compact=2.535+.112*hat-.197*punch+.256*down-.221*up+.47*phone+.174*loft+.447*air
    const closing=2.392+.113*hat
    const target=mix(compact,closing+phone*(1.779+.412*span(420,520,run.distance)),show)
    const entry=.408*span(.405,.774,t)*span(1.2,.845,t)
    const full=Math.max((1.589+entry)/c.aspect,mix(target,this.resultSpan,refit))
    c.fov=mix(c.fov,2*Math.atan(.5*full/distance)*180/Math.PI,near)
    const lift=mix(.148,this.resultLift,refit)
    c.setViewOffset(width,height,-width*(1-phone)*.166*show,height*phone*show*lift,width,height)
  }
  private frameCamera(run:Run,dt:number) {
    const c=this.camera,t=run.clock
    const menu=run.mode==='menu',intro=run.mode==='intro'
    const u=menu?0:intro?run.elapsed/introDuration:1
    const blend=span(.17,1,u)
    const film=1-blend
    const shop=this.focus
    const fall=span(.057,.591,run.finale)
    const phone=mix(span(1.12,.64,c.aspect),c.aspect<=1?1:0,Math.max(fall,film))
    // Follow big jumps before the head reaches the pickup ribbon. On a
    // normal hurdle keep more of the road in view for the next decision.
    const height=run.y-run.ground
    const targetY=run.sky?run.y:Math.max(run.y-1.75+.92*span(2.12,3.448,height),run.ground+.295*height)
    this.follow=damp(this.follow,run.x,9.9,dt)
    this.rise=run.sky?run.y:damp(this.rise,targetY,8.5,dt)
    if(menu)this.follow=this.rise=0
    const air=run.flightMix
    const rush=this.hero.rush,crest=rush.crest
    const push=rush.surge*(1-crest)
    const bump=rush.hit*Math.sin(t*63)
    const wobble=Math.sin(run.step*2)*.017*blend*(1-air)
    const h=mix(this.rise,run.y,span(0,.16,air))
    const startAngle=.147+.028*Math.sin(t*.49)
    const hat=this.hero.denim?.164:0
    const close=this.close=damp(this.close,this.detail?1:0,11.7,dt)
    this.elevation=damp(this.elevation,this.pan,20,dt)
    c.layers.set(0)
    c.layers.enable(1)
    if(this.studio.active){
      this.studio.frame(c,this.hero.denim,close,this.elevation)
      return
    }
    const framing=1.402+hat*.452+this.elevation
    const a=mix(startAngle,Math.PI,span(.16,.94,u))
    // A full sidestep is wider than half the viewport in portrait. Carry
    // part of that motion with the hips; retain the slower pan on desktop.
    const narrow=phone*blend
    const rail=mix(this.follow,run.x,narrow*(.45+.24*span(.47,.355,c.aspect)))
    const pet=this.preview==='flight'&&this.gear.winged
    let radius=mix(3.26+hat+.044*Math.sin(t*.94)+phone*(1.03+(.396+this.headroom)*(1-shop))+shop*(.275+phone*.167)+.353*this.fitting,5.64+phone*1.79+air*.78,blend)
    if(this.preview==='flight'&&phone){
      const span=pet?(this.hero.trial?6.321:5.788):Math.max(5.772,2.724/c.aspect)
      radius=Math.max(radius,span)
    }
    const y=mix(1.415+phone*.16,3.39+wobble+air*.87,blend)+.5*Math.sin(Math.PI*blend)+h
    radius=mix(radius-.099*rush.hit+.059*push,4.95+phone*1.37,crest)
    c.position.set(Math.sin(a)*radius+(.67+.085*narrow)*rail+Math.sin(t*97)*run.shake*.116,
      mix(y,2.38+h,crest)+Math.sin(t*131)*run.shake*.094+.036*bump,-Math.cos(a)*radius)
    // The normal camera lags behind a sidestep. Ease that lag away only
    // beside tall vehicles, so its near plane never enters the sidewall.
    if(run.mode==='play'&&!run.sky){
      for(const b of run.route.blocks){
        const {h,d,w}=shape[b.kind]
        if(b.broken||h<3.2||run.y>h-.25||b.kind==='ramp')continue
        const front=run.distance-frontAt(b,run.distance)
        if(front<0||front>d+9)continue
        const side=run.x-b.lane*pitch
        const pad=w*.5+.235
        if(Math.abs(side)<pad)continue
        const overlap=pad-(c.position.x-b.lane*pitch)*Math.sign(side)
        if(overlap>0)c.position.x+=Math.sign(side)*overlap*span(0,1.13,front)*span(d+9,d+6,front)
      }
    }
    this.aim.set(rail*(.56+.116*narrow),mix(1+hat*.152+.171*this.fitting,1.306,blend)+h+.244*air+
      run.climb*.949+.021*Math.cos(t*1.22)*film,-6*span(.57,1,u))
    if(rush.air){
      // The little orbit belongs to the take-off. Track the near lane
      // during it, then reveal the coin path as the wings unfold.
      c.position.x=mix(c.position.x,run.x,crest)
      this.aim.x=mix(this.aim.x,run.x,crest)
      this.aim.y=mix(this.aim.y-.267*air,1.151+hat*.34+h,crest)
      this.aim.z=mix(this.aim.z,-.58,crest)
    }
    // Focus and elevation are independent of manual orbit. Keep her
    // centred on the same patch of pavement while moving in to see fabric.
    this.aim.y=mix(this.aim.y,framing,close)
    c.position.y+=close*.179
    c.lookAt(this.aim)
    c.rotateZ(.032*Math.sin(blend*Math.PI)-run.lean*(.033+.015*push)+run.shake*Math.sin(t*71)*.027+
      .006*bump-.046*Math.sin(rush.spin)*crest)
    c.fov=mix(43.1+phone*4.45,57+phone*10+clamp((run.speed-15)*.38,0,6)+air*5,blend)+Math.sin(Math.PI*blend)*5
    const panorama=44.716+phone*18.19
    const sweep=2*Math.atan(2.103/(radius*c.aspect))*180/Math.PI
    c.fov=mix(c.fov+6.73*push-2.13*rush.hit,Math.max(panorama,sweep),crest)
    if(run.finale>=0){this.curtain(run,phone);return}
    if(close>.001){
      const band=mix(1.578,Math.max(2.662,1.348/c.aspect),phone)
      const zoom=2*Math.atan(.5*band/radius)*180/Math.PI
      c.fov=mix(c.fov,zoom,close)
    }
    const w=this.width,h0=this.height
    const horizontal=pet?this.gear.frameFlight(c):-(1-phone)*.166*film
    const vertical=this.preview==='flight'?.145:(.083*shop+.003)*film
    c.setViewOffset(w,h0,w*horizontal,h0*phone*vertical,w,h0)
  }
  render(run:Run,dt:number) {
    this.renderer.info.reset()
    const plain=this.studio.plain
    if(!plain){
      this.skyline.update(run.coast,run.clock,run.y)
      this.sky.update(run.clock,run.route.seed)
      this.weather.update(run,this.quality,this.studio.active,!!this.preview)
      this.port.update(run.coast,run.clock,run.y)
      this.festival.update(run,this.renderer.domElement.height)
      this.city.update(run.distance,run.mode==='menu'||run.mode==='intro',run.y,run.clock,run.route.seed)
      this.life.update(run.distance,run.clock,run.y,run.route.seed)
      this.vehicles.update(run)
      this.tokens.update(run,this.gear.winged)
    }
    const studio=this.preview
    const riding=studio==='board'&&this.hero.trial
    const flying=studio==='flight',soaring=flying&&this.hero.trial
    this.hero.update(run,dt,riding?this.gear.selection:-1,this.studio.active,
      this.gear.legendary,this.gear.winged,soaring)
    this.chaser.update(run,dt,this.hero)
    this.gear.update(run,dt,soaring)
    this.fitting=damp(this.fitting,riding?1:soaring&&this.gear.winged?2.17:soaring?1:0,12,dt)
    this.focus=damp(this.focus,studio?1:0,11.3,dt)
    if(!studio){
      this.turn=0
      if(Math.abs(this.yaw)>Math.PI)this.yaw=Math.atan2(Math.sin(this.yaw),Math.cos(this.yaw))
    }
    this.yaw=damp(this.yaw,this.turn,studio?19:16,dt)
    this.hero.root.visible=studio==='board'?riding:!flying||soaring
    this.hero.shade.visible=this.hero.root.visible&&!flying
    if(run.mode==='menu')this.hero.root.rotation.y+=this.yaw
    if(studio==='board')this.gear.preview(this.yaw,run.clock,riding)
    if(flying)this.gear.previewFlight(this.yaw,run.clock,soaring)
    this.gear.wake(run,dt,!!studio)
    if(this.hero.shade.visible)this.hero.ground(run,plain)
    this.sparks.update(run,dt,this.gear.tint,this.hero)
    this.rain.update(run.clock,run.distance,this.vehicles.lamps,run.route.circuit.coastOffset)
    this.frameCamera(run,dt)
    this.neon.position.x=run.x-2.47
    this.neon.position.z=1.05+Math.sin(run.distance*.25)
    this.neon.position.y=run.y+2.73
    // The airborne hero has no reflection on a street 37 metres below.
    // The skyline and ferries remain in the water throughout the flight.
    const high=run.y>12
    // On constrained devices only the wet-road reflection can reuse an
    // exposure. The main camera, character, hit feedback and simulation
    // always advance together. Never carry a reflection across a cut.
    const steady=this.economyMirror&&run.mode==='play'&&!run.sky&&!this.hero.rush.air&&
      Math.abs(run.lean)<.22&&run.shake<.02
    // Reuse at most once, and never for a gap over 50 ms. A 30 Hz time
    // threshold alone restores every mirror draw when the device is
    // already below 30 FPS, exactly when the extra pass hurts the most.
    const age=run.clock-this.mirroredAt
    const reflect=!plain&&(!steady||age<=0||age>.05)
    if(reflect){
      if(high)this.hero.root.visible=this.tokens.root.visible=false
      this.rain.reflect(this.renderer,this.scene,this.camera)
      if(high)this.hero.root.visible=this.tokens.root.visible=true
      this.mirroredAt=steady?run.clock:-1
    }else{
      this.mirroredAt=-1
      this.camera.updateMatrixWorld()
    }
    this.bloom.enabled=!plain
    const end=run.mode==='crash'||run.mode==='result'
    const face=run.mode==='menu'?1:run.mode==='intro'?span(1.54,.29,run.elapsed):end?(run.mode==='result'?.908:.908*span(.38,.978,run.elapsed)):0
    const speed=clamp((run.speed-18)/24)+run.flightMix*.24+Math.abs(run.lean)*.305
    const warning=run.stumble>0?(.51+.411*Math.cos(run.clock*8.3))*clamp(run.stumble*2):0
    const depth=this.lens.subject(this.camera,run.x,run.y+(run.sliding?.643:1.037),run.lean,run.flightMix,warning,this.sparks.pulse)
    const focus=end?Math.max(3.077,depth-1.14):this.camera.position.length()
    this.lens.motion(this.hero.rush,run.clock,end?span(.177,.763,run.finale):0)
    this.lens.update(this.composer.readBuffer,plain?0:face,focus,end?0:clamp(speed))
    // The mirror rendered this same scene a moment ago. Only visibility
    // changed: reuse world transforms for the main view, including bones.
    // A studio shot or a reused reflection still needs its normal update.
    this.scene.matrixWorldAutoUpdate=!reflect
    try{this.composer.render(dt)}
    finally{this.scene.matrixWorldAutoUpdate=true}
    if(!plain)this.weather.expose(this.renderer,this.camera)
  }
}
