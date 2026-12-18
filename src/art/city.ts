import * as T from 'three'
import {random} from '../math'
import {crossings,markerAt,terraces} from './landmarks'
import {lastFerry} from './districtArt'
import {lineFor,lapLength,zoneAt,blocksPerZone,blockLength as segment} from '../circuit'
import {box,cyl,glow,group,line} from './model'
import {bakeStreet,bakeRow,streetInstance,streetTime} from './streetBatch'
import {makeShopSigns,makeWindows,windowReady} from './shopfront'
import {Ledger,Shopline} from './shopline'
import {frontageRoll,hasSignal,streetNumber,streetTile,wrap} from './addresses'
import {Atlas} from './signs'
import {halo} from './halation'
import {banyan} from './banyan'
import {lanternAt,nightMarket,stallAt} from './market'
import {makeEstate,rooftop,disc,awning,sidewalk,promenade} from './fixtures'

const steel=0x283342,rail=0x586260,frame=0x161c24
const bulb=glow(0xfff6ba,4.2), hot=glow(0xfa2748,2.5)
const tube=glow(0x50f7c4,2)
const peach=glow(0xffd69c,1.53),white=glow(0xdae6de,1.14)
// The trolley wire is thin even at rooftop height. Fade the last few
// metres approaching the lens instead of letting it slice across the hero.
const wire=new T.MeshBasicMaterial({color:0x172131,transparent:true,depthWrite:false,opacity:.892})
wire.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    diffuseColor.a*=smoothstep(3.43,11.,1./gl_FragCoord.w);
    #include <opaque_fragment>
  `)
}
function roadLamp(g:T.Group,x:number,z:number) {
  const s=Math.sign(x)
  cyl(g,steel,x,3.196,z,.055,6.4,8,.102)
  cyl(g,rail,x,.427,z,.133,.85,8,.163)
  line(g,rail,[[x,5.944,z],[x,6.41,z],[x-s*.37,6.71,z],[x-s*1.55,6.753,z]],.056,9,5)
  box(g,steel,x-s*1.51,6.73,z,.837,.177,.367,.049)
  box(g,bulb,x-s*1.51,6.627,z,.709,.067,.306)
  halo(g,x-s*1.51,6.573,z,0xffdda6,1.819,.5,1.523)
}
function trafficSignal(g:T.Group,print:Shopline,x:number,z:number,go:boolean,style:number,signed:boolean) {
  const s=Math.sign(x)
  cyl(g,steel,x,1.915,z,.083,3.83,8)
  box(g,frame,x,3.37,z,.576,1.589,.591,.077)
  for(let i=0;i<3;i++){
    const on=i===(go?0:2)
    if(on)halo(g,x,2.898+i*.468,z+.354,go?0x2ce5ac:0xff2633,1.611,.78)
    cyl(g,on?(go?tube:hot):0x232738,x,2.898+i*.468,z+.31,.183,.042,10).rotation.x=Math.PI/2
    box(g,frame,x,3.128+i*.468,z+.38,.363,.041,.226)
  }
  if(!signed)return
  box(g,frame,x+s*.888,2.316,z,1.993,.552,.111)
  for(const k of [-1,1])print.picture(block=>'road'+(style*12+streetNumber(block)),x+s*.888,2.313,z+k*.059,1.927,.513,k===1?0:Math.PI)
}
const fittings=['planter','cabinet','postbox','rack','bollards'] as const

// Fit-out belongs to the building. Art and lettering belong to an
// address on the whole line and are filled only as its block enters view.
function frontage(g:T.Group,top:T.Group,print:Shopline,win:Atlas,a:Atlas,tile:number,slot:number,x:number,z:number,style:number){
  const sign=Math.sign(x),market=style===1
  const roll=frontageRoll(tile,slot)
  const shut=roll===5
  const blade=roll===0,wide=roll===1&&tile!==1&&tile!==4
  const secondary=blade||wide
  const face=-sign*Math.PI/2
  const id=tile*6+slot
  const seed=random(id*173+roll*735+style*309)
  const idx=(roll+style*3+tile+slot)%4
  const wall=[0x31403f,0x444344,0x504239,0x2d3f49][idx]
  const h=15+seed()*12+2.05*Math.cos(slot*3.79)
  const roof=new T.Vector3(x+sign*2.96,h,z)
  box(g,wall,x+sign*3.03,h/2,z,6,h,7.968)
  const advert=tile===0&&slot===1||tile===3&&slot===5||tile===5&&slot===2
  rooftop(top,a,print,x,h,z,id,advert)
  for(const k of [-1,1])win.stamp(g,'flats'+((idx+1)%4),x+sign*3.03,h*.5+2.687,z+k*3.986,5.756,h-5.713,k>0?0:Math.PI)
  win.stamp(g,'flats'+idx,x,h*.5+2.13,z,7.939,h-4.12,face)
  // The pavement level is continuous. Lintels, shop widths and upper
  // storeys vary independently, as do the narrow residential entrances.
  const lobby=roll===0||roll===4
  const side=(slot+tile)%2?-1:1
  const spare=lobby?1.74+seed()*.631:0
  const width=7.831-spare
  const height=(shut?2.577:2.695)+seed()*.622
  const bay=z+side*spare*.5
  const jamb=z-side*width*.5
  if(lobby){
    win.stamp(g,'lobby'+(slot+tile)%3,x-sign*.069,2.411,jamb,spare,4.64,face)
    print.picture(block=>'flat'+(wrap(block,12)*2+(roll===0?0:1)),x-sign*.08,4.364,jamb,spare*.855,.485,face)
    box(g,wall,x-sign*.231,2.307,jamb+side*spare*.5,.446,4.59,.157)
    box(g,rail,x-sign*.17,.162,jamb,.542,.121,spare)
    box(g,white,x-sign*.191,3.994,jamb,.162,.066,1.083)
  }
  print.window(roll,x-sign*.023,.117+height*.5,bay,width,height,face)
  if(!shut){
    const bars=[[-.39,.215],[-.29,0,.297],[-.354,.132,.315],[-.218,.218]][idx]
    for(const dz of bars)
      box(g,steel,x-sign*.082,.12+height*.5,bay+width*dz,.129,height,.069)
    const lamp=slot%3===1?white:peach
    for(const dz of [-.26,.25])
      box(g,lamp,x-sign*.442,height+.119,bay+width*dz,.102,.036,width*(slot%3===0?.38:.244))
  }
  const lintel=height+.229
  const depth=[.532,.784,1.263,.496][slot%4]
  box(g,frame,x-sign*depth*.462,lintel,bay,depth,.186,width)
  if(slot%4===2)box(g,rail,x-sign*depth*.954,lintel,bay,.086,.112,width)
  const panelW=width*(shut?.732:secondary?.918:.908+.078*seed())
  const boardH=Math.min(4.89-lintel,secondary?.675+seed()*.327:.836+seed()*.742)
  const y=lintel+.085+boardH*.5
  box(g,wall,x-sign*.069,(lintel+4.88)*.5,bay,.196,4.88-lintel,width)
  box(g,frame,x-sign*.181,y,bay,.157,boardH+.062,panelW+.077)
  print.board(secondary?'f':'h',roll,x-sign*.273,y,bay,panelW,boardH,face)
  const cap=4.82-y-boardH*.5
  if(cap>.262&&secondary){
    for(let i=0;i<4;i++)
      box(g,i%2===0?steel:frame,x-sign*.231,4.806-cap*(i+.42)*.249,bay,.125,.094,panelW*.994)
  }
  box(g,steel,x-sign*.226,4.867,z,.754,.17,7.836)
  if(slot%3===2){
    for(const dz of [-.325,.325]){
      const lamp=bay+dz*panelW
      line(g,frame,[[x-sign*.22,y+boardH*.481,lamp],[x-sign*.726,y+boardH*.55,lamp]],.032,1,4)
      box(g,steel,x-sign*.741,y+boardH*.564,lamp,.268,.101,.417).rotation.z=sign*.401
      box(g,white,x-sign*.723,y+boardH*.519,lamp,.186,.034,.296).rotation.z=sign*.392
    }
  }
  for(const k of [-1,1]){
    box(g,wall,x-sign*.187,1.507,z+k*3.881,.468,2.95,.229)
    box(g,steel,x-sign*.071,12.11,z+k*3.883,.141,15.1,.093)
  }
  for(let k=0;k<4;k++) {
    const y=5.17+k*2.662
    box(g,wall,x-sign*.16,y,z,.66,.16,7.89)
    if((k+id)%2) {
      const dz=(seed()-.5)*6
      box(g,0x938880,x-sign*.22,y+.458,z+dz,.518,.705,1.047)
      box(g,steel,x-sign*.487,y+.461,z+dz,.019,.509,.842)
      for(let j=0;j<4;j++)box(g,rail,x-sign*.507,y+.265+j*.117,z+dz,.025,.023,.849)
    }
  }
  if(!market){
    // Only one poster site per block. In the last district it moves
    // across the road into the light boxes on the promenade.
    const prop=roll===5?(style===0?(tile%2?'poster':'drinks'):'planter'):fittings[roll]
    sidewalk(g,a,print,x,z-2.092,prop)
    if(roll===3)awning(g,x,bay,tile,width,height)
    if(roll===2&&tile%2===1)awning(g,x,bay,6+(tile-1)/2,width,height)
  }
  if(roll===2&&tile!==3&&tile!==5)disc(g,print,x,5.853,z+2.154,roll)
  if(!secondary)return roof
  const emphasis=blade&&(tile===0||tile===4)
  const w=wide?3.391+seed()*.83:emphasis?1.074+seed()*.311:.916+seed()*.21
  const bladeH=wide?1.009:w*3.733
  const signX=x-sign*(w/2+(wide?.252:.893+seed()*1.248))
  const signY=5.341+bladeH*.488+seed()*1.456
  const signZ=z+seed()*4-1.882
  for(const k of [-1,1]){
    box(g,steel,(x+signX)/2,signY+k*bladeH*.376,signZ,Math.abs(signX-x),.088,.099)
    line(g,steel,[[x,signY+bladeH*.5+1.261,signZ+k*.711],
      [signX-sign*.33*w,signY+bladeH*.401,signZ+k*.09]],.016,1,4)
  }
  box(g,frame,signX,signY,signZ,w+.105,bladeH+.103,.276)
  if(emphasis)halo(g,signX,signY,signZ,0xffb465,w*1.219,.072,bladeH*.73)
  for(const s of [-1,1]){
    print.board(wide?'h':'v',roll,signX,signY,signZ+s*.146,w,bladeH,s>0?0:Math.PI)
    if(emphasis)box(g,peach,signX+s*(w*.5+.053),signY,signZ,.017,bladeH,.046)
  }
  return roof
}

function block(neon:Atlas,win:Atlas,a:Atlas,style:number,id:number){
  const g=new T.Group(),r=random(317*style+id*862)
  const print=new Shopline(neon,a),roofs:T.Vector3[]=[]
  const overhead=group(g,0,3.62,0)
  overhead.name='Overhead'
  const top=group(g)
  top.name='Rooftops'
  const market=style===1,harbour=style===2
  for(const s of [-1,1]){
    const open=harbour&&s===1
    box(g,open?0x26324b:0x45506c,s*(open?7.023:8.636),-.102,0,open?3.989:7.216,.411,segment)
    for(let i=0;i<20;i++)box(g,i%4?0x656479:0x7d7c87,s*5.125,.065,(i-9.5)*1.2,.271,.215,1.186)
    for(let i=0;i<3;i++) {
      const zz=(i-1)*8
      const slot=i+(s>0?3:0)
      if(!open)roofs[slot]=frontage(g,top,print,win,a,id,slot,s*(market?10.31:8.741+r()*.721),zz,style)
      else promenade(g,a,print,zz,(i+id)%3)
      const stall=market?stallAt(id,slot):-1
      if(stall!==-1)nightMarket(g,print,s*7.516,zz+s*1.214,stall,id)
      const row=(id*3+19-i)%18
      const tree=market?stall===-1&&row%3===2:
        open?[1,5,13].includes(row):s>0?[0,4,12,15].includes(row):[2,6,10,14,16].includes(row)
      if(tree)banyan(g,a,s*(open?6.82:6.044),zz-1.179,slot+style*31)
      if(market&&stall===-1&&!tree){
        // Only hang lanterns in clear bays, never through a canvas roof.
        const x=s*7.287
        for(const j of [-1,1]){
          const dz=zz+j*.496
          line(g,steel,[[s*10.19,3.194,dz],[x,3.137,dz],[x,3.018,dz]],.028,3,4)
          lanternAt(g,x,2.722,dz)
        }
      }
      const x=s*(open?8.776:5.414)
      if(i!==1||open){
        for(let k=0;k<6;k++)cyl(g,rail,x,.647,zz-3.894+k*1.5,.047,1.098,6)
        box(g,rail,x,1.165,zz,.096,.099,7.997)
        box(g,steel,x,.373,zz,.081,.063,7.885)
        if(open&&i===2)box(g,white,x,.952,zz,.043,.031,2.711)
      }
    }
    roadLamp(g,s*5.471,s*5.114)
    if(hasSignal(id))trafficSignal(g,print,s*5.358,-s*2.571,s>0,style,(s>0)===(id===2))
    if(style===0) {
      // Tram catenary with a small amount of sag.
      if(s===1)for(let i=0;i<2;i++){
        const z=-9+i*12
        line(overhead,wire,[[-9.6,5.247,z],[0,4.258,z],[9.6,5.247,z]],.022,12,4)
        for(const x of [-3.05,0,3.05]){
          const lift=x?.198:.119
          cyl(overhead,wire,x,4.041+lift,z,.024,lift*2,5)
          if(!i)box(overhead,wire,x,4.067,0,.029,.026,segment)
        }
      }
    }
  }
  if(market&&id%3!==1){
    const z=id%3===2?-3:3
    line(overhead,steel,[[-9.6,7.742,z],[0,6.513,z],[9.6,7.742,z]],.023,8,4)
    for(let j=-4;j<=4;j++){
      const x=j*1.79,y=6.182+j*j*.041
      lanternAt(overhead,x,y,z,j%2===0)
    }
  }
  bakeStreet(overhead)
  bakeStreet(top)
  bakeRow(g)
  return {g,print,roofs}
}

export class City {
  readonly ready:Promise<void>
  private crossings=crossings()
  private patterns:T.Group[][]=[]
  private plans:Shopline[][]=[]
  private ledger!:Ledger
  private sky=false
  private seed=0
  private instances=new Map<T.Group,T.Group[]>()
  // Detached rows and landmarks are ready to return. Only allocate a
  // second instance if the same kit is actually visible twice.
  private take(model:T.Group){
    let copies=this.instances.get(model)
    if(!copies)this.instances.set(model,copies=[])
    for(const copy of copies)if(!copy.parent)return copy
    const copy=streetInstance(model)
    copies.push(copy)
    return copy
  }
  private pool:{
    root:T.Group;index:number;line?:Shopline;bridge?:T.Object3D;span?:T.Object3D;roof?:T.Object3D
    marker?:T.Group;fish?:T.Object3D;carp?:T.Object3D;reflect?:boolean
  }[]=[]
  constructor(scene:T.Scene) {
    this.ready=this.build(scene)
  }
  prime(stage:T.Group){
    // Only the moving lanterns and the lighthouse have a shader variant
    // not represented in the ordinary row of shops. Borrow the templates.
    stage.add(this.crossings.beacon,this.crossings.river)
  }
  private async build(scene:T.Scene){
    const neon=makeShopSigns(),win=makeWindows()
    await new Promise(requestAnimationFrame)
    const estate=makeEstate()
    for(let i=0;i<3;i++){
      await new Promise(requestAnimationFrame)
      const row=Array.from({length:6},(_,k)=>block(neon,win,estate,i,k))
      this.patterns.push(row.map(b=>b.g))
      this.plans.push(row.map(b=>b.print))
      for(const t of terraces)if(t.zone===i)
        this.crossings[t.id].position.copy(row[streetTile(t.block,i)].roofs[t.slot])
    }
    for(let j=0;j<13;j++){
      const root=group(scene)
      root.visible=false
      this.pool.push({root,index:NaN})
    }
    this.ledger=new Ledger(scene,neon,estate,this.plans.flat(),this.pool.length)
    const film=await windowReady
    lastFerry(win,film)
    win.stamp(this.crossings.mural,'ferryFilm',0,2.991,.063,5.384,4.877)
    win.stamp(this.crossings.screen,'ferryFilm',-1.384,5.823,.168,5.193,5.322)
    win.stamp(this.crossings.screen,'ferryTitle',2.715,5.823,.168,2.74,5.322)
  }
  update(distance:number,menu:boolean,altitude:number,time=0,seed=0){
    streetTime.value=time
    const middle=Math.floor(distance/segment)
    let dirty=this.sky!==(altitude>7)
    this.sky=altitude>7
    const line=lineFor(seed)
    if(seed!==this.seed){
      // Release the whole forward set before taking new instances, not
      // one slot at a time. Keep the background of the camera turn intact.
      for(const slot of this.pool)if(slot.index>=0){
        slot.marker?.removeFromParent()
        slot.marker=undefined
        slot.root.clear()
        slot.index=NaN
      }
      this.seed=seed
      dirty=true
    }
    for(let i=middle-6;i<=middle+6;i++){
      const slot=this.pool[(i%13+13)%13]
      const z=distance-(i+.5)*segment
      // At full stride even the phone camera trails by less than 9 m.
      // Discard a whole block after its last bay clears that camera, not
      // while the introductory orbit can still look behind the player.
      const visible=(menu||z<segment)&&(Math.abs(z)<123||altitude>11)
      if(slot.root.visible!==visible)dirty=true
      if(slot.root.visible&&(!visible||slot.index!==i)){
        // An outdoor screen is a child of the roof, not of the slot.
        slot.marker?.removeFromParent()
        slot.marker=undefined
        slot.root.clear()
        slot.index=NaN
      }
      slot.root.visible=visible
      if(!visible)continue
      if(slot.index!==i){
        dirty=true
        slot.index=i
        slot.reflect=undefined
        const zone=zoneAt(i*segment,lapLength,line)
        const tile=streetTile(i,zone,seed)
        slot.line=this.plans[zone][tile]
        const current=this.take(this.patterns[zone][tile])
        slot.roof=current.getObjectByName('Rooftops')
        slot.bridge=current.getObjectByName('Overhead')
        slot.root.add(current)
        // Place structures by distance within each district so the portal
        // arrives after the descent, not in a fixed three-block loop.
        const block=i%blocksPerZone
        const marker=i>0&&block===0&&zoneAt((i-1)*segment,lapLength,line)===2?'mural':markerAt(zone,block)
        slot.span=slot.fish=slot.carp=undefined
        if(marker){
          const frame=slot.marker=this.take(this.crossings[marker])
          slot.span=frame.getObjectByName('Span')
          if(marker==='river'){
            slot.fish=frame.getObjectByName('Goldfish')
            slot.carp=frame.getObjectByName('Koi')
          }
          if(frame.name==='Terrace')slot.roof!.add(frame)
          else slot.root.add(frame)
        }
      }
      // A wet road only resolves the adjacent shopfronts. Keep the far
      // windows in the main camera without submitting them a second time.
      const reflect=altitude<17&&Math.abs(z)<58
      if(slot.reflect!==reflect){
        slot.root.traverse(o=>{if(o instanceof T.Mesh)o.layers.set(reflect?0:1)})
        dirty=true
        slot.reflect=reflect
      }
      slot.roof!.visible=this.sky
      // Moving above an arcade or landing just beyond it must never put the camera inside its deck.
      slot.bridge!.visible=!(slot.span&&zoneAt(i*segment,lapLength,line)===1)&&!(altitude>5.85&&altitude<11.4&&Math.abs(z)<15)
      if(slot.span)slot.span.visible=!(altitude>5.75&&altitude<13.54&&Math.abs(z)<10)
      if(slot.fish&&slot.carp){
        slot.fish.rotation.z=.072*Math.sin(time*1.78)
        slot.carp.rotation.z=-.068*Math.sin(time*1.61+1.12)
      }
      slot.root.position.z=z
    }
    this.ledger.update(distance,dirty,this.pool,this.sky,((seed>>>12)%1000)*blocksPerZone)
  }
}
