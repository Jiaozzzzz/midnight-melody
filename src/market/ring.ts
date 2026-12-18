import * as T from 'three'
import {sculpture} from '../art/sculpture'
import {roseId,type Gift} from './gifts'

// No anonymous replacement on failure: the purchaser should get the real
// sculpture. The URL table belongs to a lazy chunk, not the opening preloads.
const models=import.meta.glob<string>('../assets/gifts/*.glb',{query:'?url',import:'default',eager:true})
const loading=new Map<string,Promise<T.Group>>()
let panels:T.DataTexture|undefined

// A fixed studio in world space. Long, bright cards are reflected in the
// polished shank while the two darker flags keep it black instead of grey.
export function lightTent(){
  if(panels)return panels
  const w=512,h=256,pixels=new Uint16Array(w*h*4)
  const cards=[
    [.08,.63,.028,.22,3.2,4.8,7.6],[.163,.56,.073,.143,.55,1.21,1.33],
    [.284,.74,.1,.028,4.9,7,9.1],[.418,.56,.025,.193,6.2,4.4,2.85],
    [.519,.44,.032,.081,1.57,1.73,2.83],[.617,.664,.055,.2,6,7,8],
    [.731,.77,.171,.025,3.6,3.17,2.5],[.858,.469,.023,.19,7.51,7.77,8.07],
    [.939,.56,.046,.163,.58,1.66,2.57],[.729,.311,.176,.04,1.9,1.48,1.07],
    [.25,.276,.146,.021,1.21,1.26,1.34]
  ]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h
    let r=.027+.24*v*v,g=.027+.264*v*v,b=.036+.316*v*v
    for(const [cx,cy,rx,ry,red,green,blue] of cards){
      const dx=Math.abs(u-cx)/rx,dy=Math.abs(v-cy)/ry
      if(dx>1.15||dy>1.15)continue
      const light=Math.min(1,(1.15-Math.max(dx,dy))*4.4)
      r+=red*light;g+=green*light;b+=blue*light
    }
    const i=(x+w*y)*4
    pixels[i]=T.DataUtils.toHalfFloat(r)
    pixels[i+1]=T.DataUtils.toHalfFloat(g)
    pixels[i+2]=T.DataUtils.toHalfFloat(b)
    pixels[i+3]=T.DataUtils.toHalfFloat(1)
  }
  panels=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
  panels.mapping=T.EquirectangularReflectionMapping
  panels.minFilter=panels.magFilter=T.LinearFilter
  panels.needsUpdate=true
  return panels
}

// The portable GLB has ordinary glTF transmission and IOR. In the game,
// avoid a second full-screen transmission pass just for a tiny gemstone.
// Each real flat facet catches a different part of the room and pavilion.
function brilliant(){
  return new T.ShaderMaterial({
    uniforms:{room:{value:lightTent()}},
    vertexShader:`
      varying vec3 eye,facet,stone;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        eye=-view.xyz;
        facet=normalMatrix*normal;
        stone=(position-vec3(-.23635,.47,-.034))/.0396;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform sampler2D room;
      varying vec3 eye,facet,stone;
      vec3 reflectPanel(vec3 d){
        vec3 world=normalize(d*mat3(viewMatrix));
        vec2 uv=vec2(atan(world.z,world.x)*.159154943+ .5,asin(clamp(world.y,-1.,1.))*.318309886+.5);
        return texture2D(room,uv).rgb;
      }
      void main(){
        vec3 v=normalize(eye),n=normalize(facet);
        vec3 r=reflect(-v,n);
        float a=atan(stone.z,stone.x);
        float cut=floor(a*1.27324+.5)*.785398;
        vec3 ray=refract(-v,n,1./2.417);
        vec3 bounce=reflect(ray,normalize(vec3(cos(cut),sin(cut),.789)));
        vec3 edge=vec3(.045,-.027,.044);
        vec3 fire=vec3(reflectPanel(bounce+edge).r,reflectPanel(bounce).g,reflectPanel(bounce-edge).b);
        float f=.172+.828*pow(1.-max(0.,dot(n,v)),5.);
        vec3 color=vec3(.132,.195,.246)+mix(fire*.828,reflectPanel(r),f)*1.44;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

async function load(id:string){
  const url=models['../assets/gifts/'+id+'.glb']
  if(!url)throw Error('Missing gift sculpture')
  const {scene}=await sculpture(url)
  scene.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(scene,true)
  const size=bounds.getSize(new T.Vector3())
  const extent=Math.max(size.x,size.y,size.z)
  if(!Number.isFinite(extent)||extent<=0)throw Error('Empty gift sculpture')
  if(id===roseId){
    // Preserve the bore as the exact origin for the slide onto the finger.
    const band=scene.getObjectByName('Band') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const rose=scene.getObjectByName('BlueRose') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const gem=scene.getObjectByName('Diamond') as T.Mesh
    if(!band||!rose||!gem)throw Error('Incomplete ring')
    band.material.envMap=rose.material.envMap=lightTent()
    band.material.envMapIntensity=1.27
    rose.material.envMapIntensity=.64
    gem.material=brilliant()
    scene.scale.setScalar(2/size.x)
  }else{
    scene.position.sub(bounds.getCenter(new T.Vector3()))
    const display=new T.Group()
    display.add(scene)
    // A long object facing straight down the lens would be seen end-on.
    if(size.z>1.5*Math.max(size.x,size.y))display.rotation.y=-1.04
    display.scale.setScalar(2.18/extent)
    return display
  }
  return scene
}
export function giftModel(gift:Gift){
  if(!loading.has(gift.id))loading.set(gift.id,load(gift.id).catch(error=>{
    loading.delete(gift.id)
    throw error
  }))
  return loading.get(gift.id)!
}
