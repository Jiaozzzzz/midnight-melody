import * as T from 'three'
import {canvas,mesh,texture} from './model'
import {span,TAU} from '../math'
import {coda} from '../coda'

// Four inked marks on one small sheet: a brass star, a sparkle, the
// inspector's punched heart ticket and the two strokes of his salute.
function stationery(){
  return texture(canvas(512,512,c=>{
    c.lineJoin=c.lineCap='round'
    c.translate(128,128)
    const gold=c.createLinearGradient(0,-88,0,89)
    gold.addColorStop(0,'#fff8bf')
    gold.addColorStop(.39,'#ffdc41')
    gold.addColorStop(1,'#f79122')
    const star=new Path2D()
    for(let i=0;i<10;i++){
      const a=i*TAU/10,r=i%2?49:94
      star.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
    }
    star.closePath()
    c.strokeStyle='#ae491d';c.lineWidth=29;c.stroke(star)
    c.strokeStyle='#fff2aa';c.lineWidth=18;c.stroke(star)
    c.fillStyle=gold;c.fill(star)
    c.lineWidth=8;c.strokeStyle='#fffae3'
    c.stroke(new Path2D('M-50 -15 L-20 -20 L-8 -42'))
    c.translate(256,0)
    const glow=c.createRadialGradient(0,0,6,0,0,121)
    glow.addColorStop(0,'#fff4caff');glow.addColorStop(.48,'#ffb53263');glow.addColorStop(1,'#ff761400')
    c.fillStyle=glow;c.fillRect(-123,-123,246,246)
    c.fillStyle='#fffbd9'
    c.fill(new Path2D('M0 -104Q10 -12 81 0Q10 12 0 104Q-10 12 -81 0Q-10 -12 0 -104'))
    c.translate(-256,256)
    const paper=new Path2D('M-99 -66H99Q110 -66 110 -54V-17A17 17 0 0 0 110 17V54Q110 66 99 66H-99Q-110 66 -110 54V17A17 17 0 0 0 -110 -17V-54Q-110 -66 -99 -66Z')
    c.strokeStyle='#713338';c.lineWidth=20;c.stroke(paper)
    c.strokeStyle='#ffe09c';c.lineWidth=11;c.stroke(paper)
    const pop=c.createLinearGradient(23,-64,1,65)
    pop.addColorStop(0,'#ff8576');pop.addColorStop(.55,'#ff4760');pop.addColorStop(1,'#b81a52')
    c.fillStyle=pop;c.fill(paper)
    c.fillStyle='#fff2b9'
    c.fill(new Path2D('M-19 38C-81 -5 -52 -53 -19 -24C17 -56 44 -5 -19 38Z'))
    c.lineWidth=6
    for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(56,i*23-5);c.lineTo(56,i*23+5);c.stroke()}
    c.translate(256,0)
    const rays=new Path2D('M-87 -4Q-95 -11 -84 -21L-4 -99Q22 -116 33 -91Q42 -70 23 -63ZM-51 38Q-62 31 -50 20L74 -26Q103 -31 103 -4Q104 17 88 20ZM-63 75Q-66 63 -52 60L19 62Q41 65 34 85Q30 103 8 99Z')
    c.lineWidth=14;c.strokeStyle='#8d431e';c.stroke(rays)
    c.lineWidth=7;c.strokeStyle='#fff6c5';c.stroke(rays)
    c.fillStyle='#ffcc36';c.fill(rays)
  }))
}

const vertexShader=`
  attribute vec4 at,stamp;
  varying vec2 paper;
  varying float alpha;
  void main(){
    vec4 p=modelViewMatrix*vec4(at.xyz,1.);
    float a=stamp.x;
    vec2 offset=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
    p.xy+=offset*at.w;
    paper=(uv*.975+.0125+stamp.yz)*.5;
    alpha=stamp.w;
    gl_Position=projectionMatrix*p;
  }`
