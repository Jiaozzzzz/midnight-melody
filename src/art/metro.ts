import * as T from 'three'
import {shape} from '../route'
import {box,cyl,glow,group,line,mesh,patch,ring,surface} from './model'
import type {Brush,V} from './model'
import {cab,glassPanel,windowAt} from './cabin'
import {body,enamel,trainRoof} from './coachwork'
import type {Atlas} from './signs'
import {halo} from './halation'

const rubber=0x131b26, black=0x0c101c
const inox=enamel(0xbac8d3,.461,.361)
const trim=surface(0x626f7c,.36,.24)
const edge=surface(0xc3d0df,.258,.42)
const positionLight=glow(0xffdd8b,2.03)
const lamp=glow(0xe2f7ff,4.21),tail=glow(0xff1a13,2.619)
const honey=0xf4af4b

// A continuously curved, raked cab face. The wiper hinges, glass and route
// display all use its coordinates rather than floating in front of a box.
function nose(x:number,y:number){
  return .158-.051*(y-1.172)**2-.092*(x/1.26)**2-.146*(Math.abs(x)/1.304)**7
}
function face(g:T.Group,material:Brush,profile:[number,number][],depth:number){
  const n=profile.length-1
  return mesh(g,patch(24,n*3,(u,v)=>{
    const index=Math.min(n-1,Math.floor(v*n)),k=v*n-index
    const [y0,w0]=profile[index],[y1,w1]=profile[index+1]
    const y=y0+k*(y1-y0),x=(u*2-1)*(w0+k*(w1-w0))
    return [x,y,nose(x,y)+depth]
  }),material)
}
function lamps(g:T.Group,s:number,front:boolean){
  const spotX=s*.939, y=.806, z=nose(spotX,y)
  const col=front?lamp:tail
  const pod=group(g,spotX,y,z+.028)
  pod.rotation.y=.256*s
  box(pod,trim,0,0,0,.598,.353,.104,.049)
  box(pod,rubber,0,0,.036,.552,.307,.103,.046)
  for(let i=0;i<2;i++){
    const r=i?.068:.103
    const lightX=(i?.129:-.087)*s
    ring(pod,edge,lightX,0,.091,r,.013,14)
    cyl(pod,i?(front?positionLight:tail):col,lightX,0,.098,r*.844,.023,14).rotation.x=Math.PI/2
  }
  box(pod,col,s*.022,.128,.101,.388,.022,.019)
  halo(pod,-.051*s,.014,.114,front?0xbfeaff:0xff1437,.868,front?.651:.29,.556)
  for(const m of [...pod.children])g.attach(m)
  g.remove(pod)
}

function cabEnd(g:T.Group,a:Atlas,service:number,paint:Brush,j:number){
  const f=group(g,0,0,j*shape.train.d*.5)
  if(j<0)f.rotation.y=Math.PI
  face(f,inox,[[.314,.872],[.383,1.128],[.531,1.292],[.688,1.311],[.904,1.317],[1.123,1.316],
    [1.593,1.32],[2.441,1.317],[2.819,1.296],[3.023,1.253],[3.164,1.128],[3.213,.897]],0)
  face(f,paint,[[.946,1.326],[1.089,1.321],[1.438,1.306],[2.748,1.282],
    [2.916,1.243],[3.073,1.131],[3.132,.991],[3.158,.801]],.017)
  face(f,black,[[1.007,.66],[1.041,.948],[1.117,1.117],[1.247,1.2],[1.435,1.229],
    [2.639,1.197],[2.83,1.137],[2.94,1.037],[3.019,.748]],.034)
  const glass=(u:number,v:number):V=>{
    const x=(u*2-1)*(1.13-.028*v-.116*Math.pow(Math.abs(v*2-1),11))
    const y=1.27+1.09*v+.046*x*x*(1-v)
    return [x,y,nose(x,y)+.052]
  }
  glassPanel(f,cab.metro,glass,[.015,.127,.985,.988],16)
  for(const s of [-1,1]){
    lamps(f,s,j===1)
    const cable=(points:[number,number][],r:number,m:Brush,extra=0)=>{
      line(f,m,points.map(([xx,y])=>[s*xx,y,nose(xx,y)+.062+extra]),r,points.length*2,5)
    }
    cable([[.032,2.374],[.71,2.374],[1.046,2.361]],.012,trim)
    cable([[.201,1.197],[.58,1.25],[.956,1.678]],.019,black,.014)
    cable([[.713,1.376],[.966,1.723],[1.073,1.99]],.021,rubber,.027)
    cable([[.421,1.131],[.963,1.186],[1.076,1.214]],.011,edge)
    cable([[.424,.351],[.981,.354],[1.176,.396]],.031,trim,-.038)
    box(f,trim,.682*s,.48,nose(.682,.48)+.016,.535,.064,.067,.022).rotation.y=s*.086
    const ux=s*1.166,uy=2.953
    cyl(f,positionLight,ux,uy,nose(ux,uy)+.026,.043,.027,9).rotation.x=Math.PI/2
  }
  // A thin central mullion leaves the driver's sight line clear.
  line(f,rubber,[[0,1.237,nose(0,1.237)+.071],[0,1.819,nose(0,1.819)+.071],
    [0,2.385,nose(0,2.385)+.071]],.026,6,6)
  const label=a.stamp(f,'train'+(service||''),0,0,0,1,1)
  const uv=label.geometry.getAttribute('uv')
  label.geometry=patch(20,3,(u,v)=>{
    const x=1.96*(u-.5),y=2.438+.459*v
    return [x,y,nose(x,y)+.048,uv.getX(0)+(uv.getX(1)-uv.getX(0))*u,uv.getY(2)+(uv.getY(0)-uv.getY(2))*v]
  })
  box(f,black,0,.491,.118,1.096,.418,.224,.089,2)
  box(f,trim,0,.461,.236,.556,.264,.163,.044)
  box(f,rubber,0,.466,.322,.374,.144,.045,.018)
  for(const s of [-1,1])cyl(f,edge,.39*s,.491,.224,.043,.038,8).rotation.x=Math.PI/2
  // Transform both ends into carriage coordinates before material batching.
  for(const m of [...f.children])g.attach(m)
  g.remove(f)
}

