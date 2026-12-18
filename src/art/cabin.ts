import * as T from 'three'
import interior from '../assets/hk-transit.webp'
import {mesh,patch} from './model'
import type {V} from './model'
import {mix} from '../math'

const atlas=new T.TextureLoader().load(interior)
atlas.colorSpace=T.SRGBColorSpace
atlas.anisotropy=8
const windows=new T.MeshBasicMaterial({map:atlas,color:new T.Color(1.38,1.37,1.54),side:T.DoubleSide})
windows.onBeforeCompile=shader=>{
  const types='varying vec3 vGlass; varying vec3 vAngle;\n'
  shader.vertexShader=types+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vGlass=(modelMatrix*vec4(transformed,1.)).xyz;
    vAngle=normalize(mat3(modelMatrix)*normal);
  `)
  shader.fragmentShader=types+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 ray=normalize(cameraPosition-vGlass);
    float side=pow(max(0.,1.-abs(dot(ray,normalize(vAngle)))),3.);
    float gloss=sin(dot(vGlass,vec3(1.475,-.482,.225))+ray.z*1.15+ray.x*2.21);
    float spot=smoothstep(.71,.991,gloss);
    vec3 reflection=mix(vec3(.049,.124,.25),vec3(.32,.047,.109),.5+.5*sin(vGlass.z*.68+vGlass.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.018,.043),.26+side*.373);
    diffuseColor.rgb+=reflection*(.059+.23*spot+side*.38);
  `)
}

export const cab={
  tram:0,passengers:1,bus:2,cat:3,metroSide:4,tramSide:5,metro:6,taxi:7
}
type Crop=[number,number,number,number]
export function glassPanel(g:T.Group,idx:number,map:(u:number,v:number)=>V,crop:Crop=[0,0,1,1],detail=1){
  const [u0,v0,u1,v1]=crop
  const geo=patch(detail,detail,(u,v)=>{
    const a=(idx%2)*.5+.006+mix(u0,u1,u)*.488
    const b=(3-Math.floor(idx/2))*.25+.004+mix(v0,v1,v)*.242
    return [...map(u,v),a,b]
  })
  return mesh(g,geo,windows)
}

export function windowAt(g:T.Group,idx:number,x:number,y:number,z:number,w:number,h:number,angle=0,crop?:Crop){
  const o=glassPanel(g,idx,(u,v)=>[(u-.5)*w,(v-.5)*h,0],crop)
  o.rotation.y=angle
  o.position.set(x,y,z)
  return o
}
