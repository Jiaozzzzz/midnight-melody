import * as T from 'three'
import type {View} from '../view'
import {mix} from '../math'
import {proofInk} from './print'

const layer=2, width=1600, height=2000, ratio=width/height
// Rotated grid, in output pixels. Opposite pairs keep the sensor centred.
const samples=[[-.375,-.125],[.375,.125],[.125,-.375],[-.125,.375]]

// A curved grey-lilac sweep. Render through the same print transform as
// the clothes, not as an overlay that would tint the coat or the skin.
function sweep(scale:T.Vector2){
  const cloth=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{sheet:{value:scale},portraitExposure:{value:.93}},
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 clipPosition;
      void main(){
        clipPosition=vec3(position.xy,1.);
        gl_Position=vec4(position.xy,.999,1.);
      }`,
    fragmentShader:proofInk+`
      uniform vec2 sheet;
      void main(){
        vec2 p=clipPosition.xy*sheet;
        vec2 softbox=p-vec2(-.13,.08);
        float key=exp(-.74*dot(softbox,softbox));
        float floorLight=exp(-13.*(p.y+.842)*(p.y+.842));
        vec3 paper=mix(vec3(.565,.53,.584),vec3(.826,.789,.827),key);
        paper+=.092*floorLight*exp(-.58*p.x*p.x);
        gl_FragColor=vec4(plateToScene(paper),1.);
      }`
  }))
  cloth.frustumCulled=false
  cloth.renderOrder=-10
  cloth.layers.set(layer)
  return cloth
}

export class Studio {
  active=false
  silk=true
  private fraction=1
  private sheet=new T.Vector2(1,1)
  get plain(){return this.active&&this.silk}

  bind({scene,hero}:View){
    const expose=(o:T.Object3D)=>o.layers.enable(layer)
    hero.root.traverse(expose)
    hero.shade.traverse(expose)
    scene.traverse(o=>{if(o instanceof T.Light)expose(o)})
    scene.add(sweep(this.sheet))
  }
  resize(w:number,h:number){
    // The guide and the lens use the same sensor dimensions on rotation.
    const usable=Math.max(1,Math.min(h*.78,h-112,w*.93/ratio))
    this.fraction=usable/h
    document.documentElement.style.setProperty('--photo-height',usable+'px')
  }
  frame(c:T.PerspectiveCamera,denim:boolean,zoom:number,pan:number){
    const radius=this.silk?5.82:3.75
    const angle=this.silk?.082:.169
    const head=denim?.121:0
    const focus=mix(1.007+head*.44,1.382+head*.63+pan,zoom)
    const span=mix(2.426+head,1.726+head*.73,zoom)
    c.position.set(Math.sin(angle)*radius,1.55+.204*zoom+pan*zoom,-Math.cos(angle)*radius)
    c.lookAt(0,focus,.072)
    c.clearViewOffset()
    c.fov=2*Math.atan(span*.5/(radius*this.fraction))*180/Math.PI
    c.updateProjectionMatrix()
    if(this.silk){
      c.layers.set(layer)
      this.sheet.set(c.aspect/ratio,1).divideScalar(this.fraction)
    }
  }

  // Paint a new 4:5 negative at native resolution. Never resize the live
  // canvas or re-run animation while the shutter is down.
  async expose(view:View):Promise<Blob>{
    const {renderer:gl,scene,lens,camera,bloom}=view
    const c=camera.clone()
    c.aspect=ratio
    c.fov=2*Math.atan(Math.tan(c.fov*Math.PI/360)*this.fraction)*180/Math.PI
    c.updateProjectionMatrix()
    const hdr=new T.WebGLRenderTarget(width,height,{
      type:T.HalfFloatType,depthTexture:new T.DepthTexture(width,height)
    })
    const paper=new T.WebGLRenderTarget(width,height,{depthBuffer:false})
    const pixels=new Uint8Array(width*height*4)
    const previous=this.sheet.clone(),screen=lens.renderToScreen,clear=gl.autoClear
    try{
      try{
        this.sheet.set(1,1)
        lens.update(hdr,this.silk?0:1,c.position.length(),0)
        lens.renderToScreen=false
        // Resolve moving tufts, eyelashes and hat stitching without the
        // live edge blur or a 4x memory allocation on a phone.
        const count=this.silk||view.quality?4:2
        for(let i=0;i<count;i++){
          const [x,y]=samples[i]
          c.setViewOffset(width,height,x,y,width,height)
          gl.autoClear=true
          gl.setRenderTarget(hdr)
          gl.render(scene,c)
          if(!this.silk)bloom.render(gl,paper,hdr,0,false)
          gl.autoClear=false
          lens.photoSample=i+1
          lens.render(gl,paper,hdr,0,false)
        }
      }finally{
        gl.autoClear=clear
        gl.setRenderTarget(null)
        lens.photoSample=0
        lens.renderToScreen=screen
        this.sheet.copy(previous)
        hdr.dispose()
      }
      await gl.readRenderTargetPixelsAsync(paper,0,0,width,height,pixels)
    }finally{paper.dispose()}
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d')!
    const print=ctx.createImageData(width,height),stride=4*width
    for(let i=0;i<height;i++){
      print.data.set(pixels.subarray(i*stride,(i+1)*stride),(height-i-1)*stride)
    }
    ctx.putImageData(print,0,0)
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(),'image/png'))
  }
}
