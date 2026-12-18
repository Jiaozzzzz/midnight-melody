import * as T from 'three'
import {glow,mesh} from '../art/model'
import {star} from '../art/tokens'
import {clamp,mix,span,TAU} from '../math'
import {parcel} from './parcel'

const stamp=star(1,.14,4)

// A single short pass over the street, using the game's own renderer.
// Screen-space framing keeps the parcel off the runner's face while the
// wardrobe camera is still returning home.
export class Delivery {
  private scene=new T.Scene()
  private camera=new T.OrthographicCamera(0,1,1,0,.1,2000)
  private box=parcel().root.clone()
  private stars=Array.from({length:5},(_,i)=>
    mesh(this.scene,stamp,glow(i%2?0x84ffef:0xffc145,2)))
  private t=0
  private slot!:DOMRect
  private lane?:DOMRect

  private constructor(private gl:T.WebGLRenderer){
    this.camera.position.z=1000
    const key=new T.DirectionalLight(0xffeed6,4.1)
    key.position.set(-3,4,5)
    const rim=new T.DirectionalLight(0xbbf6ff,5.2)
    rim.position.set(3,4,-1)
    const fill=new T.DirectionalLight(0xffdda3,2.5)
    fill.position.set(3,0,4)
    this.scene.add(this.box,key,fill,rim,new T.HemisphereLight(0xe1faff,0xb6b0dc,1.86))
  }

  static async prepare(gl:T.WebGLRenderer){
    const delivery=new Delivery(gl)
    await gl.compileAsync(delivery.scene,delivery.camera)
    return delivery
  }

  hit(x:number,y:number){
    const {position,scale}=this.box
    const radius=scale.x*1.41
    return radius>10&&Math.abs(x*innerWidth-position.x)<radius&&Math.abs((1-y)*innerHeight-position.y)<radius
  }

  draw(icon:HTMLElement,dt:number){
    const {camera,scene,gl,box}=this
    const t=this.t+=dt
    if(t>=1.58)return
    const w=innerWidth,h=innerHeight
    if(!this.slot||w!==camera.right||h!==camera.top){
      this.slot=icon.getBoundingClientRect()
      if(w<=h){
        const start=document.querySelector('.start .cta')!.getBoundingClientRect()
        const help=document.querySelector('.how')!.getBoundingClientRect()
        this.lane=new DOMRect(start.right,start.top,Math.max(1,help.left-start.right),start.height)
      }else this.lane=undefined
      camera.right=w
      camera.top=h
      camera.updateProjectionMatrix()
    }

    // The last pose matches the size and tilt of the dock icon. The arc
    // bends inwards on a phone to pass between Start and the help button.
    const {x,y,width}=this.slot
    const tx=x+width*.5,ty=y+width*.5
    const tall=w<=h
    const size=Math.min(w*.27,h*.171,width*2.65)
    const lift=span(.02,.45,t),fall=span(.94,1.58,t)
    const arc=Math.sin(Math.PI*fall)
    const pop=Math.sin(Math.PI*span(.19,.67,t))
    let px=mix(tall?.79*w:mix(tx,.667*w,.31),tx,fall)-arc*size*.28
    const py=mix((tall?.605:.593)*h+size*(.6*(1-lift)-.07*pop),ty,fall)
    let scale=mix(size*(lift+.13*pop),width*.89,fall)
    if(this.lane){
      const g=this.lane
      const pass=span(g.top-size,g.top,py)*span(ty,g.bottom,py)
      const fit=Math.min(scale,g.width*.83)
      px=mix(px,clamp(px,g.left+fit*.6,g.right-fit*.6),pass)
      scale=mix(scale,fit,pass)
    }
    box.position.set(px,h-py,0)
    box.scale.setScalar(scale/2.93)
    box.rotation.set(.29+.16*pop,-1.64+1.27*lift+.88*span(.42,1.55,t),
      -.36+.48*lift-.12*fall+.15*arc,'XYZ')

    for(const [i,s] of this.stars.entries()){
      const p=span(.17+i*.047,1.21+i*.062,t)
      const a=TAU*i/this.stars.length+.78*p+.12
      const r=size*(.56+.2*p)
      s.position.set(px+r*Math.cos(a),h-py+r*Math.sin(a)+p*size*.14,0)
      s.rotation.set(.2,.76*Math.sin(a+p*5),.42*p)
      s.scale.setScalar(size*(i%2?.044:.072)*Math.sin(Math.PI*p))
    }
    const clear=gl.autoClear
    gl.autoClear=false
    try{
      gl.clearDepth()
      gl.render(scene,camera)
    }finally{gl.autoClear=clear}
    // Let the box through the menu's dark vignette right up to the dock.
    return `radial-gradient(circle ${Math.ceil(scale)}px at ${Math.round(px)}px ${Math.round(py)}px,transparent 54%,#000)`
  }
}
