import * as T from 'three'
import {bake,box,group,line,mesh,oval,patch,type V} from '../art/model'
import {mix} from '../math'

// Satin needs a curved cross section as well as a loop: the highlight
// travels across each fold as the player turns the parcel.
function bow(lid:T.Group,gold:T.MeshStandardMaterial){
  const silk=new T.MeshStandardMaterial({color:0xffb538,metalness:.47,roughness:.3,
    vertexColors:true,side:T.DoubleSide})
  const trim=gold.clone()
  trim.color.set(0xffdc7f)
  function ribbon(points:V[],loop:boolean){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const n=loop?48:28
    const edges:[V[],V[]]=[[],[]]
    const width=new T.Vector3(),normal=new T.Vector3()
    mesh(lid,patch(12,n,(u,v)=>{
      const x=2*u-1
      const t=loop?v:v-.105*Math.pow(1-Math.abs(x),1.1)*v**12
      const p=path.getPoint(t),a=path.getTangent(t)
      if(loop)width.set(0,.26+.43*Math.sin(4*t),1)
      else width.set(1,.14*Math.sin(t*5),points[2][0]*.49)
      width.addScaledVector(a,-a.dot(width)).normalize()
      normal.crossVectors(width,a)
      const fold=Math.sin(u*Math.PI*3+.2)*.017*(1-v)
      const bulge=(1-x*x)*(loop?.041:-.025)+fold
      const r=loop?.135+.13*Math.sin(Math.PI*t):mix(.135,.188,t)
      p.addScaledVector(width,x*r).addScaledVector(normal,bulge)
      if(u===0||u===1)edges[u].push(p.toArray())
      const c=loop?.62+.45*Math.sin(Math.PI*v)+.13*Math.cos(u*6):.95
      return [p.x,p.y,p.z,u,v,c,c,c]
    }),silk)
    for(const edge of edges)line(lid,trim,edge,.008,n,5)
  }
  for(const s of [-1,1]){
    const h=s===1?.07:0
    ribbon([[0,.62,.09],[.29*s,.84,.02],[.68*s,.992+h,-.04],[.89*s,.84,.02],
      [.94*s,.65,.07],[.735*s,.54,.128],[.368*s,.568,.104],[0,.62,.075]],true)
    ribbon([[.02*s,.621,.14],[.241*s,.605,.31],[.53*s,.611,.59],[.649*s,.6,.895],
      [.723*s,.483,1.087],[.769*s,.155,1.117],[.78*s,-.077+h,1.129]],false)
  }
  const knot=box(lid,gold,0,.641,.145,.414,.375,.492,.153,5)
  knot.rotation.set(.24,-.07,-.11)
}

function charm(parent:T.Group,gold:T.Material){
  const fob=group(parent,0,.478,1.054)
  for(let i=0;i<2;i++){
    const link=mesh(fob,new T.TorusGeometry(.064,.016,8,24),gold,0,-.011-i*.086,0)
    link.rotation.y=i===0?Math.PI/2:0
  }
  const heart=new T.Shape()
  heart.moveTo(0,.088)
  heart.bezierCurveTo(-.076,.212,-.22,.126,-.174,-.009)
  heart.bezierCurveTo(-.15,-.082,-.068,-.143,0,-.199)
  heart.bezierCurveTo(.068,-.143,.15,-.082,.174,-.009)
  heart.bezierCurveTo(.22,.126,.076,.212,0,.088)
  function enamel(material:T.Material,size:number,z:number){
    const m=mesh(fob,new T.ExtrudeGeometry(heart,{depth:.035,bevelThickness:.016,
      bevelSize:.016,bevelSegments:4,curveSegments:10}),material,0,-.255,z)
    m.scale.setScalar(size)
  }
  enamel(gold,1,0)
  enamel(new T.MeshStandardMaterial({color:0xe53742,roughness:.17,metalness:.12,emissive:0x400500}),.802,.029)
  oval(fob,0xffe7c7,-.076,-.189,.076,.028,.015,.006).rotation.z=.6
  return fob
}

// The street hands the same wrapped box to the counter. Neither needs
// to build the bow twice, or fetch the contents to display the wrapping.
let mail:ReturnType<typeof wrap>|undefined
export function parcel(){return mail??=wrap()}

function wrap(){
  const root=new T.Group()
  const lid=group(root,0,.267,0)
  const foil=new T.MeshStandardMaterial({color:0x028586,roughness:.39,metalness:.32})
  const gold=new T.MeshStandardMaterial({color:0xffb438,roughness:.276,metalness:.59})
  const seam=new T.MeshStandardMaterial({color:0x71330c,roughness:.46,metalness:.56})
  const lining=new T.MeshStandardMaterial({color:0x063d4c,roughness:.86})
  box(root,foil,0,-.443,0,2.08,1.414,1.86,.145,5)
  box(root,seam,0,.195,0,2.124,.125,1.91,.051,3)
  box(root,gold,0,.22,0,2.144,.077,1.932,.037,3)
  box(root,lining,0,.254,0,2.03,.09,1.821,.042,2)
  box(root,gold,0,-.44,0,.321,1.438,1.878,.09,4)
  box(root,gold,0,-.44,0,2.104,1.438,.321,.09,4)
  box(lid,foil,0,.226,0,2.193,.482,1.98,.116,5)
  box(lid,gold,0,.222,0,.338,.503,2.004,.091,4)
  box(lid,gold,0,.231,0,2.216,.518,.338,.093,4)
  bow(lid,gold)
  const heart=charm(lid,gold)
  // A constellation of stamped dots on each face, away from the ribbon.
  for(let i=0;i<4;i++){
    const panel=group(root)
    panel.rotation.y=i*Math.PI*.5
    const z=i%2?1.04:.93
    for(const s of [-1,1]){
      for(const [x,y,r] of [[.51,-.203,.04],[.69,-.314,.018],[.425,-.602,.018],[.592,-.736,.028]]){
        oval(panel,gold,x*s,y,z,r,r,.011,true)
        if(r>.02){
          oval(panel,gold,x*s,y,z,r*.56,r*2.57,.013,true)
          oval(panel,gold,x*s,y,z,r*2,r*.58,.013,true)
        }
      }
    }
  }
  bake(root,true)
  return {root,lid,heart}
}
