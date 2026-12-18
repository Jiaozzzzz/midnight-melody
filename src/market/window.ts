import * as T from 'three'
import {lightTent} from './ring'
import station from '../assets/night-counter.webp'
import {printStock} from '../art/print'

const loader=new T.TextureLoader()
export async function nightWindow(){
  const texture=await loader.loadAsync(station)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// Work in the game's context. Only the little stage is multisampled;
// retain the crisp illustrated rain and lettering at native resolution.
export class WindowLight {
  readonly scene=new T.Scene()
  readonly box=new T.Scene()
  private target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(1,1)})
  private screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private color=new T.Color()
  private size=new T.Vector2()
  private plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{
      front:{value:this.target.texture},plate:{value:null as T.Texture|null},
      crop:{value:new T.Vector4()},pool:{value:new T.Vector4()},
      focus:{value:0},shade:{value:0},story:{value:0},
      depth:{value:this.target.depthTexture},lens:{value:new T.Vector4()}
    },
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:printStock+`
      varying vec2 vUv;
      uniform sampler2D front,plate,depth;
      uniform vec4 crop,pool,lens;
      uniform float focus,shade,story;
      float behind(vec2 uv){
        float range=texture2D(depth,uv).x;
        return lens.x/(1.-range*lens.y)-lens.z;
      }
      void main(){
        vec2 centre=vUv-.5;
        vec2 uv=clamp(vUv*crop.xy+crop.zw,.002,.998);
        vec3 street=textureLod(plate,uv,1.25+3.28*focus+.39*story).rgb;
        float falloff=1.-1.12*dot(centre,centre);
        street*=vec3(.89,.94,1.0)*falloff*(.92-.43*story-.24*focus);
        street+=vec3(.004,.01,.022)*(.57+focus);
        vec2 local=(vUv-pool.xy)*pool.zw;
        street*=1.-shade*.81*exp(-dot(local,local)*3.);
        vec4 product=texture2D(front,vUv);
        if(focus>.01){
          // Pull focus from her eyes to the wire, then the fourth finger.
          // Reject nearer samples, not the edges of the ring in silhouette.
          float back=behind(vUv);
          float blur=focus*smoothstep(.093*lens.z,.328*lens.z,back);
          if(blur>.015){
            vec2 delta=.00265*blur*vec2(lens.w,0.);
            float n=1.;
            for(int i=0;i<16;++i){
              vec2 p=vUv+delta*vec2(1.,1./lens.w)*sqrt(float(i)+.5);
              float valid=smoothstep(.091*lens.z,.188*lens.z,behind(p));
              product+=texture2D(front,p)*valid;
              n+=valid;
              delta=mat2(-.73737,.67549,-.67549,-.73737)*delta;
            }
            product/=n;
            product.rgb*=1.-.37*blur;
          }
        }
        // Resolve the premultiplied edge before the film curve, so a
        // dark metal contour does not sprout a white cut-out halo.
        gl_FragColor=vec4(product.rgb*(1.-.84*dot(centre,centre))/max(.01,product.a),1.);
        #include <tonemapping_fragment>
        gl_FragColor.rgb=mix(street,printNight(gl_FragColor.rgb),product.a);
        #include <colorspace_fragment>
      }`
  }))
  private key=new T.DirectionalLight(0xffedd5,2.28)
  private rim=new T.DirectionalLight(0xe1f9ff,2.81)
  private fill=new T.DirectionalLight(0x89d5ff,1.07)
  private dome=new T.HemisphereLight(0xddefff,0xc0ad95,.782)
  constructor(private gl:T.WebGLRenderer,private plate:T.Texture){
    const scene=this.scene
    this.plane.material.uniforms.plate.value=plate
    this.plane.frustumCulled=false
    scene.environment=lightTent()
    this.key.position.set(-3,4,5)
    this.rim.position.set(3,3,-1)
    this.fill.position.set(3,2,3)
    scene.add(this.key,this.rim,this.fill,this.dome)
    this.box.environment=lightTent()
    this.box.environmentIntensity=.41
    for(const source of [this.key,this.rim,this.fill,this.dome]){
      const light=source.clone()
      light.intensity*=.55
      this.box.add(light)
    }
  }

  layout(cx:number,cy:number,span:number,story=0){
    const uni=this.plane.material.uniforms
    const w=innerWidth,h=innerHeight
    const tall=w<=h?1-story:0
    // Seat the box on the illustrated wood, not on a fixed percentage of
    // the screen. The slip takes up much more space on a short phone.
    const height=Math.min(1,Math.max(.58,cy/(.84*h)))
    const scale=Math.max(w/1672,h*(1-(1-height)*tall)/941)
    const sx=w/(1672*scale),sy=h/(941*scale)
    uni.story.value=story
    uni.crop.value.set(sx,sy,(1-sx)*(.5+.06*tall),(1-sy)*(.5+.5*tall))
    uni.pool.value.set(cx/w,1-cy/h,2.1*w/span,9.7*h/span)
  }

  // Link in the same linear, multisampled pass the story will use. Releasing
  // the target before awaiting also leaves the street free to resume if the
  // player goes back before the parcel has finished loading.
  compile(root:T.Object3D,camera:T.Camera){
    const {gl,target,scene}=this
    const previous=gl.getRenderTarget()
    try{
      gl.setRenderTarget(target)
      return gl.compileAsync(root,camera,scene)
    }finally{gl.setRenderTarget(previous)}
  }
  proof(camera:T.Camera){
    const {gl,target,scene}=this
    const previous=gl.getRenderTarget(),viewport=target.viewport.clone()
    try{
      target.viewport.set(0,0,16,16)
      gl.setRenderTarget(target)
      gl.render(scene,camera)
      if(gl.getContext().isContextLost())throw Error('WebGL context lost')
    }finally{
      target.viewport.copy(viewport)
      gl.setRenderTarget(previous)
    }
  }

  draw(camera:T.PerspectiveCamera|T.OrthographicCamera,focus=0,shade=0,paper=0,distance=1,cover?:T.Camera){
    const {gl,plane,scene,target}=this
    const uniforms=plane.material.uniforms
    uniforms.focus.value=focus
    uniforms.shade.value=shade
    uniforms.lens.value.set(camera.near,1-camera.near/camera.far,distance,innerHeight/innerWidth)
    this.key.intensity=2.28-1.02*paper
    this.rim.intensity=2.81-1.09*paper
    this.fill.intensity=1.07-.58*paper
    this.dome.intensity=.782-.376*paper
    scene.environmentIntensity=1-.62*paper
    gl.getDrawingBufferSize(this.size)
    target.setSize(this.size.x,this.size.y)
    const initial=gl.getRenderTarget(),alpha=gl.getClearAlpha(),exposure=gl.toneMappingExposure,clear=gl.autoClear
    gl.getClearColor(this.color)
    gl.info.reset()
    try{
      gl.setClearColor(0,0)
      gl.setRenderTarget(target)
      gl.toneMappingExposure=1.04-.155*paper
      gl.render(scene,camera)
      if(cover){
        gl.autoClear=false
        gl.clearDepth()
        gl.render(this.box,cover)
        gl.autoClear=clear
      }
      gl.setRenderTarget(initial)
      gl.render(plane,this.screen)
    }finally{
      gl.autoClear=clear
      gl.setRenderTarget(initial)
      gl.toneMappingExposure=exposure
      gl.setClearColor(this.color,alpha)
    }
  }

  dispose(){
    this.target.dispose()
    this.plane.geometry.dispose()
    this.plane.material.dispose()
    this.plate.dispose()
    this.scene.clear()
    this.box.clear()
  }
}
