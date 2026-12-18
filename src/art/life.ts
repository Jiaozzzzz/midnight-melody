import * as T from 'three'
import faces from '../assets/neighbours.webp'
import street from '../assets/street-cast.webp'
import {stallAt} from './market'
import {streetTile} from './addresses'
import {random} from '../math'
import {lineFor,lapLength,zoneAt,blockLength} from '../circuit'
import {mesh} from './model'

// Peripheral, alpha-cut figures use a shallow curved surface in world space.
// Their body and umbrella move a little; feet stay planted on the pavement.
const vertex=`
  attribute vec4 base;
  attribute vec4 crop;
  attribute vec4 fit;
  uniform vec2 travel;
  varying vec2 v;
  varying vec3 light;
  varying float extras;
  varying float fog;
  void main(){
    float x=position.x;
    float h=position.y;
    float z=base.z+travel.x;
    vec3 p=vec3(base.x,base.y,z);
    vec2 toEye=normalize(cameraPosition.xz-p.xz);
    vec2 axis=vec2(toEye.y,-toEye.x);
    float phase=base.w+travel.y*(1.78+fract(base.w)*.42);
    float breath=sin(phase)*smoothstep(.28,.71,h);
    float shift=sin(phase*.38)*h*h*.025+sin(phase*.589)*h*.014;
    p.xz+=axis*(fit.x*x+shift)-toEye*x*x*.25;
    p.y+=fit.y*h+breath*.008;
    v=crop.xy+crop.zw*vec2(.5+x*fit.z,h);
    extras=floor(fit.w*.5);
    float street=fit.w-2.*extras;
    float lit=.12*cos(phase*.41)+.13*abs(sin(z*.29));
    light=mix(vec3(.77,.67,.92)+lit,vec3(1.34,.94,.86)+lit,street);
    light+=vec3(.17,.014,.079)*smoothstep(.42,1.,h)*max(0.,-x*2.);
    light*=.51+.49*smoothstep(0.,.59,h);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    fog=1.-exp(-.000247*gl_Position.w*gl_Position.w);
  }
`
const fragment=`
  uniform sampler2D atlas,locals;
  varying float extras;
  varying vec2 v;
  varying vec3 light;
  varying float fog;
  void main(){
    vec4 color=extras>.5?texture2D(locals,v):texture2D(atlas,v);
    if(color.a<.46)discard;
    gl_FragColor=vec4(mix(color.rgb*light,vec3(.022,.037,.059),fog),1.);
  }
`

const footVertex=`
  attribute vec4 base;
  attribute vec4 fit;
  uniform vec2 travel;
  varying vec2 local;
  void main(){
    local=position.xy*2.;
    vec3 p=vec3(base.x,.114,base.z+travel.x);
    p.xz+=local*vec2(.397,.492);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const footFragment=`
  varying vec2 local;
  void main(){
    gl_FragColor=vec4(.013,.009,.027,(1.-smoothstep(.2,1.,length(local)))*.59);
  }
