import * as T from 'three'
import {clamp,mix} from '../math'
import type { Run } from '../run'
import type {Moonwing} from './heirlooms'
import {pitch,type Prize} from '../route'
import {word} from '../profile'
import {bake,box,canvas,cyl,glow,group,line,lock,mesh,oval,repeats,ring,surface,texture} from './model'
import {blossom,doubleScore,gold,letter,pearl,relief,ruby,sneaker,treasure} from './charms'
import {Atlas} from './signs'

export function star(r:number,depth:number,n=5) {
  const shape=new T.Shape()
  for(let j=0;j<n*2;j++){
    const s=(j%2?.51:1)*r,ang=j*Math.PI/n
    if(!j)shape.moveTo(0,r)
    else shape.lineTo(Math.sin(ang)*s,Math.cos(ang)*s)
  }
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:.009,bevelThickness:.009})
}
const mint=glow(0x53fcfd,2.55)
const lemon=glow(0xffde49,1.88)
// The existing glow texture is amber. Multiply in linear space to light
// the two forks separately without extra sprites or an extra render pass.
const goldLight=new T.Color(1,1,1),roseLight=new T.Color(.093,1.18,15.3)
const brass=surface(0xf68217,.34,.23)

export function token() {
  const g=new T.Group()
  cyl(g,brass,0,0,0,.296,.095,28).rotation.x=Math.PI/2
  for(const s of [-1,1]){
    ring(g,lemon,0,0,s*.045,.263,.023,24)
    ring(g,glow(0xffb322,1.21),0,0,s*.054,.23,.009,24)
    cyl(g,glow(0xef8213,.893),0,0,.048*s,.228,.024,26).rotation.x=Math.PI/2
    const star=relief(g,.193,0,.049)
    star.position.z=s*.064;star.rotation.y=s>0?0:Math.PI
  }
  bake(g)
  return g
}

export function jetpack(){
  const g=new T.Group()
  const enamel=surface(0x15405d,.311,.48),gunmetal=surface(0x38203b,.38,.284)
  const cherry=surface(0xe72e4e,.34,.335)
  box(g,gunmetal,0,0,0,.567,.618,.415,.113)
  box(g,enamel,0,.045,.223,.531,.515,.153,.078)
  box(g,gold,0,-.189,.242,.312,.069,.136,.019)
  for(const s of [-1,1]) {
    const x=s*.364
    cyl(g,pearl,x,.016,0,.177,.638,24)
    oval(g,cherry,x,.352,0,.178,.208,.178)
    cyl(g,gold,x,.328,0,.19,.036,24)
    cyl(g,cherry,x,.062,0,.184,.204)
    cyl(g,gunmetal,x,-.327,0,.161,.259,22,.208)
    for(const dy of [-.276,-.337,-.411])cyl(g,dy===-.337?mint:gold,x,dy,0,.196-.217*(dy+.292),.024,24)
    cyl(g,mint,x,-.471,0,.207,.064)
    cyl(g,gunmetal,x,-.439,0,.221,.037)
    box(g,enamel,x,.056,.181,.109,.259,.055,.026)
    box(g,mint,x,.056,.215,.039,.162,.018,.007)
    lock(g,cherry,[[s*.488,.028,.011,.069],[s*.639,.082,.018,.107,.051],
      [s*.824,.257,.015,.066,.033],[s*.926,.367,.018,.006,.011]],[.01,1,0],8,9)
    line(g,gold,[[s*.489,.113,.071],[s*.651,.171,.068],[s*.88,.342,.069]],.021,8,5)
    lock(g,mint,[[s*.472,-.051,-.011,.07],[s*.689,-.011,.055,.033,.033],
      [s*.836,.127,.055,.003]],[.01,1,0],7,9)
  }
  ring(g,gold,0,.089,.311,.181,.025,22)
  ring(g,mint,0,.089,.318,.149,.009,22)
  mesh(g,star(.121,.041),lemon,0,.089,.324)
  return bake(g) as T.Group
}

// A brass tram bell with a celadon enamel waist, red hanging loop and
// a free gold clapper. Batch the little mouldings with the shell.
function chime(g:T.Group){
  const jade=surface(0x008279,.228,.182)
  const profile=[[.001,-.255],[.419,-.255],[.444,-.225],[.439,-.183],
    [.358,-.101],[.324,.112],[.293,.226],[.219,.314],[.113,.352],[.001,.357]]
  mesh(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),28),gold)
  ring(g,ruby,0,.414,0,.103,.043,18)
  cyl(g,jade,0,.344,0,.097,.06,20,.156)
  cyl(g,jade,0,.029,0,.322,.186,28,.359)
  for(const [y,r] of [[.132,.327],[-.064,.36],[-.197,.442]]){
    ring(g,y<-.15?mint:lemon,0,y,0,r,.016).rotation.x=Math.PI*.5
  }
  oval(g,brass,0,-.262,0,.39,.039,.39)
  oval(g,lemon,0,-.309,0,.126,.136,.126)
  ring(g,gold,0,.035,.352,.137,.023)
  cyl(g,jade,0,.035,.353,.123,.044,18).rotation.x=Math.PI*.5
  mesh(g,star(.083,.022,4),mint,0,.035,.382)
  for(const s of [-1,1]){
    const ribbon=oval(g,ruby,s*.149,.391,.056,.171,.073,.069,true)
    ribbon.rotation.z=s*.394
  }
  oval(g,glow(0xff694e,1.42),0,.357,.122,.071,.067,.061,true)
}

