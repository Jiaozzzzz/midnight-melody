import * as T from 'three'
import {canvas,texture,mesh,box,patch,cyl,ring,surface} from './model'
import type {Ctx,Brush} from './model'
import {rect,text} from './signs'
import {random,TAU} from '../math'

// An atlas for the surfaces the player actually runs across. The narrow
// strip is a full 19 m roof, the broad sheets are service panels and grips.
const plating=0x89959f,seal=0x293446,aluminium=0xb6c5cc
function screw(c:Ctx,x:number,y:number,r=4){
  c.beginPath();c.arc(x,y+1,r*1.3,0,TAU);c.fillStyle='#41485b';c.fill()
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle='#d2d4cf';c.fill()
  c.fillStyle='#6a7579';c.fillRect(x-r*.777,y-.704,r*1.55,1.41)
}
function steel(c:Ctx,w:number,h:number,shade:string,top:string,axis='across'){
  const g=c.createLinearGradient(0,0,axis==='across'?w:0,axis==='across'?0:h)
  g.addColorStop(0,shade);g.addColorStop(.033,top);g.addColorStop(.37,shade)
  g.addColorStop(.69,top);g.addColorStop(1,shade)
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const rng=random(249581)
  for(let j=0;j<w*6;j++){
    c.fillStyle=j%2?'#0e24470c':'#fffbe310'
    c.fillRect(w*rng(),(rng()-.38)*h,1,h*(.11+rng()))
  }
}
function rim(c:Ctx,x:number,y:number,w:number,h:number){
  rect(c,x-2,y-2,w+4,h+4,11,'#e2e8e4')
  rect(c,x,y,w,h,9,'#444b52')
  rect(c,x+3,y+3,w-6,h-6,7,'#7b8991')
  for(const dx of [12,w-12])for(const dy of [12,h-12])screw(c,x+dx,y+dy,3.4)
}
function fan(c:Ctx,x:number,y:number,r:number){
  const ring=(radius:number,shade:string,width:number)=>{
    c.beginPath();c.arc(0,0,radius,0,TAU)
    c.strokeStyle=shade;c.lineWidth=width;c.stroke()
  }
  c.save();c.translate(x,y);c.scale(r/100,r/100)
  const dark=c.createRadialGradient(0,0,10,0,0,102)
  dark.addColorStop(0,'#2f4051');dark.addColorStop(1,'#101927')
  c.beginPath();c.arc(0,0,100,0,TAU);c.fillStyle=dark;c.fill()
  const blade=new Path2D('M-6 -11 C-18 -37 -9 -79 27 -88 Q46 -83 59 -65 Q22 -61 9 -11 Z')
  c.fillStyle='#4d606e'
  for(let j=0;j<8;j++){
    c.rotate(TAU/8);c.fill(blade)
    c.strokeStyle='#81929a';c.lineWidth=2.6;c.stroke(blade)
  }
  ring(103,'#d9e0de',6)
  ring(99,'#2f3b4b',6)
  for(let j=14;j<100;j+=8){
    ring(j,'#162436',3.51)
    ring(j-1,'#687c86',1.66)
  }
  for(let j=0;j<8;j++){
    c.rotate(TAU/8)
    rect(c,-1,-100,4,98,2,'#182837')
    rect(c,-2,-100,2,98,2,'#90a1aa')
    screw(c,0,-101,3.5)
  }
  ring(13,'#96a2a8',5)
  c.beginPath();c.arc(0,0,11,0,TAU);c.fillStyle='#3c4a51';c.fill()
  c.restore()
}
function fins(c:Ctx,x:number,y:number,w:number,n:number,dy:number){
  rect(c,x-5,y-6,w+10,n*dy+7,7,'#8d999c')
  for(let j=0;j<n;j++){
    const top=y+j*dy
    rect(c,x,top,w,dy*.582,4,'#263241')
    rect(c,x+1,top+dy*.548,w-2,dy*.229,3,'#cdd9d6')
    rect(c,x,top+dy*.7,w,2,0,'#626960')
  }
}
function hatch(c:Ctx,x:number,y:number,w:number,h:number){
  rim(c,x,y,w,h)
  const k=x+w*.5
  rect(c,k-42,y+17,84,33,3,'#3b424b')
  rect(c,k-35,y+24,70,8,2,'#c3c8c2')
  for(let i=0;i<3;i++)rect(c,k-34,y+36+3*i,47-i*7,1,0,'#bfbfb4')
  c.save()
  c.translate(k,y+h-69)
  c.fillStyle='#f2c563';c.strokeStyle='#253137';c.lineWidth=3.7
  const tag=new Path2D('M0 -26 L28 22 H-28 Z')
  c.fill(tag);c.stroke(tag)
  c.fillStyle='#262d33';c.fill(new Path2D('M-2 -13 L6 -13 L1 -3 H9 L-6 16 L-2 3 H-10 Z'))
  c.restore()
}
function coach(c:Ctx){
  c.save()
  c.beginPath();c.rect(0,0,312,2048);c.clip()
  steel(c,312,2048,'#727e89','#9da9ae')
  for(let i=0;i<18;i++){
    const y=i*116
    rect(c,0,y,312,3,0,'#414e5a')
    rect(c,0,y+3,312,1.5,0,'#ccd4d3')
    for(const x of [11,46,266,301])screw(c,x,y+8,1.85)
  }
  for(const x of [9,299]){
    rect(c,x,0,5,2048,0,'#303b4b')
    rect(c,x+1.7,0,2.29,2048,0,'#dfb067')
    for(let i=0;i<44;i++)rect(c,x-2,i*47,9,12,0,'#a6abad')
  }
  for(const x of [20,31,279,291]){
    rect(c,x-1,0,5,2048,0,'#4b5666')
    rect(c,x,0,3,2048,0,'#d4d6ce')
  }
  for(const y of [74,374,740,1056,1450,1810]){
    rect(c,42,y,228,166,12,'#10192c61')
    rect(c,51,y+11,211,142,7,'#798891')
  }
  for(const [i,y] of [156,1893].entries()){
    rect(c,65,y-39,182,78,6,'#596575')
    text(c,i?'A 1 3 1 4':'A 0 5 2 0',156,y,27,'#c0c7c8',149,700,'Arial')
    for(const x of [72,240])for(const k of [-1,1])screw(c,x,y+k*31,1.99)
  }
  c.restore()
  c.save();c.translate(320,0)
  steel(c,704,1388,'#8d999f','#c4caca','vertical')
  const graphite='#394657'
  for(const x of [7,691]){
    rect(c,x,19,5,1347,0,graphite)
    for(let y=35;y<1359;y+=66)screw(c,x+2,y)
  }
  for(const y of [27,432,763,1086,1362]){
    rect(c,19,y,666,4,0,graphite);rect(c,19,y+4,666,3,0,'#e1e8e2')
    for(const x of [46,655])screw(c,x,y-12)
  }
  for(const x of [178,523]){
    fan(c,x,230,141)
    fan(c,x,921,124)
  }
  for(const x of [53,398])fins(c,x,489,254,11,19)
  for(const x of [54,425])hatch(c,x,1111,225,216)
  fins(c,298,1143,106,10,16)
  c.restore()
  c.save();c.translate(320,1396)
  steel(c,704,652,'#566474','#a3afb5')
  for(const x of [29,401])hatch(c,x,37,273,257)
  for(const x of [46,410])fins(c,x,362,248,12,18)
  rect(c,332,18,40,614,5,'#434e5d')
  rect(c,345,23,12,604,3,'#9ba8a9')
  text(c,'M  •  0 5 2 0',353,318,19,'#e1ddd0',198)
  c.restore()
}
const map=texture(canvas(1024,2048,coach))
map.anisotropy=8
const brushed=new T.MeshStandardMaterial({map,metalness:.291,roughness:.429,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
function plate(parent:T.Group,x:number,y:number,z:number,w:number,d:number,crop:number[]){
  const [l,t,r,b]=crop
  const geo=patch(1,1,(u,v)=>[(u-.5)*w,0,(.5-v)*d,(l+(r-l)*u)/1024,1-(t+(1-v)*(b-t))/2048])
  return mesh(parent,geo,brushed,x,y,z)
}

export function trainRoof(g:T.Group,w:number,h:number,d:number){
  const span=w-.44
  box(g,seal,0,h-.104,0,span+.061,.042,d-.764,.016)
  plate(g,0,h-.079,0,span,d-.834,[2,2,309,2045])
  for(const k of [-1,1]){
    box(g,plating,k*(span*.5+.047),h-.114,0,.086,.099,d-.797,.029)
    box(g,aluminium,k*(span*.5+.025),h-.066,0,.022,.01,d-.84)
    const z=k*5.378
    box(g,seal,0,h-.069,z,1.884,.024,3.917,.011)
    box(g,aluminium,0,h-.039,z,1.802,.068,3.851,.032)
    plate(g,0,h-.002,z,1.755,3.778,[322,2,1021,1386]).rotation.y=k<0?Math.PI:0
    for(const dx of [-.97,.97]){
      box(g,seal,dx,h-.057,k*4.52,.041,.049,8.961,.016)
      for(let i=0;i<7;i++)box(g,aluminium,dx,h-.034,z*.76+(i-3)*1.241,.089,.042,.121)
    }
  }
  for(let j=-1;j<=1;j++){
    box(g,seal,0,h-.061,j*2.134,1.859,.062,1.991,.027)
    plate(g,0,h-.027,j*2.134,1.784,1.913,[322,1398,1021,2045])
  }
}


function approach(){
  const map=texture(canvas(512,2048,c=>{
    steel(c,512,2048,'#35465a','#6e818c')
    const r=random(63174)
    for(let j=0;j<118;j++){
      const y=j*18-4
      for(let i=0;i<26;i++){
        const x=8+i*20+(j%2)*10
        c.save();c.translate(x,y);c.rotate(i%2?.66:-.66)
        rect(c,-3,-6,6,17,3,'#16253889')
        rect(c,-2,-6,3,14,2,'#cfdfd654')
        c.restore()
      }
    }
    for(const x of [16,452]){
      rect(c,x,0,44,2048,0,'#192837')
      for(let j=0;j<38;j++){
        const y=j*55
        c.save();c.translate(x,y)
        c.fillStyle='#df9735';c.fill(new Path2D('M0 0 L44 -22 L44 5 L0 27 Z'));c.restore()
      }
    }
    for(const x of [72,434])for(let i=0;i<22;i++)screw(c,x,i*94+20,4.97)
    for(let i=0;i<12;i++){
      rect(c,76,i*176+56,352,6,1,'#203044')
      rect(c,76,i*176+62,352,3,1,'#c3cbd5')
    }
    for(let j=0;j<3;j++){
      const y=238+634*j
      c.save();c.translate(256,y)
      // Two long tapered chevrons remain legible as the slope foreshortens.
      const blaze=new Path2D('M-126 7 L0 -124 L126 7 L126 85 L0 -42 L-126 85 Z')
      c.fillStyle='#f1b040';c.fill(blaze);c.translate(0,135)
      c.fillStyle='#fff2c3';c.fill(blaze)
      c.restore()
    }
    for(let i=0;i<1823;i++){
      rect(c,12+r()*482,r()*2048,2+r()*13,1+r()*4,0,'#17213736')
    }
  }))
  map.anisotropy=8
  return new T.MeshStandardMaterial({map,roughness:.512,metalness:.226})
}
export function incline(g:T.Group,w:number,d:number){
  const geo=patch(1,1,(u,v)=>[(u-.5)*w,.018,(.5-v)*d])
  mesh(g,geo,approach())
}

export function busRoof(g:T.Group,h:number){
  box(g,seal,0,h+.022,-2.047,1.662,.1,4.21,.044)
  box(g,plating,0,h+.093,-2.047,1.586,.181,4.119,.082,2)
  plate(g,0,h+.189,-2.047,1.432,3.898,[322,2,1021,1386])
  for(const s of [-1,1]){
    box(g,aluminium,s*.984,h+.018,-2.047,.051,.036,5.38)
    box(g,seal,s*.751,h+.033,2.371,.048,.042,2.894)
  }
  box(g,seal,0,h+.026,2.29,1.212,.046,1.116,.019)
  plate(g,0,h+.054,2.29,1.173,1.073,[322,1398,1021,2045])
}

// Broad long highlights belong to the lamps a car passes under, not to a
// baked strip on its paint. The same lacquer is used on moving and parked cars.
const finishes=new Map<string,T.MeshStandardMaterial>()
export function enamel(color:number,roughness=.319,metalness=.274){
  const code=[color,roughness,metalness].join(':')
  const existing=finishes.get(code)
  if(existing)return existing
  const paint=new T.MeshStandardMaterial({color,roughness,metalness})
  paint.userData.unique=true
  paint.onBeforeCompile=shader=>{
    const source='varying vec3 finishWorld; varying vec3 finishPoint;\n'
    shader.vertexShader=source+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      finishWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      finishPoint=position;
    `)
    shader.fragmentShader=source+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 dir=normalize(cameraPosition-finishWorld);
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      vec3 ref=reflect(-dir,n);
      float rim=1.-max(0.,dot(dir,n));
      float rayZ=finishWorld.z+ref.z*(.85+abs(ref.y)*3.2);
      float beam=pow(max(0.,cos(.68*rayZ+ref.y*2.1+finishWorld.x*.51)),8.);
      float floorLine=abs(sin(finishWorld.y*.87+ref.y*1.94));
      float lightBand=1.-smoothstep(.09,.38,floorLine);
      float blue=sin(rayZ*.203+n.x*1.6)*.5+.5;
      vec3 street=mix(vec3(.51,.223,.076),vec3(.109,.378,.69),blue);
      outgoingLight+=street*(.014+beam*.094+lightBand*.129)*(.73+rim)*(.62+.38*n.y);
      outgoingLight+=pow(rim,4.)*vec3(.044,.066,.097);
      outgoingLight*=.979+.02*cos(finishPoint.y*182.)+.014*cos(finishPoint.y*63.);
      #include <opaque_fragment>
    `)
  }
  finishes.set(code,paint)
  return paint
}

// Black flared arches, dark tyres and a recessed hub. Concentric details
// read equally well on parked vehicles and oncoming traffic.
export function wheel(g:T.Group,x:number,y:number,z:number,r:number){
  const s=Math.sign(x),offset=(k:number)=>x+r*s*k
  const tire=0x171820
  const alloy=surface(0xb9c5c9,.312,.281)
  for(const [w,d,i,m] of [[1,.513,0,tire],[.714,.051,.259,0x323246],[.625,.041,.293,alloy],
    [.425,.031,.323,0x394449],[.28,.047,.353,alloy]] as const){
    cyl(g,m,offset(i),y,z,r*w,r*d,18).rotation.z=Math.PI/2
  }
  ring(g,alloy,offset(.323),y,z,.474*r,.027*r,18).rotation.y=Math.PI/2
  const arc=patch(16,1,(u,v)=>{
    const a=Math.PI*u,k=(1.002+v*.117)*r
    return [offset(.217),y+k*Math.sin(a),z+k*Math.cos(a)]
  },s<0)
  mesh(g,arc,0x262836)
}

// Rounded rectangular horizontal sections. A rail car has straight flanks,
// rolled corners, a shoulder and a shallow crown; a taxi can taper front and aft.
export type CoachLevel=[y:number,halfWidth:number,halfLength:number,round:number,offset?:number]
export function body(g:T.Group,m:Brush,profile:CoachLevel[],segments=6){
  const steps=4*(segments+1)
  return mesh(g,patch(steps,profile.length-1,(u,v)=>{
    const [y,w,d,r,z=0]=profile[Math.round(v*(profile.length-1))]
    const i=Math.round(u*steps)%steps
    const quadrant=Math.floor(i/(segments+1)),k=i%(segments+1)
    const a=(quadrant+k/segments)*Math.PI*.5
    const x0=quadrant<2?w-r:r-w
    const z0=quadrant===1||quadrant===2?r-d:d-r
    return [x0+r*Math.sin(a),y,z+z0+r*Math.cos(a)]
  },false,true),m)
}
