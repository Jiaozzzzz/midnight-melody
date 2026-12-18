import * as T from 'three'
import type {Atlas} from './signs'
import {box,glow,line,oval,surface} from './model'
import {body,enamel,wheel} from './coachwork'
import {cab,glassPanel} from './cabin'
import {halo} from './halation'

const chrome=surface(0xc5cfd8,.29,.467)
const lamp=glow(0xffefd3,3.941),signal=glow(0xff911e,1.82),rear=glow(0xdc1432,2.036)
const black=0x161b27
const roof=enamel(0xc3ccd0,.286,.411),red=enamel(0xc10d1c,.239,.174)

export function taxi(a:Atlas,service:number){
  const g=new T.Group()
  box(g,black,0,.311,0,1.905,.278,4.306,.112)
  // Sculpted bonnet, shoulder and boot share a continuous rear-quarter crease.
  body(g,red,[
    [.254,.876,2.137,.183],[.314,.976,2.218,.214],[.402,.995,2.274,.198],
    [.558,1.017,2.267,.186],[.783,1.022,2.24,.196],[.836,1.02,2.186,.235],
    [.878,.983,2.095,.261],[.927,.965,1.729,.205,-.109],
    [.951,.946,1.46,.151,-.226],[.953,.001,1.379,.001,-.238]
  ])
  body(g,black,[[.433,1.023,2.288,.191],[.503,1.024,2.28,.195]])
  body(g,chrome,[[.506,1.024,2.278,.195],[.524,1.024,2.277,.195]])
  const width=(v:number)=>.97-.161*v+.024*Math.sin(v*Math.PI)
  const front=(v:number)=>1.269-.574*v
  const back=(v:number)=>-1.713+.487*v
  const sideY=(v:number)=>.908+v*.517
  glassPanel(g,cab.taxi,(u,v)=>[(u*2-1)*width(v),sideY(v),front(v)+Math.sin(Math.PI*u)*.085],[0,.106,1,1],9)
  glassPanel(g,cab.taxi,(u,v)=>[(1-u*2)*width(v),sideY(v),back(v)-Math.sin(Math.PI*u)*.044],[.541,.15,.995,.95],8)
  body(g,roof,[
    [1.393,.828,.998,.121,-.254],[1.428,.842,1.017,.154,-.241],
    [1.461,.812,.956,.22,-.245],[1.485,.641,.791,.254,-.246],
    [1.49,.001,.663,.001,-.242]
  ])
  for(const s of [-1,1]){
    glassPanel(g,cab.tramSide,(u,v)=>[s*width(v),sideY(v),back(v)*(1-u)+front(v)*u],[.014,.152,.964,.926],6)
    // Rubber seals follow the taper of the cabin; the silver gutters sit above them.
    for(const f of [front,back]){
      const pts=Array.from({length:4},(_,i)=>{
        const v=i/3
        return [s*width(v),sideY(v),f(v)] as [number,number,number]
      })
      line(g,black,pts,.052,5,7)
      line(g,f===front?roof:red,pts.map(([x,y,z])=>[x+s*.016,y,z]),.043,5,7)
    }
    line(g,chrome,[[s*.819,1.418,-1.188],[s*.836,1.451,-.25],[s*.819,1.414,.679]],.021,7,6)
    line(g,black,[[s*.973,.94,.056],[s*.92,1.186,.028],[s*.823,1.416,.002]],.048,5,7)
    line(g,chrome,[[s*.971,.936,-1.45],[s*.934,1.116,-1.329],[s*.813,1.421,-1.126]],.022,4,5)
    box(g,black,s*.976,.941,-.211,.041,.046,2.849)
    box(g,chrome,s*.985,.934,-.228,.033,.018,2.874)
    // Two fine panel lines and recessed handles on each side.
    for(const z of [-1.156,.034,1.096]){
      line(g,0x5d1421,[[s*.999,.411,z-.03],[s*1.027,.583,z],
        [s*1.025,.791,z],[s*.973,.936,z-.035]],.007,5,4)
    }
    for(const z of [-.995,.143]){
      oval(g,0x74151f,s*1.023,.832,z,.012,.043,.134,true)
      box(g,chrome,s*1.035,.839,z,.031,.03,.191,.011)
    }
    line(g,black,[[s*.95,.994,.96],[s*1.075,1.016,.921]],.032,1)
    oval(g,red,s*1.071,1.054,.936,.113,.072,.108,true)
    oval(g,chrome,s*1.071,1.059,.872,.092,.048,.046,true)
    for(const z of [-1.437,1.397])wheel(g,s*.957,.347,z,.348)
    for(const z of [-.73,.731])box(g,chrome,s*1.018,.573,z,.032,.028,1.443)
    a.stamp(g,'area',1.029*s,.716,.607,.853,.191,s*Math.PI/2)
    line(g,black,[[s*.856,.971,1.23],[s*.62,.989,1.253],[s*.173,1.059,1.192]],.014,4,5)
    line(g,red,[[s*.541,.935,1.375],[s*.541,.901,1.841],[s*.51,.862,2.144]],.014,5,5)
    // Twin lamps sit in a single polished bezel; side markers wrap around the corners.
    box(g,chrome,s*.734,.69,2.239,.491,.239,.066,.028)
    box(g,black,s*.718,.688,2.264,.442,.224,.054,.021)
    box(g,lamp,s*.71,.704,2.289,.381,.138,.021,.01)
    for(let j=0;j<5;j++)box(g,chrome,s*(.574+.068*j),.704,2.304,.008,.125,.009)
    box(g,signal,s*.945,.688,2.228,.077,.14,.126,.029)
    box(g,lamp,s*.786,.375,2.258,.172,.064,.038,.014)
    halo(g,.739*s,.694,2.334,0xffcc87,.821,.513,.541)
    box(g,black,s*.689,.698,-2.234,.492,.191,.076,.034)
    box(g,rear,s*.702,.731,-2.266,.429,.096,.024)
    box(g,signal,s*.894,.672,-2.257,.084,.047,.033)
    halo(g,.71*s,.721,-2.294,0xff2622,.498,.326)
  }
  box(g,chrome,0,.684,2.262,1.035,.285,.062,.029)
  box(g,black,0,.684,2.29,.968,.246,.047,.015)
  for(let i=0;i<5;i++)box(g,chrome,0,.583+i*.048,2.32,.948,.017,.021)
  oval(g,chrome,0,.707,2.338,.078,.063,.017,true)
  box(g,black,0,.357,2.255,1.26,.159,.053,.022)
  a.stamp(g,'fplate'+service,0,.414,2.31,.529,.137)
  a.stamp(g,'p'+(service||''),0,.502,-2.301,.529,.146,Math.PI)
  a.stamp(g,'capacity',.473,.425,2.301,.176,.176)
  // Roof beacon remains readable from both approach directions.
  box(g,black,0,1.492,-.054,.774,.046,.295,.019)
  box(g,0xfde9c7,0,1.583,-.054,.717,.192,.277,.046,2)
  for(const k of [-1,1])a.stamp(g,'taxi',0,1.583,-.054+.141*k,.68,.175,k===1?0:Math.PI)
  halo(g,0,1.583,.094,0xffb064,.563,.117,.261)
  return g
}
