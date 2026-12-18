import * as T from 'three'
import {mix,span,TAU} from '../math'
import {harbourStart,lapLength,zoneLength} from '../route'
import {bake,box,cyl,glow,group,line,mesh,oval,patch,place,repeats,ring} from './model'
import {bakeStreet} from './streetBatch'
import {seabirds} from './seabirds'
import type {Brush,V} from './model'

const sea=0x0d3040, teak=0x4d2332, ivory=0xffebb8, aqua=0x167468
const lamp=glow(0xffc565,4.8), hot=glow(0xff4a46,3.2), sky=glow(0x53ddff,3.7)
const deep=glow(0x0e1931),pink=glow(0xfc2272,3.3)
const ember=glow(0xff6138,1.82)

// Waterline profiles are in local coordinates: x runs along the keel.
function hull(g:T.Group,half:number,beam:number,color:Brush,accent:Brush){
  const deck=(u:number,v:number)=>{
    const x=u*2-1
    const y=v*1.1+Math.pow(Math.abs(x),3)*.63-.36
    return [x*half*(.926+.074*v),y,(.645+.355*v)*beam*(1-Math.pow(Math.abs(x),4))]
  }
  for(const s of [-1,1]){
    mesh(g,patch(18,3,(u,v)=>{
      const [x,y,z]=deck(u,v)
      return [x,y,z*s]
    },s<0),color)
    for(const k of [.43,.94]){
      const path:V[]=Array.from({length:19},(_,i)=>{
        const [x,y,z]=deck(i/18,k)
        return [x,y,z*s]
      })
      line(g,k>.5?accent:0xa5252e,path,.061,18,4)
    }
  }
  mesh(g,patch(18,1,(u,v)=>{
    const [x,y,z]=deck(u,1)
    return [x,y,z*(1-v*2)]
  }),teak)
  for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
      const z=sign*(beam+.2+j*.3)
      const points:V[]=[[-half,.063,.22*sign],[-half*.59,.101,z*.87],[.1,.072,z],[half*.81,.057,z*1.23],[half*1.45,.037,z*1.33]]
      line(g,glow(j%2?0x22507a:0x5091af,.69-j*.084),points,.037-j*.002,13,3)
    }
  }
}
function redSails(){
  const g=new T.Group()
  hull(g,7.08,1.764,0x401928,lamp)
  box(g,teak,1.61,1.171,0,5.65,1.1,2.851)
  box(g,0x241936,1.833,1.734,0,5.98,.272,2.95)
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=-.7+i*.623
      box(g,lamp,x,1.252,s*1.442,.424,.543,.071)
      oval(g,hot,x,1.95,s*1.473,.145,.22,.145,true)
    }
    line(g,teak,[[s*4,1,0],[s*7.9,1.916,0]],.069,1,6)
  }
  const stripe=glow(0x891124,1.16)
  const silk=new T.MeshBasicMaterial({color:new T.Color(0xd31719).multiplyScalar(1.87),side:T.DoubleSide})
  for(const [x0,base,w,h] of [[-4.32,1.91,3.108,7.913],[-.84,2.345,4.06,11.65],[3.68,2.369,2.679,6.134]]){
    cyl(g,teak,x0,base+h*.435,0,.071,h*1.241,6,.112)
    oval(g,lamp,x0,base+h*1.065,0,.104,.158,.104,true)
    const sail=(u:number,v:number):V=>{
      const rib=Math.sin(Math.PI*v)
      const curve=w*(.71+rib*.27+.13*v)
      const x=x0+curve*(u-.327)+w*.09*(v*v*v-rib)
      const y=base+h*(v*(1-u*.153)-.063*(1-u)*rib)+.99*u
      const z=-.471*Math.sin(Math.PI*u)*(.78+.22*rib)-u*.38+.136*Math.cos(v*Math.PI*16)
      return [x,y,z]
    }
    mesh(g,patch(10,32,sail),silk)
    for(let k=0;k<=8;k++) {
      line(g,k===8||k===0?ember:stripe,Array.from({length:5},(_,i)=>sail(i/4,k/8)),.046,7,4)
      const [x,y,z]=sail(1,k/8)
      oval(g,lamp,x,y,z,.056,.056,.056,true)
    }
    for(let j=0;j<=1;j++)line(g,ember,Array.from({length:9},(_,k)=>sail(j,k/8)),.041,12,4)
    line(g,teak,[[6.74,1.571,0],[x0,base+h,0],[-6.79,1.65,0]],.027,4,3)
  }
  return bakeStreet(g)
}