const fragmentShader=`
  uniform sampler2D album;
  varying vec2 paper;
  varying float alpha;
  void main(){
    vec4 ink=texture2D(album,paper);
    // Present only the cutout to the lens. The distant shop behind the
    // ticket must not decide the focus of the heart printed on its face.
    float opacity=ink.a*alpha;
    if(opacity<.083)discard;
    gl_FragColor=vec4(ink.rgb*1.105,opacity);
    #include <colorspace_fragment>
  }`

// One draw while celebrating, none on the street. The marks face the
// lens but have real depth, so the far side of the orbit hides behind
// the hat instead of sliding across the face like a HUD illustration.
export class Ovation {
  private marks=new T.InstancedBufferGeometry()
  private at=new T.InstancedBufferAttribute(new Float32Array(4*16),4).setUsage(T.DynamicDrawUsage)
  private stamp=new T.InstancedBufferAttribute(new Float32Array(4*16),4).setUsage(T.DynamicDrawUsage)
  private point=new T.Vector3()
  private count=0
  readonly root:T.Mesh

  constructor(parent:T.Object3D){
    const quad=new T.PlaneGeometry(1,1),g=this.marks
    g.setAttribute('position',quad.attributes.position)
    g.setAttribute('uv',quad.attributes.uv)
    g.setIndex(quad.index)
    g.setAttribute('at',this.at)
    g.setAttribute('stamp',this.stamp)
    g.instanceCount=0
    const o=this.root=mesh(parent,g,new T.ShaderMaterial({
      uniforms:{album:{value:stationery()}},vertexShader,fragmentShader,
      transparent:true,depthWrite:true,toneMapped:false
    }))
    o.frustumCulled=false
    o.renderOrder=11
    o.layers.set(1)
  }
  private mark(icon:number,x:number,y:number,z:number,size:number,angle:number,opacity=1){
    this.at.setXYZW(this.count,x,y,z,size)
    this.stamp.setXYZW(this.count++,angle,icon%2,icon<2?1:0,opacity)
  }

  update(t:number,crown:T.Vector3,friend:T.Group,hat:boolean,cheer:number){
    this.count=0
    const origin=this.root.parent!.position
    const dizzy=span(coda.sit,.982,t)*span(coda.wake,3.491,t)
    if(dizzy>0){
      const radius=(hat?.593:.497)*(.75+.25*dizzy)
      for(let i=0;i<3;i++){
        for(let tail=0;tail<3;tail++){
          const a=t*3.73+i*TAU/3-.214*tail
          const x=radius*Math.cos(a),z=Math.sin(a)
          const y=-.017-.123*z+.079*Math.sin(2*a+.71)
          const size=(tail?.088-.024*tail:.153+.018*Math.sin(6*t+i))*dizzy
          this.mark(tail?1:0,crown.x-origin.x+x,crown.y-origin.y+y,crown.z-origin.z+.347*z,
            size,a*.781,(1-.244*tail)*dizzy)
        }
      }
    }
    const cue=t-coda.hop
    const waveAt=Math.min(cue,cheer-.155)
    const ticket=span(-.112,.132,cue)*span(2.062,1.743,cue)
    const pop=Math.max(ticket,span(.013,.185,cheer)*span(1.163,.858,cheer))
    if(pop>0){
      const flourish=pop+.197*span(.026,.116,waveAt)*span(.275,.13,waveAt)
      const wave=Math.sin(cue*11.8)
      const card=this.point.set(-.172-.124*flourish,.039+(.068+.027*wave)*flourish,.133)
        .multiply(friend.scale).applyQuaternion(friend.quaternion)
      this.mark(2,card.x,card.y,card.z,.276*flourish,-.529-.201*wave+friend.rotation.z,pop)
      const accent=span(.0,.106,waveAt)*span(.723,.478,waveAt)
      if(accent>0)this.mark(3,.329,.115,.018,.191*accent,-.027)
      this.mark(1,card.x-.092,card.y+.128,card.z,.107*pop*(.54+.46*Math.sin(cue*15.1)),.32)
    }
    this.root.visible=this.count>0
    this.marks.instanceCount=this.count
    if(this.count)this.at.needsUpdate=this.stamp.needsUpdate=true
  }
}