`
const silhouettes=[
  [73,4,335,502,2.09], [479,4,662,501,1.811],
  [807,4,1082,503,2.12], [1218,14,1457,502,1.76],
  [98,524,347,1017,1.691],[443,514,711,1018,1.91],
  [818,514,1093,1014,2.111],[1220,514,1440,1017,1.83],
  [76,10,320,510,1.863],[470,22,661,509,1.672],
  [817,2,1088,505,2.052],[1199,23,1458,507,1.662],
  [97,518,317,1020,1.826],[468,529,694,1019,1.707],
  [855,518,1048,1016,1.819],[1251,513,1443,1022,1.748]
]
// Read in travel order, not in the order that scenery is pooled.
// The opposite pavements share one cast list so an umbrella cannot echo
// across the road. Its next close-up is at least six shopfronts away.
const passers=[10,8, 11,6, 1,2, 9,3, 0,7, 14,15, 8,10, 6,11, 2,1, 3,9, 7,0, 15,14]
const vendors=[12,4,13,5,4,12,5,13]
const at=(cast:number[],i:number)=>cast[(i%cast.length+cast.length)%cast.length]
const capacity=8*2*3*2
function attribute(){return new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)}

export class StreetLife {
  private base=attribute()
  private crop=attribute()
  private fit=attribute()
  private geo=new T.InstancedBufferGeometry()
  private motion=new T.Vector2()
  private tile=NaN
  private seed=0
  private crowd:T.Mesh
  private shadows:T.Mesh
  private floor=new T.InstancedBufferGeometry()
  private loaded=0
  constructor(scene:T.Scene){
    const tile=new T.PlaneGeometry(1,1,4,8).translate(0,.5,0)
    this.geo.setAttribute('position',tile.getAttribute('position'))
    this.geo.setIndex(tile.index)
    this.geo.setAttribute('base',this.base)
    this.geo.setAttribute('crop',this.crop)
    this.geo.setAttribute('fit',this.fit)
    const loader=new T.TextureLoader()
    const load=(file:string)=>{
      const atlas=loader.load(file,()=>this.loaded++)
      atlas.colorSpace=T.SRGBColorSpace
      return {value:atlas}
    }
    const surface=new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,uniforms:{atlas:load(faces),locals:load(street),travel:{value:this.motion}}
    })
    this.crowd=mesh(scene,this.geo,surface)
    this.crowd.frustumCulled=false
    const square=new T.PlaneGeometry(1,1)
    this.floor.setAttribute('position',square.getAttribute('position'))
    this.floor.setAttribute('base',this.base)
    this.floor.setIndex(square.index)
    this.shadows=mesh(scene,this.floor,new T.ShaderMaterial({
      vertexShader:footVertex,fragmentShader:footFragment,uniforms:surface.uniforms,
      transparent:true,side:T.DoubleSide,depthWrite:false
    }))
    this.shadows.frustumCulled=false
    this.shadows.layers.set(1)
  }
  private stage(center:number,seed:number){
    this.tile=center
    this.seed=seed
    const line=lineFor(seed)
    let count=0
    for(let block=center-3;block<=center+4;block++){
      const zone=zoneAt(block*blockLength,lapLength,line)
      const r=random(48195+block*189135+(block<0?0:seed))
      const place=(id:number,x:number,z:number,flip:number,vendor=false)=>{
        const [left,top,right,bottom,h]=silhouettes[id]
        const scale=(.963+.067*r())*h
        this.base.setXYZW(count,x,.117,(center-block)*blockLength+z,r()*121)
        this.crop.setXYZW(count,left/1536,1-bottom/1024,(right-left)/1536,(bottom-top)/1024)
        this.fit.setXYZW(count,scale*(right-left)/(bottom-top),scale,flip,(vendor?1:0)+(id>=8?2:0))
        count++
      }
      for(const side of [-1,1]){
        for(let i=-1;i<=1;i++){
          const z=i*8
          const row=block*3-i
          const j=row*2+(side>0?1:0)
          const id=at(passers,j)
          const facing=id===7||id===14?-side:r()>.53?-1:1
          if(zone===1){
            const stall=stallAt(streetTile(block,zone,seed),i+1+(side>0?3:0))
            if(stall!==-1&&r()<.869){
              const counter=(row+side)%3===0
              const x=side*(counter?7.906:6.988)
              const dz=counter?.183:2.693
              place(at(vendors,j),x,z+side*1.214+dz,-side,true)
            }
            if(r()<.562)place(id,side*(6.226+r()*.584),z+side*1.214-3.831+.61*r(),facing)
          }else if(r()<(zone===2?.613:.642)){
            // The open side of the promenade is for watching the ferry.
            const boardwalk=zone===2&&side>0
            const x=boardwalk?6.056+r()*.437:6.21+r()*.94
            const dz=boardwalk?.27+r()*1.894:.096+r()*2.487
            place(id,x*side,z+dz,id===10&&boardwalk?1:facing)
          }
        }
      }
    }
    this.geo.instanceCount=this.floor.instanceCount=count
    this.fit.needsUpdate=this.crop.needsUpdate=this.base.needsUpdate=true
  }
  update(s:number,t:number,height:number,seed=0){
    this.crowd.visible=this.shadows.visible=this.loaded===2&&height<14.25
    if(!this.crowd.visible)return
    const tile=Math.floor(s/blockLength)
    if(tile!==this.tile||seed!==this.seed)this.stage(tile,seed)
    this.motion.set(s-(tile+.5)*blockLength,t)
  }
}