function ferry(){
  const g=new T.Group()
  hull(g,10.4,2.25,aqua,ivory)
  box(g,aqua,0,.982,0,16.6,.49,4.312,.159)
  box(g,ivory,0,1.857,0,15.88,1.349,4.107,.21)
  box(g,sea,0,2.575,0,17.76,.203,4.53,.084)
  box(g,ivory,0,3.237,0,14.426,1.165,3.857,.193)
  box(g,ivory,0,3.959,0,16.13,.293,4.326,.116)
  box(g,aqua,0,4.136,0,14.9,.121,3.974)
  for(const s of [-1,1]){
    for(let i=-8;i<=8;i++) {
      box(g,i%3?lamp:glow(0xfbd6a4,1.66),i*.914,1.879,2.061*s,.721,.788,.067)
      if(Math.abs(i)<8)box(g,i%3?deep:glow(0xf4bc70,1.65),i*.926,3.247,1.936*s,.798,.833,.081)
      if(i%4===0)oval(g,deep,i*.987,1.087,2.171*s,.297,.466,.181,true)
    }
    box(g,lamp,0,3.886,2.17*s,15.75,.079,.081)
    box(g,ivory,0,2.555,2.267*s,17.34,.119,.078)
    for(let j=-1;j<=1;j++)ring(g,hot,j*5.64,2.682,s*2.296,.275,.074,10)
    box(g,ivory,s*5.751,4.554,0,2.14,1.061,2.613,.185)
    for(const k of [-1,1])box(g,deep,s*5.751,4.616,1.311*k,1.961,.612,.069)
    box(g,aqua,s*5.751,5.113,0,2.427,.145,2.84,.071)
    oval(g,s===1?hot:lamp,s*6.46,5.273,0,.142,.185,.142,true)
    cyl(g,sea,s*2.218,5.117,0,.041,2.116,6)
    box(g,ivory,s*2.218,5.832,0,1.216,.06,.067)
  }
  cyl(g,ivory,0,4.881,0,.576,1.638,10)
  cyl(g,sea,0,5.632,0,.607,.395,10)
  return bakeStreet(g)
}

function wheel(scene:T.Scene) {
  const root=group(scene)
  const g=group(root)
  g.rotation.y=-.38
  box(root,0x373650,-9.727,0,0,12.816,1.16,3.26)
  for(const s of [-1,1]){
    box(root,0x776978,-9.727,.991,s*1.5,12.724,.092,.098)
    box(root,sky,-9.727,.445,s*1.658,12.712,.073,.069)
    for(let j=0;j<6;j++){
      box(root,0x543653,-16+j*2,.735,s*1.511,.105,.71,.095)
      box(root,lamp,-16+j*2,1.14,s*1.511,.132,.199,.142)
    }
  }
  bakeStreet(root)
  const platform=group(g)
  const column=0x5c6380,gunmetal=0x323851
  box(platform,gunmetal,0,.091,0,17.7,1.226,7.327)
  box(platform,sky,0,.386,3.722,17.57,.095,.126)
  for(let i=-4;i<=4;i++){
    box(platform,column,i*1.973,.12,3.787,.29,1.37,.36)
    box(platform,lamp,i*1.973,.85,3.798,.254,.214,.284)
  }
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      const from:V=[s*5.103,.529,k*2.466],to:V=[0,12.211,k*1.236]
      line(platform,column,[from,to],.237,1,7)
      line(platform,sky,[[from[0]-s*.235,from[1],from[2]],to],.089,1,4)
    }
    box(platform,ivory,s*6.633,1.617,1.947,3.1,1.82,2.86,.176)
    box(platform,lamp,s*6.633,1.75,3.404,2.731,.856,.074)
    box(platform,0xb72b41,s*6.633,2.641,1.947,3.452,.222,3.042)
  }
  const rotor=group(g,0,12.23,0)
  for(let j=0;j<3;j++) {
    ring(rotor,j===0?pink:j===1?hot:sky,0,0,j===0?-.47:.47,10.537-j*.29,.085,80)
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    for(const sign of [-1,1]){
      const point:V=[Math.cos(a)*10.38,Math.sin(a)*10.38,.46*sign]
      line(rotor,i%3===0?lamp:pink,[[0,0,sign*.71],point],.043,1,4)
      const next=a+TAU/48
      line(rotor,hot,[point,[Math.cos(next)*8.901,Math.sin(next)*8.901,.46*sign]],.051,1,4)
    }
  }
  cyl(rotor,ivory,0,0,0,1.124,2.712,22).rotation.x=Math.PI/2
  ring(rotor,pink,0,0,1.41,1.13,.146,31)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    oval(rotor,pink,Math.sin(a)*.472,Math.cos(a)*.472,1.439,.211,.379,.077,true).rotation.z=-a
  }
  oval(rotor,lamp,0,0,1.55,.279,.279,.096,true)
  const pod=new T.Group()
  box(pod,0x891a3c,0,-.124,0,1.139,1.125,1.122,.241)
  box(pod,lamp,0,-.085,0,1.153,.554,1.135,.146)
  box(pod,hot,0,.41,0,1.25,.19,1.228,.076)
  const units:T.InstancedMesh[]=[]
  bake(pod)
  for(const piece of pod.children as T.Mesh[]){
    const cabs=place(repeats(piece,24),g)
    // The cabins remain upright as they move. Their full orbit fits
    // this sphere, so a wheel outside the camera costs no cabin draws.
    cabs.boundingSphere=new T.Sphere(new T.Vector3(0,12.23,0),11.72)
    units.push(cabs)
  }
  bakeStreet(rotor);bakeStreet(platform)
  const mat=new T.Matrix4()
  return {root,move(time:number){
    const spin=rotor.rotation.z=time*.067
    for(let i=0;i<24;i++){
      const a=TAU*i/24+spin
      mat.makeTranslation(10.46*Math.cos(a),12.23+10.46*Math.sin(a),0)
      for(const u of units)u.setMatrixAt(i,mat)
    }
    for(const u of units)u.instanceMatrix.needsUpdate=true
  }}
}