function prize(type:Prize,a:Atlas,lettering=''){
  const g=new T.Group()
  if(type==='magnet'){
    const o=group(g,-.017,-.038,0)
    const p=[new T.Vector3(.276,.22,0)]
    for(let i=0;i<=18;i++)p.push(new T.Vector3(Math.cos(i/18*Math.PI)*.276,-Math.sin(i/18*Math.PI)*.276,0))
    p.push(new T.Vector3(-.276,.22,0))
    mesh(o,new T.TubeGeometry(new T.CatmullRomCurve3(p),32,.136,16),ruby)
    for(const s of [-1,1]){
      cyl(o,gold,s*.276,.199,0,.15,.049,24)
      cyl(o,pearl,s*.276,.294,0,.143,.158,24)
      cyl(o,mint,s*.276,.384,0,.14,.033)
      const bolt=new T.Shape()
      bolt.moveTo(-.097,.204);bolt.lineTo(.038,.204);bolt.lineTo(-.017,.093)
      bolt.lineTo(.081,.112);bolt.lineTo(-.082,-.046);bolt.lineTo(-.035,.058)
      bolt.lineTo(-.117,.036);bolt.closePath()
      const spark=mesh(o,new T.ExtrudeGeometry(bolt,{depth:.042,bevelSize:.009,bevelThickness:.015,bevelSegments:1}),lemon,s*.282,.46,0)
      spark.rotation.z=.328*s
    }
    o.rotation.z=-.61
    o.scale.setScalar(.921)
  }
  if(type==='jet'){
    const pack=jetpack()
    pack.scale.setScalar(.861)
    g.add(pack)
  }
  if(type==='shoes')sneaker(g)
  if(type==='box')treasure(g)
  if(type==='double')doubleScore(g,a)
  if(type==='letter')letter(g,a,lettering)
  if(type==='flower')blossom(g)
  if(type==='chime')chime(g)
  const rim=type==='letter'||type==='shoes'||type==='jet'||type==='chime'?mint:type==='flower'?glow(0xff7bce,2.13):lemon
  for(const s of [-1,1]){
    const radius=type==='jet'?.85:.692
    const arc=mesh(g,new T.TorusGeometry(radius,.011,5,27,2.487),rim,0,0,-.145)
    arc.rotation.z=(s<0?Math.PI:0)+.172
    const dot=oval(g,rim,.993*radius*s,-.135*s,-.138,.028,.062,.038,true)
    dot.rotation.z=-.153
  }
  bake(g,true)
  return g
}

