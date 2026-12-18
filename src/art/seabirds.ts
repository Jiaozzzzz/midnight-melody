import * as T from 'three'
import {clamp} from '../math'
import {harbourStart,lapLength} from '../route'
import {mesh} from './model'

// Light catches the upper wing; the tapered tip and the fork at the
// tail stay readable even when a bird is only a few pixels across.
const flock=[
  [0,0,0,1],[2.86,-1.13,2.76,.87],[3.54,.677,-3.12,.935],
  [6.21,-.691,5.44,.766],[7.77,1.262,-5.329,.813],
  [11.41,1.937,-3.224,.945],[11.18,-1.313,3.057,.753]
]

export function seabirds(scene:T.Scene){
  const points:number[][]=[],colors:number[]=[],faces:number[]=[]
  const shoulder=0xe7eef6,back=0x8da5bd,tip=0x354668,milk=0xffeed9
  const point=(x:number,y:number,z:number,hex:number)=>{
    const c=new T.Color(hex)
    colors.push(c.r,c.g,c.b)
    points.push([x,y,z])
    return points.length-1
  }
  const head=point(0,.076,-.448,milk),bill=point(0,.019,-.623,0xe8a943)
  const spine=point(0,.132,-.082,milk),belly=point(0,-.121,0,back)
  const tail=point(0,.012,.426,shoulder)
  for(const s of [-1,1]){
    const cheek=point(s*.074,.007,-.35,milk),flank=point(s*.139,0,0,shoulder)
    const fork=point(s*.214,.074,.633,milk)
    faces.push(head,bill,cheek,bill,belly,cheek,cheek,head,spine,cheek,spine,flank,
      cheek,flank,belly,spine,flank,tail,belly,tail,flank,flank,tail,fork)
    let p=spine,q=flank
    for(const [d,h,front,end,light,dark] of [
      [.282,.087,-.224,.163,milk,back],[.59,.239,-.19,.125,milk,back],
      [.883,.197,-.057,.196,shoulder,back],[1.2,.116,.135,.269,back,tip],
      [1.421,.091,.319,.335,tip,tip]
    ]){
      const a=point(s*d,h,front,light),b=point(s*d,h-.068,end,dark)
      faces.push(p,q,b,p,b,a)
      p=a;q=b
    }
  }
  const geo=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(points.length*3*flock.length),3)
    .setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',position)
  geo.setAttribute('color',new T.Float32BufferAttribute(flock.flatMap(()=>colors),3))
  geo.setIndex(flock.flatMap((_,i)=>faces.map(j=>j+points.length*i)))
  // One small dynamic mesh for the whole flock, no skeletal animation,
  // alpha blending, independent materials or new shader program.
  const group=mesh(scene,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  group.name='海燕'
  group.layers.set(1)
  group.frustumCulled=false
  return (s:number,t:number,altitude:number)=>{
    group.visible=altitude>8&&s>harbourStart+178&&s<lapLength-20
    if(!group.visible)return
    const flight=s-(lapLength-150)
    group.position.set(10.939+Math.min(27,.00107*flight*flight),35.187,-37+flight*.575)
    const yaw=clamp(flight*.012,-.816,.993)
    let n=0
    for(let i=0;i<flock.length;i++){
      const [x,y,z,scale]=flock[i]
      const phase=t*(5.16+.19*i)+i*3.671
      const heave=.361*Math.sin(t*1.3+i*5.51)
      const lift=Math.sin(phase)*(.28+.161*Math.cos(t*1.11+i))
      const bank=.131*Math.cos(phase*.239)+.275*yaw
      const a=yaw+.169*Math.cos(phase*.203),c=Math.cos(a),k=Math.sin(a)
      for(let j=0;j<points.length;j++){
        const v=points[j],wing=Math.max(0,Math.abs(v[0])-.13)
        const dx=v[0]*(1-.462*lift*lift)
        position.setXYZ(n++,x+scale*(dx*c-v[2]*k),y+heave+scale*(v[1]+lift*wing+bank*dx),z+scale*(dx*k+v[2]*c))
      }
    }
    position.needsUpdate=true
  }
}
