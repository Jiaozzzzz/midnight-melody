import * as T from 'three'
import {Run} from '../run'
import {clamp,damp,span} from '../math'
import {Slipstream,Wake} from './stream'
import {mesh,place} from './model'
import {DeckAura} from './aurora'
import {jetpack,type Collectibles} from './tokens'
import {makeRides,type Moonwing,type Jade} from './heirlooms'
import {board,decks,illuminateDeck} from './decks'
import {jadeDeck} from '../profile'
import type {Melody} from './actor'

const count=29
// Ribbon sections are advected in world space so a lane change writes
// its arc into the trail instead of rotating the entire flame.
class Exhaust {
  private geo=new T.BufferGeometry()
  private pos=new T.BufferAttribute(new Float32Array((count+1)*2*3),3)
  private mat:T.ShaderMaterial
  private wake=new Wake(count)
  private clock=0
  readonly mesh:T.Mesh
  constructor(scene:T.Object3D,private fine=false){
    const tri:number[]=[],uv:number[]=[]
    for(let i=0;i<=count;i++){
      const a=i*2
      uv.push(0,i/count,1,i/count)
      if(i<count)tri.push(a,a+2,a+1,a+2,a+3,a+1)
    }
    this.pos.setUsage(T.DynamicDrawUsage)
    this.geo.setAttribute('position',this.pos)
    this.geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    this.geo.setIndex(tri)
    this.mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{tone:{value:new T.Color()},time:{value:0},energy:{value:1}},
      vertexShader:`varying vec2 v;void main(){
        v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`
        uniform vec3 tone;
        uniform float time,energy;
        varying vec2 v;
        void main(){
          float across=abs(v.x*2.-1.);
          float power=pow(max(0.,1.-v.y),1.49);
          float core=1.-smoothstep(.08,.42,across);
          float wave=sin(62.*v.y-52.*time+v.x*4.);
          vec3 c=tone*(.97+.19*wave)+mix(tone,vec3(1.),.916)*core*1.53;
          float ember=1.-smoothstep(.37,.91,v.y);
          gl_FragColor=vec4(c*1.31,energy*power*(1.-across*across)*(.82+.18*ember));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.mesh=mesh(scene,this.geo,this.mat)
    this.mesh.frustumCulled=false
    if(fine)this.mesh.layers.set(1)
  }
  update(visible:boolean,x:number,y:number,z:number,speed:number,color:number,dt:number,vertical:boolean,strength=1) {
    this.mesh.visible=visible
    if(!visible){this.wake.active=false;return}
    this.mat.uniforms.energy.value=strength
    this.mat.uniforms.tone.value.set(color)
    this.clock+=dt
    this.mat.uniforms.time.value=this.clock
    const w=this.fine?.048:vertical?.181:.146
    const step=Math.max(speed*.96,12.46)*dt
    const length=this.fine?1.86:vertical?2.016:2.793
    this.wake.feed(x,y,z,step,length)
    for(let j=count;j>=0;j--){
      const p=this.wake.path[j]
      const age=j/count
      if(vertical){
        p.y=y-age*(1.123+.361*age)+age*.043*Math.sin(this.clock*24+age*15)
      }
      const width=w*(1-j/(count*1.11))
      const dy=this.fine?width*.68:vertical?width*.44:0
      this.pos.setXYZ(j*2,p.x-width,p.y-dy,p.z)
      this.pos.setXYZ(j*2+1,p.x+width,p.y+dy,p.z)
    }
    this.pos.needsUpdate=true
  }
}

export class Gear {
  private aura:DeckAura
  private active=0
  private boards:T.Group[]=[]
  private trails:Exhaust[]=[]
  private wisps:Exhaust[]
  private glint=0
  readonly ready:Promise<void>
  flight=0
  private jade!:Jade
  private moon!:Moonwing
  private saddle=new T.Group()
  private jet=jetpack()
  private showPack=this.jet.clone()
  private nozzles=[new T.Vector3(),new T.Vector3()]
  private stream:Slipstream
  private pop=0
  private lift=0
  private shield:T.Mesh
  private protect:T.ShaderMaterial
  constructor(scene:T.Scene,private hero:Melody,tokens:Collectibles){
    for(let i=0;i<jadeDeck;i++)this.boards.push(place(board(i),scene))
    scene.add(this.saddle,this.showPack)
    this.ready=makeRides().then(rides=>{
      this.jade=rides.board
      this.boards.push(place(this.jade.root,scene))
      this.moon=rides.gecko
      this.saddle.add(this.moon.root)
      this.moon.root.scale.set(3.05,2.96,3.12)
      this.moon.root.position.set(.012*3.05,-.237*2.96,.13*3.12)
      tokens.perch(rides.token)
    })
    this.aura=new DeckAura(scene)
    this.stream=new Slipstream(scene)
    this.trails=[new Exhaust(scene),new Exhaust(scene)]
    this.wisps=[new Exhaust(scene,true),new Exhaust(scene,true)]
    hero.mount.add(this.jet)
    this.jet.position.set(.012,.244,-.591)
    this.jet.scale.set(.999,.677,.89)
    this.jet.rotation.y=Math.PI
    this.protect=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{alpha:{value:0},tone:{value:new T.Color()},progress:{value:1}},
      vertexShader:`
        varying vec3 n,eye;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          eye=normalize(-p.xyz); n=normalize(normalMatrix*normal);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec3 n,eye;
        uniform vec3 tone; uniform float alpha,progress;
        void main(){
          float e=pow(max(0.,1.-abs(dot(normalize(n),normalize(eye)))),3.);
          float band=abs(n.y+.91-1.937*progress);
          float shimmer=(1.-smoothstep(.0,.056,band))*(1.-smoothstep(.8,1.,progress));
          gl_FragColor=vec4(tone*1.9,e*alpha+shimmer*(.066+.317*e));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    this.shield=mesh(scene,new T.SphereGeometry(1,24,16),this.protect)
  }
  private up=new T.Vector3(0,1,0)
  // The counter borrows the existing geometry and textures, never the
  // transforms, visibility or selection of the board used for a real run.
  displayBoard(id:number){
    const copy=this.boards[id].clone()
    copy.position.set(0,0,0)
    copy.rotation.set(0,0,0)
    copy.scale.setScalar(1)
    copy.visible=true
    return copy
  }
  preview(angle:number,t:number,riding:boolean){
    const b=this.boards[this.active]
    b.visible=true
    if(this.legendary)this.jade.glow(t,riding?.527:.002,riding)
    if(riding){
      this.hero.root.position.applyAxisAngle(this.up,angle)
      b.position.copy(this.hero.deck.position).applyAxisAngle(this.up,angle)
      b.quaternion.copy(this.hero.deck.rotation)
      b.rotateOnWorldAxis(this.up,angle)
      b.scale.setScalar(1)
      this.aura.catch(this.hero.wavingHand,this.hero.flourish,this.hero.orbit)
      this.aura.set(b,this.active,t,'trial')
      return
    }
    b.position.set(0,1.038+.05*Math.sin(t*2.41),.037)
    if(this.legendary){
      b.rotation.set(.418+.055*Math.sin(t*1.91),Math.PI-.762+angle+.103*Math.sin(t),-.041,'YXZ')
      b.scale.setScalar(1.235)
      return
    }
    // Present the deck diagonally with its top surface towards the shop camera.
    b.rotation.order='ZYX'
    b.rotation.set(1.192+.078*Math.sin(t*1.47),Math.PI+angle-.375+.135*Math.sin(t),.398)
    b.scale.setScalar(1.187)
    this.aura.set(b,this.active,t,'gallery')
  }
  previewFlight(angle:number,t:number,riding:boolean){
    if(riding){
      this.hero.root.position.applyAxisAngle(this.up,angle)
      if(this.winged)this.saddle.rotateOnWorldAxis(this.up,angle)
      return
    }
    const o=this.winged?this.saddle:this.showPack
    o.visible=true
    if(this.winged){
      this.moon.pose(t,.34,.117*Math.sin(t*2.112),0,0)
      o.position.set(.011,1.038+.081*Math.sin(t*2.92),.169)
      o.rotation.set(.127,Math.PI-.591+angle+.053*Math.sin(t),.044*Math.sin(t*1.36),'YXZ')
      o.scale.setScalar(.86)
    }else{
      o.rotation.set(.121,Math.PI+.31+angle,.14,'YXZ')
      o.position.set(0,1.071+.071*Math.sin(t*2.92),0)
      o.scale.setScalar(1.178)
    }
  }
  frameFlight(camera:T.PerspectiveCamera){
    camera.clearViewOffset()
    camera.updateMatrixWorld()
    const {left,right}=this.moon.frame(camera)
    const portrait=camera.aspect<=1
    const width=portrait?.878:.454
    const gain=Math.max(1,(right-left)/width)
    camera.fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*gain)*180/Math.PI
    // Leave the scene still when there is room either side of the subject.
    const offset=clamp(0,right/gain-width*.5,left/gain+width*.5)
    return offset-(portrait?0:.209)
  }
  // Preview rotation is applied after the race transform. Read the sockets
  // here, once the mesh and rider are in their final pose for this frame.
  wake(g:Run,dt:number,show:boolean){
    const flying=this.winged&&this.saddle.visible
    const glide=this.legendary&&this.jade.root.visible
    const source=flying?'wing':glide?'jade':undefined
    if(source){
      if(flying)this.saddle.updateMatrixWorld(true)
      if(glide&&show)this.jade.root.updateMatrixWorld()
      for(let i=0;i<2;i++){
        if(flying)this.moon.tip(i,this.nozzles[i])
        else this.jade.nozzle(i,this.nozzles[i])
      }
    }
    this.stream.update(g,dt,this.hero.rush,this.nozzles,source,show,this.hero.trial)
  }
  get winged(){return this.flight===0}
  get legendary(){return this.active===jadeDeck}
  get selection(){return this.active}
  get tint(){return decks[this.active].strip}
  select(id:number){this.active=id}
  update(g:Run,dt:number,soaring:boolean) {
    illuminateDeck(g.clock)
    const on=g.shield>0&&!g.sky&&g.mode==='play'
    const jet=!this.winged&&(g.sky&&g.mode==='play'||soaring)
    const mount=this.hero.saddle
    this.showPack.visible=false
    this.saddle.visible=mount.size>.002
    if(this.saddle.visible){
      this.saddle.position.copy(mount.position)
      this.saddle.position.y-=(1-mount.size)*.849
      this.saddle.quaternion.copy(mount.rotation)
      this.saddle.scale.setScalar(mount.size)
      this.moon.pose(g.clock,.89+.111*Math.abs(g.climb),mount.bank,g.climb,mount.size,soaring?.873:this.hero.rush.crest)
    }
    const t=g.clock,b=this.boards[this.active],color=jet?0x42e5ff:decks[this.active].strip
    this.pop=damp(this.pop,on?1:0,on?25:39,dt)
    const boardVisible=this.pop>.04&&!g.sky&&!soaring
    for(const candidate of this.boards)candidate.visible=candidate===b&&boardVisible
    const tuck=g.sliding?span(0,.16,g.rolling)*span(1,.8,g.rolling):0
    b.position.copy(this.hero.deck.position)
    b.quaternion.copy(this.hero.deck.rotation)
    b.scale.setScalar(this.pop)
    this.aura.set(b,this.active,t,'race',g.lean,dt)
    if(this.legendary)this.jade.glow(t,this.pop,true)
    this.lift=damp(this.lift,jet&&(soaring||g.power.jet>.134)?1:0,jet?28:22,dt)
    this.jet.visible=this.lift>.029
    const pack=this.lift*.719
    this.jet.scale.set(1.092*pack,.776*pack,.881*pack)
    this.jet.position.y=.095
    this.jet.position.z=-.445-.107*this.lift-.056*g.flightMix
    this.jet.rotation.x=.09+.021*Math.cos(7.6*t)
    this.jet.rotation.z=-g.lean*.119
    this.shield.visible=on||g.invincible>0
    this.shield.position.set(g.x,g.y+1.173-.446*tuck,0)
    this.shield.scale.set(.924,1.347-.515*tuck,.924)
    const halo=on&&this.legendary?.36:1
    this.protect.uniforms.alpha.value=!on?.265:.031+.6*halo*span(17.28,18,g.shield)+.18*span(3,0,g.shield)*(.59+.41*Math.sin(t*15))
    this.protect.uniforms.tone.value.set(color)
    this.protect.uniforms.progress.value=on?clamp((18-g.shield)/.65):1
    const charge=g.mode==='play'?Math.max(
      .346*Math.abs(g.lean),g.diving?.57:g.sliding?.28:g.airborne?.181:0,.216*g.flightMix
    ):0
    this.glint=damp(this.glint,charge,charge>this.glint?29:17,dt)
    if(jet)this.jet.updateWorldMatrix(true,false)
    if(boardVisible)b.updateMatrixWorld()
    for(let i=0;i<2;i++){
      const s=i?1:-1
      const p=this.nozzles[i]
      if(jet)p.set(s*.364,-.491,.034).applyMatrix4(this.jet.matrixWorld)
      else p.set(s*.2,-.053,.674).applyMatrix4(b.matrixWorld)
      this.trails[i].update(boardVisible&&!this.legendary||jet&&this.lift>.51,p.x,p.y,p.z,g.speed,color,dt,jet)
      // The streak starts on the animated cuff, not a fixed point on
      // the torso. Its path records the arc of a roll or a lane change.
      const trace=this.glint>.027&&g.mode==='play'&&!this.hero.rush.air&&!(on&&this.legendary)
      if(trace)this.hero.trailAnchor(i,p)
      this.wisps[i].update(trace,p.x,p.y,p.z,g.speed,i?0x68dcff:0xff75a7,dt,false,this.glint)
    }
  }
}