export class Collectibles {
  root:T.Group
  private coins:T.InstancedMesh[]=[]
  private assets=new Map<string,T.Group>()
  private pool=new Map<string,T.Group[]>()
  private used=new Map<string,number>()
  private moon?:Moonwing
  private pose=new T.Object3D()
  private halo:T.InstancedMesh
  private streams=new T.BufferGeometry()
  private spots=new T.BufferAttribute(new Float32Array(14*6*2*3),3).setUsage(T.DynamicDrawUsage)
  constructor(scene:T.Object3D){
    this.root=group(scene)
    const geo=token()
    for(const part of geo.children as T.Mesh[]){
      const m=repeats(part,184)
      m.frustumCulled=false
      this.coins.push(m)
      this.root.add(m)
    }
    const a=new Atlas(1024,1.38,true)
    for(const t of ['shoes','jet','double','magnet','box','flower','chime'] as const)this.assets.set(t,prize(t,a))
    for(const letter of word)this.assets.set(letter,prize('letter',a,letter))
    for(const key of this.assets.keys())this.pool.set(key,[])
    const glowMap=texture(canvas(64,64,c=>{
      const g=c.createRadialGradient(32,32,0,32,32,32)
      g.addColorStop(0,'#ffd965ae');g.addColorStop(.3,'#ff9e374b');g.addColorStop(1,'#ff700000')
      c.fillStyle=g;c.fillRect(0,0,64,64)
    }))
    this.halo=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),200)
    this.halo.setColorAt(0,goldLight)
    this.halo.instanceColor!.setUsage(T.DynamicDrawUsage)
    this.halo.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.halo.frustumCulled=false
    this.root.add(this.halo)
    this.streams.setAttribute('position',this.spots)
    const colors:number[]=[]
    for(let i=0;i<14;i++)for(let j=0;j<6;j++){
      for(let k=0;k<=1;k++){
        const f=Math.max(0,1-(j+k)/6)
        colors.push(f*2.33,.13*f,f*f*.47)
      }
    }
    this.streams.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const arcs=new T.LineSegments(this.streams,new T.LineBasicMaterial({
      vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
    }))
    arcs.frustumCulled=false
    arcs.layers.set(1)
    this.root.add(arcs)
  }
  prime(stage:T.Group){
    // The two-sided petal material is the only collectible to use this
    // program. Compile its real draws before it first appears in the race.
    stage.add(this.assets.get('flower')!)
  }
  perch(moon:Moonwing){
    // There is a single flight pickup within the 116 m draw distance.
    // Its own little skeleton shares the rider's maps, not its pose.
    this.moon=moon
    const token=group(this.root)
    const mint=glow(0x7defd9,1.98)
    for(const s of [-1,1]){
      const arc=mesh(token,new T.TorusGeometry(.883,.012,6,32,2.39),mint,0,0,-.378)
      arc.rotation.z=(s<0?Math.PI:0)+.172
    }
    token.add(moon.root)
    moon.root.position.set(.022,-.489,0)
    moon.root.scale.setScalar(2.265)
    this.pool.set('wings',[token])
  }
  update(run:Run,winged:boolean){
    const p=this.pose,t=run.clock
    this.used.clear()
    const fading=run.mode==='result'?0:run.mode==='crash'?clamp(1-run.elapsed*4):1
    let coins=0,halo=0,arc=0
    for(const item of run.route.items){
      const {pull}=item
      const kind=run.prizeFor(item)
      const dz=run.distance-item.s
      if(item.got||dz>3.26||dz<-116||!fading)continue
      const remaining=fading*clamp((3.26-dz)/2.08)
      const origin=item.lane*pitch
      const x=mix(origin,run.x,pull)
      const separation=Math.abs(origin-run.x)
      const bob=Math.sin(t*3.4+item.s*.31)*(kind==='coin'?.053:.159)
      const lift=.173+.111*separation
      const height=run.pickupHeight(item)
      const y=mix(height,run.y+.84,pull)+bob+lift*Math.sin(Math.PI*pull)
      const z=mix(dz,0,pull*.52)
      if(kind==='coin') {
        if(pull>.064&&separation>.61&&arc+12<=this.spots.count){
          let px=x,py=y,pz=z
          for(let j=1;j<=6;j++){
            const f=Math.max(0,pull-j*.044)
            this.spots.setXYZ(arc++,px,py,pz)
            px=mix(origin,run.x,f)
            py=mix(height,run.y+.84,f)+bob+lift*Math.sin(Math.PI*f)
            pz=mix(dz-.216*j,0,f*.52)
            this.spots.setXYZ(arc++,px,py,pz)
          }
        }
        p.position.set(x,y,z)
        p.rotation.set(0,t*2.75+item.s*.086,0)
        p.scale.setScalar(remaining)
        p.updateMatrix()
        for(const m of this.coins)m.setMatrixAt(coins,p.matrix)
        coins++
      }else{
        const key=kind==='letter'?run.nextLetter:kind==='jet'&&winged?'wings':kind
        if(key==='wings'){
          this.moon!.pose(t,.416,0,0,0)
          this.moon!.root.rotation.set(.114,.214+.114*Math.sin(t*2.7),.054*Math.sin(t*3.28))
        }
        const pool=this.pool.get(key)!
        const n=this.used.get(key)||0
        if(!pool[n]){
          pool[n]=this.assets.get(key)!.clone()
          this.root.add(pool[n])
        }
        const o=pool[n]
        this.used.set(key,n+1)
        o.visible=true
        o.position.set(x,y,z)
        o.scale.setScalar(remaining*(item.skyCoin?1.49:1))
        o.rotation.set(.061*Math.sin(t),.239*Math.sin(t*2),.076*Math.cos(t*2))
        if(key==='chime')o.rotation.z=.268*Math.sin(t*4.6)
      }
      p.position.set(x,y,z)
      p.rotation.set(0,0,0)
      const fork=item.skyCoin==='rose'||item.skyCoin==='crown'
      p.scale.setScalar((kind==='coin'?fork?1.98:1.55:fork?3.78:2.975)*remaining)
      p.updateMatrix()
      this.halo.setColorAt(halo,item.skyCoin==='rose'?roseLight:goldLight)
      this.halo.setMatrixAt(halo++,p.matrix)
    }
    for(const [kind,pool] of this.pool)for(let i=this.used.get(kind)||0;i<pool.length;i++)pool[i].visible=false
    for(const m of this.coins) {
      m.count=coins
      m.instanceMatrix.needsUpdate=true
    }
    this.streams.setDrawRange(0,arc)
    if(arc)this.spots.needsUpdate=true
    this.halo.count=halo
    this.halo.instanceColor!.needsUpdate=true
    this.halo.instanceMatrix.needsUpdate=true
  }
}
