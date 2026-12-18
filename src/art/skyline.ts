import * as T from 'three'
import {random,TAU,span} from '../math'
import {harbourStart,lapLength,zoneLength} from '../route'
import type {V} from './model'

type Pair=[number,number]
const glaze=`
  uniform float time;
  varying vec2 chart;
  varying vec3 emission;
  varying float key;
  varying vec3 world;
  varying float direction;
  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float pane(vec2 coord,vec2 w){
    vec2 aa=min(fwidth(coord)*.65,vec2(.42));
    vec2 light=1.-smoothstep(w-aa,w+aa,abs(fract(coord)-.5));
    return light.x*light.y;
  }
  void main(){
    float r=fract(floor(key+.5)*1.55);
    float q=fract(floor(key+.5)*7.17);
    float dist=length(cameraPosition-world);
    vec3 ink=emission;
    if(key>0.){

      // The address is constant across a wall. Quantising the interpolant
      // keeps the small office lights from changing tenants as we move.
      float id=floor(key+.5);
      vec2 tile=chart*vec2(1.24+.659*r,1.12-r*.174);
      vec2 cell=floor(tile)+id*23.;
      float floorID=hash(vec2(id,cell.y));
      float chance=hash(cell);
      float block=hash(floor(tile*vec2(.26,.125))+id*4.);
      float shared=hash(vec2(floor(tile.x*.31)+id*1.8,cell.y));
      float office=step(.289,r);
      float activity=step(.577+(floorID-.5)*.29,chance*.55+block*.17+shared*.28);
      float service=1.-step(.938,floorID)*.826;
      vec2 span=vec2(.412+.015*q,.306+.079*q);
      float wall=pane(tile,span);
      float shine=smoothstep(.38,.995,sin(id+.126*world.x+world.y*.089+world.z*.039));
      vec3 glass=mix(vec3(.009,.015,.042),vec3(.019,.049,.081),q);
      glass*=.37+.31*direction+.43*block;
      glass+=vec3(.011,.018,.047)*smoothstep(20.,64.,world.y);
      glass+=vec3(.018,.03,.062)*direction*shine;
      glass+=emission*.034*(1.-smoothstep(2.,21.,world.y));
      vec3 daylight=vec3(.648,.889,1.23);
      vec3 tungsten=vec3(1.17,.68,.246);
      float warm=step(.57+.064*office,shared*.31+floorID*.39+block*.3);
      vec3 light=mix(daylight,tungsten,warm);
      light=mix(light,emission,.122+.181*step(.782,chance));
      float flicker=.894+.106*sin(time*(.16+floorID)+id*31.+cell.y);
      float value=activity*service*(.137+.693*chance*chance)*flicker*(.53+.38*block+.12*shared);
      value*=.333+.667*smoothstep(1.,15.,world.y);
      float detail=1.-smoothstep(29.,87.,dist);
      // The bright ceiling, drawn blinds, sill and mullions only resolve
      // on close passes. Filter them away in the far harbour miniature.
      vec2 local=fract(tile)-.5;
      float ceiling=pane(tile-vec2(0.,span.y-.094),vec2(.353,.033));
      float blind=step(.79,shared)*smoothstep(.093,.183,local.y);
      float screen=pane(tile,vec2(.029,.42))*step(.687,id/350.+r*.777);
      float facade=(.64+.41*smoothstep(-.12,.15,local.y)+.096*ceiling);
      facade*=1.-.494*blind-.58*screen;
      float highlights=value*(1.+detail*(facade-1.));
      float bands=step(.984,floorID)*.241;
      vec3 mullion=mix(vec3(.003,.005,.012),glass*.793,r);
      ink=mix(mullion,glass+highlights*light+bands*emission,wall);
      ink+=detail*ceiling*activity*light*.171*service;
      ink+=office*emission*.061*pane(tile*vec2(.125,.1666),vec2(.037,.5));
      float streak=pow(max(0.,sin(id*.614+world.x*.73+world.z*.6)),11.);
      ink+=glass*.78*streak*detail;
      if(r<.18){
        float runner=sin(time*.88+chart.y*.1+id);
        ink+=emission*wall*.125*pow(max(0.,runner),7.);
      }
      ink*=.777+.283*direction;
    }
    float fog=smoothstep(34.,251.,dist)*.831;
    float focus=1.-smoothstep(.047,.29,abs(world.x)/dist);
    float horizon=1.-smoothstep(12.,50.,abs(cameraPosition.y));
    fog+=focus*smoothstep(91.,142.,dist)*horizon*.26;
    fog+=.06*(1.-smoothstep(1.,32.,world.y));
    vec3 mist=mix(vec3(.067,.058,.18),vec3(.032,.047,.139),smoothstep(12.,61.,world.y));
    mist+=vec3(.031,.001,.007)*(1.-smoothstep(0.,27.,world.y))*horizon;
    mist=mix(mist,vec3(.033,.047,.158),focus*horizon);
    ink=mix(ink,mist,clamp(fog,0.,.969));
    gl_FragColor=vec4(ink,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const inks:V[]=[
  [.05,.61,1.3],[1.3,.09,.32],[.9,.26,.93],[.26,.52,1.65],[1.27,.81,.36],[.12,1.14,.99],[.79,.79,1.18]
]
const ivory:V=[1.96,1.79,1.31],ice:V=[1.15,2.05,2.53],red:V=[2.59,.07,.035]
function boost(p:V,scale:number):V{return [p[0]*scale,p[1]*scale,p[2]*scale]}

// Skylines are authored as quads. Keeping metric facade coordinates lets the
// shader space windows and mullions consistently even on tapered towers.
class District {
  private position:number[]=[]
  private color:number[]=[]
  private uv:number[]=[]
  private keys:number[]=[]
  private sides:number[]=[]
  private faces:number[]=[]
  private depth:number[]=[]
  private r:()=>number
  constructor(seed:number){this.r=random(seed)}
  private face(a:V,b:V,c:V,d:V,tone:V,key=0,w=1,h=1,side=1){
    const index=this.keys.length
    this.position.push(...a,...b,...c,...d)
    for(let j=0;j<4;j++){
      this.color.push(...tone)
      this.keys.push(key)
      this.sides.push(side)
    }
    this.uv.push(0,0,w,0,w,h,0,h)
    this.faces.push(index)
    // The eye stays on the street. On the fixed outer banks, nearest
    // façades cover the blocks behind them in both camera passes.
    this.depth.push((a[0]+c[0])**2+(a[2]+c[2])**2)
  }
  private bar(a:V,b:V,size:number,tone:V){
    const from=new T.Vector3(...a),to=new T.Vector3(...b)
    const travel=to.clone().sub(from).normalize()
    const v=Math.abs(travel.z)<.95?new T.Vector3(0,0,1):new T.Vector3(1,0,0)
    const left=v.cross(travel).normalize(),depth=left.clone().cross(travel).normalize()
    for(const o of [left,depth]){
      const a0=from.clone().addScaledVector(o,-size*.5)
      const b0=to.clone().addScaledVector(o,-size*.5)
      const a1=from.clone().addScaledVector(o,size*.5)
      const b1=to.clone().addScaledVector(o,size*.5)
      this.face(a0.toArray(),b0.toArray(),b1.toArray(),a1.toArray(),tone)
    }
  }
  private box(x:number,y:number,z:number,w:number,h:number,d:number,tone:V,key=0,scale=1) {
    const left=x-w/2,right=x+w/2,near=z+d/2,far=z-d/2
    const top=y+h,l=x-w*scale/2,r=x+w*scale/2,n=z+d*scale/2,f=z-d*scale/2
    this.face([left,y,near],[right,y,near],[r,top,n],[l,top,n],tone,key,w,h,1)
    this.face([left,y,far],[right,y,far],[r,top,f],[l,top,f],tone,key,w,h,.18)
    this.face([left,y,near],[left,y,far],[l,top,f],[l,top,n],tone,key,d,h,.42)
    this.face([right,y,near],[right,y,far],[r,top,f],[r,top,n],tone,key,d,h,.61)
    this.face([l,top,n],[r,top,n],[r,top,f],[l,top,f],key?[.022,.039,.098]:tone)
  }

  private rise(x:number,z:number,w:number,h:number,d:number,key:number,hue:V){
    // Wrap an octagonal curtain wall across the corner. Cap it with a dark
    // service roof: the floodlights are strips, not a glowing slab.
    const corner=Math.min(w,d)*.174,l=x-w*.5,r=x+w*.5,n=z+d*.5,f=z-d*.5
    const points:Pair[]=[[l+corner,n],[r-corner,n],[r,n-corner],[r,f+corner],
      [r-corner,f],[l+corner,f],[l,f+corner],[l,n-corner]]
    const cap:V=[.014,.026,.061]
    for(const [i,[a,b]] of points.entries()){
      const [u,v]=points[(i+1)%8]
      const width=Math.hypot(u-a,v-b)
      const top=h-((i===7||i===1)&&key%2?.011:0)
      const tone=[.97,.778,.62,.37,.27,.344,.486,.647][i]
      this.face([a,-1,b],[u,-1,v],[u,top,v],[a,top,b],hue,key+i%3,width,h+1,tone)
      this.face([a,top,b],[u,top,v],[x,top,z],[x,top,z],cap)
      if(i%2===1)this.bar([a,.2,b],[a,top,b],.052,boost(hue,.15))
      this.bar([a,h,b],[u,h,v],.081,boost(hue,key%3?.76:1.27))
    }
  }
  private plant(x:number,y:number,z:number,w:number,d:number,key:number){
    const slate:V=[.033,.061,.109], navy:V=[.009,.018,.044]
    this.box(x-.123*w,y,z,w*.407,.882,d*.406,slate)
    this.box(x-.123*w,y+.883,z,w*.421,.114,d*.432,navy)
    for(const side of [-1,1]){
      const p=x+.231*w,q=z+side*.156*d
      this.box(p,y,q,w*.15,.386,d*.221,slate)
      for(let j=-1;j<=1;j++)this.box(p,y+.387,q+j*d*.068,w*.133,.026,d*.041,navy)
    }
    if(key%4===1){
      this.bar([x,y,z],[x,y+2.841,z],.057,slate)
      this.box(x,y+2.84,z,.108,.143,.107,red)
    }
  }
  private tower(x:number,z:number,w:number,h:number,d:number,sign:number){
    const r=this.r, hue=inks[Math.floor(r()*inks.length)]
    const key=1+Math.floor(220*r())
    const curved=key%6===2||key%8===3
    if(curved)this.rise(x,z,w,h,d,key,hue)
    else this.box(x,-1,z,w,h+1,d,hue,key)
    const crown=h>33&&r()>.49
    const strip=boost(hue,1.083)
    if(crown&&!curved){
      this.box(x,h-.083,z,w+.072,.142,d+.072,strip)
      this.box(x,h+.062,z,w+.116,.091,d+.116,[.027,.053,.091])
      this.box(x,h+.154,z,w*.852,1.434,d*.825,hue,key+1)
      this.box(x,h+1.59,z,w*.861,.115,d*.836,strip)
      this.box(x,h+1.705,z,w*.873,.093,d*.843,[.011,.026,.075])
      this.plant(x,h+1.799,z,w*.829,d*.8,key)
      if(r()>.44){
        this.bar([x,h+1.62,z],[x,h+6,z],.133,ivory)
        this.box(x,h+6,z,.33,.44,.33,red)
      }
    }else this.plant(x,h,z,w,d,key)
    if(curved)return
    if((key%4)===1){
      for(const a of [-1,1])this.box(x+w*a*.498,1,z+d*.49,.083,h,.117,strip)
    }else if((key%4)===0){
      const side=x+sign*w*.502
      for(let j=0;j<3;j++){
        this.bar([side,h*.3,z+.85*j],[side,h-.2,z+.85*j],.07,boost(hue,.581))
      }
    }
    if(key%6===1){
      for(let j=0;j<6;j++)this.box(x,h*.51+1.83*j,z,w+.078,.107,d+.078,hue)
    }
  }
  private bank(x:number,z:number,scale:number){
    const side=6.6*scale
    // Four prismatic sections, signature triangular peaks and white truss work.
    const squares:Pair[][]=[
      [[-1,1],[0,0],[1,1]],[[1,1],[0,0],[1,-1]],[[1,-1],[0,0],[-1,-1]],[[-1,-1],[0,0],[-1,1]]
    ]
    for(let i=0;i<4;i++){
      const tri=squares[i], top=[48,62,83,72][i]*scale
      const p=(j:number,y:number):V=>[x+tri[j][0]*side,y,z+tri[j][1]*side]
      const peak=top+side*1.34
      for(let j=0;j<3;j++){
        const k=(j+1)%3
        this.face(p(j,0),p(k,0),p(k,k===1?peak:top),p(j,j===1?peak:top),[.23,.49,1.74],54+i,side*1.51,top,.78)
        this.bar(p(j,0),p(j,j===1?peak:top),.164*scale,ice)
        this.bar(p(j,j===1?peak:top),p(k,k===1?peak:top),.181*scale,ice)
      }
      const bands=Math.floor(top/(side*2))
      for(let j=0;j<bands;j++){
        const low=top*j/bands, hi=top*(j+1)/bands
        this.bar(p(0,low),p(2,hi),.192*scale,ice)
        this.bar(p(2,low),p(0,hi),.192*scale,ice)
      }
      if(i===2)for(const s of [-1,1]){
        this.bar([x+.83*s,peak-.5,z],[x+.83*s,peak+7*scale,z],.143,ice)
        this.box(x+.83*s,peak+7*scale,z,.226,.369,.227,red)
      }
    }
  }
  private ifc(x:number,z:number,size:number) {
    const h=92*size
    const count=22
    const anchor=(a:number,y:number,r:number):V=>[x+10*size*r*Math.sin(a),h*y,z+8*size*r*Math.cos(a)]
    for(let i=0;i<count;i++){
      const a=i*TAU/count,b=(i+1)*TAU/count
      this.face(anchor(a,0,1),anchor(b,0,1),anchor(b,.91,.761),anchor(a,.91,.761),[.32,.58,1.62],152,2.86*size,h,.58+.4*Math.cos(a))
      this.bar(anchor(a,0,1),anchor(a,.91,.761),.144,[.11,.46,.98])
      const peak=.967+Math.sin(a*2)**2*.039
      this.bar(anchor(a,.898,.762),anchor(a,peak,.598),.235,ice)
      for(const yy of [.31,.57,.766,.892,.905]){
        this.bar(anchor(a,yy,1.01-yy*.266),anchor(b,yy,1.01-yy*.266),.225,ice)
      }
    }
    this.box(x,h*.88,z,7*size,h*.087,5*size,inks[0],106)
  }
  private spire(x:number,z:number,h:number){
    const w=12
    this.box(x,0,z,w,h-13,w,inks[0],74)
    this.box(x,h-13,z,w,7,w,inks[4],26,.16)
    for(const i of [-1,1])for(const j of [-1,1]){
      this.bar([x+i*6,1,z+j*6],[x+i*6,h-13,z+j*6],.196,ivory)
      this.bar([x+i*6,h-13,z+j*6],[x+i*.85,h-6,z+j*.85],.272,ivory)
    }
    for(let j=0;j<4;j++)this.box(x,h-13.22-j*.936,z,w+.29,.38,w+.29,boost(inks[j+1],1.82))
    this.bar([x,h-6,z],[x,h+7,z],.252,ivory)
    this.box(x,h+7,z,.3,.47,.3,red)
  }
  far(){
    const r=this.r
    for(let lane=0;lane<3;lane++){
      let x=-232
      const z=-213+lane*22
      while(x<232){
        const w=5+r()*13,h=13+r()*(lane===0?72:lane===1?44:18)
        this.tower(x+w/2,z+r()*6,w,Math.abs(x+w*.5)<11?h*.475:h,9+r()*6,-Math.sign(x))
        x+=w+r()*4+.31
      }
    }
    this.ifc(-86,-178,.934)
    this.bank(38,-161,1.036)
    this.spire(95,-171,77)
    this.ifc(148,-174,.835)
    this.spire(-27,-164,70)
    for(let i=-15;i<=15;i++){
      const x=i*14,z=-160-6.5*Math.sin(i*.42)
      this.box(x,-1.37,z,14.06,3.4,12,[.015,.024,.064])
      this.box(x,.85,z+5.996,13.88,.254,.53,boost(inks[(i+21)%7],1.72))
      for(let j=-1;j<=1;j++){
        this.bar([x+4*j,1,z+5],[x+4*j,3.33,z+5],.145,inks[6])
        this.box(x+j*4,3.3,z+5,.49,.38,.45,boost(ivory,3))
      }
    }
    return this
  }
  bankSide(sign:number){
    const r=this.r
    for(let lane=0;lane<3;lane++){
      const x=sign*(108+lane*22)
      let z=-164
      while(z<168){
        const d=6+r()*12,h=9+r()*(lane===2?73:lane===1?40:16)
        this.tower(x+sign*(r()*8+(z+137)*.151),z+d*.5,8+r()*6,h,d,-sign)
        z+=d+.49+2*r()
      }
    }
    for(let i=-13;i<=13;i++){
      const x=sign*(106+Math.sin(i*.38)*5.31+(i*12+137)*.151)
      const z=i*12
      this.box(x,-1,z,17.3,2.44,12.15,[.016,.021,.062])
      this.box(x-sign*8.661,1.2,z,.18,.257,11.94,[.273,.54,.731])
      for(let j=0;j<4;j++)this.box(x-sign*8.69,.685,z+j*3-4.5,.237,.227,2.42,boost(inks[(i+21)%7],2.3))
    }
    if(sign>0){
      this.bank(131,19,.865)
      this.spire(123,-51,73)
    }
    return this
  }
  near(sign:number,block:number){
    const r=this.r
    if(sign>0){
      // The waterfront turns a corner here. The embankment is part of
      // each tower group, so neither half can appear alone over water.
      this.box(39.5,-.82,0,50,1.145,88.02,[.017,.034,.063])
      this.box(64.47,.251,0,.152,.293,88.02,[.032,.088,.162])
    }
    let z=-44
    while(z<41){
      const d=5.1+r()*9
      this.tower(sign*(21+r()*14),z+d*.5,9+r()*3,17+r()*26,d,-sign)
      z+=d+1+r()*2
    }
    for(let i=0;i<5;i++)this.tower(sign*(44+r()*15),i*18-35,11+r()*5,21+r()*46,9+r()*5,-sign)
    if(!block&&sign<0)this.spire(-37,13,68)
    return this
  }
  build(mat:T.ShaderMaterial,across=false){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('hue',new T.Float32BufferAttribute(this.color,3))
    g.setAttribute('code',new T.Float32BufferAttribute(this.keys,1))
    g.setAttribute('orientation',new T.Float32BufferAttribute(this.sides,1))
    // The sides extend hundreds of metres behind the camera. Order
    // the quads once in waterfront strips, then clip the *index range*
    // against each actual lens. One draw, no moving vertex buffers.
    const axis=across?0:2
    const strip=(i:number)=>Math.floor((this.position[i*3+axis]+this.position[(i+2)*3+axis])/36)
    this.faces.sort((a,b)=>strip(b)-strip(a)||this.depth[a/4]-this.depth[b/4])
    const indices:number[]=[],point=new T.Vector3()
    const bands:{box:T.Box3;start:number}[]=[]
    let last=NaN
    for(const i of this.faces){
      const id=strip(i)
      if(last!==id){
        bands.push({box:new T.Box3(),start:indices.length})
        last=id
      }
      const box=bands[bands.length-1].box
      for(let j=i;j<i+4;j++)box.expandByPoint(point.fromArray(this.position,j*3))
      indices.push(i,i+1,i+2,i,i+2,i+3)
    }
    g.setIndex(indices)
    return waterfront(g,mat,bands)
  }
}

// Clip in model space. Using all four corners of every face keeps
// sloping roofs and spans across a boundary intact, including in water.
const projection=new T.Matrix4(),frustum=new T.Frustum()
function waterfront(g:T.BufferGeometry,mat:T.ShaderMaterial,bands:{box:T.Box3;start:number}[]){
  const mesh=new T.Mesh(g,mat)
  const count=g.index!.count
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    frustum.setFromProjectionMatrix(projection)
    let first=0,end=bands.length
    while(first<end&&!frustum.intersectsBox(bands[first].box))first++
    while(end>first&&!frustum.intersectsBox(bands[end-1].box))end--
    const offset=bands[first]?.start??count
    g.setDrawRange(offset,(bands[end]?.start??count)-offset)
  }
  return mesh
}

export class Skyline {
  private material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{time:{value:0}},
    vertexShader:`
      attribute float code,orientation;
      attribute vec3 hue;
      varying vec2 chart;
      varying vec3 emission;
      varying float key;
      varying vec3 world;
      varying float direction;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        chart=uv;emission=hue;key=code;direction=orientation;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:glaze
  })
  private distant:T.Group
  private edges:T.Mesh[][]=[]
  constructor(scene:T.Scene) {
    const m=this.material
    this.distant=new T.Group()
    this.distant.add(new District(678).far().build(m,true))
    for(const sign of [-1,1]){
      this.distant.add(new District(sign*731).bankSide(sign).build(m))
      const row=[]
      for(let i=0;i<3;i++){
        const o=new District(sign*318+i*55).near(sign,i).build(m)
        scene.add(o)
        row.push(o)
      }
      this.edges.push(row)
    }
    // Draw the costly animated tower windows through the gaps between
    // buildings, not through every opaque façade and passing bus. The
    // background sky is last (order 9) in the main and reflected cameras.
    for(const row of this.edges)for(const o of row)o.renderOrder=6
    for(const tower of this.distant.children)tower.renderOrder=7
    this.distant.name='香江之夜'
    scene.add(this.distant)
  }
  update(s:number,time:number,altitude:number){
    this.material.uniforms.time.value=time
    this.distant.position.z=Math.sin(s*.0026)*9
    this.distant.scale.y=.805+span(1.2,35,altitude)*.195
    // Keep rolling towers inland. Start the opposite bank precisely at
    // the mural on each lap: 88 m tower groups do not divide the circuit.
    // Without a local origin the first towers drift out into the harbour.
    const right=(s+264)%lapLength-264
    const leftIndex=Math.floor((s+43)/88),rightIndex=Math.max(-1,Math.floor((right+56)/88))
    for(let j=-1;j<=1;j++){
      const i=leftIndex+j,k=rightIndex+j
      this.edges[0][(i+3)%3].position.z=s-i*88
      const o=this.edges[1][(k+6)%3]
      const start=k*88,end=start+88
      o.position.z=right-start-52
      o.visible=start>=0&&end<=harbourStart&&(end<zoneLength-212||start>zoneLength+55)
    }
  }
}