function flank(g:T.Group,a:Atlas,s:number,paint:Brush,service:number){
  const {w,d}=shape.train,x=w*.5,z=d*.5
  const at=(m:Brush,y:number,zz:number,dy:number,dz:number,extra:number,thickness=.015,r=0)=>
    box(g,m,s*(x+extra),y,zz,thickness,dy,dz,r)
  for(let k=0;k<7;k++){
    const zz=(k-3)*2.512
    if(k%2===0){
      at(rubber,1.555,zz,2.376,1.665,.002,.025)
      for(const side of [-1,1]){
        const center=zz+side*.394
        at(inox,1.556,center,2.284,.754,.019,.019)
        at(rubber,1.999,center,1.121,.568,.028,.026,.013)
        const sample=.329+.156*side
        windowAt(g,cab.metroSide,s*(x+.044),2.001,center,.511,1.032,s*Math.PI*.5,
          [sample,.151,sample+.287,.971])
        at(positionLight,2.502,center,.026,.502,.046)
        at(paint,1.057,center,.184,.762,.035)
        at(trim,.528,center,.029,.734,.032)
        at(honey,1.304,center,.041,.628,.033)
        at(trim,1.852,center-side*.33,.31,.022,.033)
      }
      a.stamp(g,'notice',s*(x+.051),1.314,zz,.73,.122,s*Math.PI*.5)
      at(trim,.367,zz,.076,1.708,.027,.078)
      at(honey,.387,zz,.023,1.681,.068)
      at(black,2.799,zz,.129,1.59,.009,.021)
      for(let j=0;j<3;j++)at(trim,2.749+j*.047,zz,.018,1.519,.026)
      at(positionLight,2.84,zz+.94,.042,.145,.031)
    }else{
      at(black,1.996,zz,1.205,2.372,.004,.039,.018)
      const id=k===3?cab.tramSide:cab.metroSide
      const ox=k===5?.098:.005
      windowAt(g,id,s*(x+.027),2.004,zz,2.264,1.107,s*Math.PI*.5,[ox,.141,.91+ox,.999])
      at(edge,2.532,zz,.027,2.248,.037)
      at(rubber,2.013,zz,1.154,.054,.038)
      at(trim,1.381,zz,.027,2.378,.022)
      for(let j=0;j<3;j++)at(trim,.499+j*.061,zz,.019,3.27,.012)
    }
  }
  // Cab windows, route repeats and a narrow, continuous rain gutter.
  for(const j of [-1,1]){
    const zz=(z-.743)*j
    at(black,1.962,zz,1.312,.792,.005,.026)
    windowAt(g,cab.metro,s*(x+.026),1.966,zz,.701,1.214,s*Math.PI*.5,[.068,.159,.394,.966])
    at(trim,1.531,zz-j*.451,2.191,.017,.019)
    at(edge,1.596,zz-j*.387,.171,.026,.036)
    at(black,.698,zz,.184,.561,.012,.013)
    for(let i=0;i<3;i++)at(trim,.628+i*.055,zz,.023,.532,.018)
  }
  at(edge,2.946,0,.056,d-1.144,.007,.039)
  at(trim,2.895,0,.047,d-1.144,.009)
  at(rubber,.313,0,.114,d-1.732,-.064,.082)
  a.stamp(g,'train'+(service||''),s*(x+.049),2.789,0,1.319,.246,s*Math.PI*.5)
}

export function metro(a:Atlas,service:number){
  const g=new T.Group(),{w,h,d}=shape.train,paint=enamel([0xe01831,0xb91631,0x219dc6][service])
  const x=w*.5,z=d*.5
  box(g,rubber,0,.346,0,w-.226,.523,d-.421,.129)
  body(g,inox,[
    [.291,x-.073,z-.122,.281],[.35,x-.012,z-.073,.264],[.581,x,z-.052,.261],
    [1.38,x,z-.051,.251],[2.69,x,z-.134,.244],[2.946,x-.011,z-.217,.261],
    [3.062,x-.042,z-.256,.263],[3.167,x-.082,z-.296,.269],
    [3.226,x-.181,z-.359,.277],[3.249,x-.307,z-.462,.201],
    [3.251,.001,z-.512,.001]
  ])
  body(g,paint,[[.96,x+.011,z-.031,.256],[1.153,x+.011,z-.031,.256]])
  for(const s of [-1,1]){
    flank(g,a,s,paint,service)
    cabEnd(g,a,service,paint,s)
  }
  trainRoof(g,w,h,d)
  return g
}