export class Harbour {
  private junk=redSails()
  private ferry=ferry()
  private wheel:ReturnType<typeof wheel>
  private birds:ReturnType<typeof seabirds>
  constructor(scene:T.Scene){
    this.wheel=wheel(scene)
    this.birds=seabirds(scene)
    this.junk.name='紅帆'
    this.ferry.name='渡海小輪'
    this.wheel.root.name='中環之眼'
    scene.add(this.junk,this.ferry)
  }
  update(distance:number,t:number,altitude:number){
    const s=distance%lapLength
    this.birds(s,t,altitude)
    const bay=s>harbourStart-151
    const peek=altitude>8&&s>zoneLength*.46&&s<zoneLength+130
    const {root,move}=this.wheel
    root.visible=bay
    this.junk.visible=this.ferry.visible=bay||peek
    if(!this.junk.visible)return
    // Place the sail first, then the wheel, then the ferry. Only the
    // parallax speed changes with the length of the promenade.
    const shore=s-harbourStart
    const q=peek?s-(zoneLength-125):shore*.75-70
    if(bay){
      // The observation wheel has a gangway to the promenade. Its foot
      // must stop sliding along the quay when the player passes it.
      const dock=s-harbourStart-228
      const range=Math.max(0,Math.abs(dock)-19)
      const z=dock-Math.sign(dock)*.626*range*range/(range+8)
      root.visible=z<29
      if(root.visible){
        root.position.set(24.9,-.073,z)
        move(t)
      }
    }
    // The sailboat clears the landing before we reach the wheel. Its
    // wake and the outer ferry never cross the gangway or the cabins.
    const past=Math.max(0,shore-127)
    const sailZ=peek?-57+q*.326:-46+q*.325+.577*past*past/(past+24)
    this.junk.visible=sailZ<23
    this.junk.position.set((peek?44:28.1)+Math.sin(t*.122)*3.71,.081*Math.sin(t*2.11)-.098,sailZ)
    this.junk.rotation.set(.032*Math.sin(t*1.59),-.31-.224*Math.sin(t*.183),.036*Math.sin(t*1.411))
    const channel=peek?64:58-13*span(67,295,shore)
    // Let the runner pass the ferry before the shoreline turns back
    // to Mong Kok, rather than leaving it sailing between buildings.
    const pass=Math.max(0,s-(peek?zoneLength-37:lapLength-128))
    const ferryZ=(peek?-81+q*.11:-103+shore*.106)+(peek?.91:.62)*pass*pass/(pass+19)
    this.ferry.visible=ferryZ<24
    this.ferry.position.set(channel+Math.cos(t*.145)*5.52,.073*Math.sin(t*1.81)-.1,ferryZ)
    this.ferry.rotation.set(.017*Math.sin(t*2.19),mix(-.46,.51,.5+.5*Math.sin(t*.145)),.013*Math.sin(t*1.771))
  }
}
