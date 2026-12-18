import * as T from 'three'
import {mesh} from './model'

// A batchable camera-facing lens halo: the four positions are the source,
// dimensions live in an attribute, so fixed lights survive mesh baking.
const bloom=new T.ShaderMaterial({
  uniforms:{},
  vertexShader:`
    attribute vec2 radii;
    attribute vec3 light;
    varying vec3 tint;
    varying vec2 coord;
    void main(){
      coord=uv*2.-1.;
      vec4 p=modelViewMatrix*vec4(position,1.);
      float d=length(p.xyz);
      p.xy+=coord*radii;
      p.z+=min(radii.y*.28,.393);
      tint=light*(1.-smoothstep(39.,95.,d))*smoothstep(.21,1.7,d);
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec3 tint;
    varying vec2 coord;
    void main(){
      float q=max(.0,1.-length(coord));
      float glow=q*q*(.37+.63*q*q*q);
      gl_FragColor=vec4(tint*glow,1.);
    }`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
})

export function halo(parent:T.Object3D,x:number,y:number,z:number,color:string|number,r:number,strength=.38,h=r){
  const c=new T.Color(color).multiplyScalar(strength)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(Array(12).fill(0),3))
  g.setAttribute('light',new T.Float32BufferAttribute(Array.from({length:4},()=>c.toArray()).flat(),3))
  g.setAttribute('radii',new T.Float32BufferAttribute([r,h,r,h,r,h,r,h],2))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2))
  g.setIndex([0,1,2,2,1,3])
  mesh(parent,g,bloom,x,y,z)
}
