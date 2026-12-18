import * as T from 'three'
import type {Atlas} from './signs'
import {line,box,cyl,lock} from './model'
import {random,TAU} from '../math'

// Silhouette cards for a spray of leaves, not a billboard of a whole tree.
// Five layers of colours let the warm edge of each cluster catch a lamp.
export function paintFoliage(atlas:Atlas){
  for(let i=0;i<2;i++)atlas.add('bough'+i,400,400,c=>{
    const r=random(19941+i*553)
    const tones=i?['#0b2124','#11312c','#19453c','#386347','#6f8444']:
                  ['#091922','#0b292d','#113b36','#255740','#518049']
    const fans=Array.from({length:34},(_,j)=>{
      const angle=j*2.398,d=Math.sqrt(j/34)*(.76+.24*r())
      return {x:198+Math.cos(angle)*d*155,y:207+Math.sin(angle)*d*135,s:.82+r()*.38}
    }).sort((a,b)=>a.y-b.y)
    const leaf=new Path2D('M-12 0 Q-3 -11 15 -1 Q3 9 -12 0')
    for(const p of fans){
      // The dark interior is broken by leaf-sized holes at each extremity.
      for(let j=0;j<59;j++){
        const dir=TAU*r(),rad=Math.sqrt(r())*51*p.s
        const x=p.x+Math.sin(dir)*rad,y=p.y+Math.cos(dir)*rad*.73
        const value=(p.y-y)*.041+(.5-p.y/400)*1.1+1.41+r()*1.27
        const tone=Math.min(4,Math.max(0,Math.floor(value)))
        c.save();c.translate(x,y);c.rotate(-dir+(r()-.5)*1.38)
        const size=p.s*(.53+.54*r());c.scale(size,size)
        c.fillStyle=tones[tone];c.fill(leaf)
        if(tone>=3&&j%3===1){
          c.strokeStyle=i?'#ddb9669c':'#81afa57a';c.lineWidth=1.8
          c.beginPath();c.moveTo(-9,0);c.quadraticCurveTo(-3,-7,12,-1);c.stroke()
        }
        c.restore()
      }
    }
  })
}

export function planter(g:T.Group,a:Atlas,x:number,z:number){
  box(g,0x565968,x,.355,z,.749,.466,2.117,.044)
  box(g,0xcd9872,x,.565,z,.813,.096,2.191)
  box(g,0x1e2425,x,.619,z,.692,.051,2.042)
  for(let j=0;j<6;j++){
    const zz=z+j*.326-.855
    const xx=x+.122*Math.cos(j*7.63)
    a.stamp(g,'bough'+(j%2),xx,.709+Math.sin(j*3.8)*.092,zz,.853,.721,j*1.83)
    a.stamp(g,'bough1',xx,.768,zz,.764,.599,j*1.83+1.46).rotation.x=.39
  }
}

export function banyan(g:T.Group,a:Atlas,x:number,z:number,id:number){
  const sign=Math.sign(x), r=random(id*67871+45708)
  const h=3.27+r()*.87
  // Grate and flared roots at pavement level.
  const bark=0x493b34,twig=0x342f2b
  box(g,0x242934,x,.114,z,.942,.051,1.231)
  for(let j=0;j<7;j++)box(g,0x505360,x,.142,z+(j-3)*.163,.856,.024,.073)
  cyl(g,bark,x,.396,z,.154,.51,8,.306)
  lock(g,bark,[[x,.17,z,.198],[x+.079,.874,z-.056,.146],
    [x-.065,1.988,z+.105,.109],[x+.121,h*.71,z+.216,.085],[x-.071,h,z-.195,.029]],[1,0,0],7,8)
  for(let j=0;j<7;j++){
    const t=j*2.398+id,q=.66+r()*.51
    const u=Math.sin(t)*q,v=Math.cos(t)*q
    const px=x+u*.76,py=h+(j%3)*.321+r()*.29,pz=z+v*1.31
    lock(g,j%2?bark:twig,[[x-.041,1.71+j*.14,z+.117,.09-j*.005],
      [x+u*.32,py-.875,z+v*.58,.055],[px,py-.259,pz,.021]],[1,0,0],5,4)
    if(j%2===0)line(g,twig,[[x+u*.32,py-.865,z+v*.58],[px-u,py-.143,z+v*1.165]],.032,1,4)
    const width=1.815+.591*r(),height=1.33+.547*r()
    for(let i=0;i<2;i++){
      const spray=a.stamp(g,'bough'+((j+i+id)%3===0?1:0),px,py+.15*i,pz,width,height,t+i*1.53)
      spray.rotation.order='YXZ'
      spray.rotation.x=i?-.447:.14
      spray.rotation.z=r()*.66-.333
    }
  }
  // Aerial roots separate the low branches from the dark windows.
  for(let j=0;j<5;j++){
    const px=x-sign*(.485+.42*r()),pz=z+.691+r()*.47
    line(g,twig,[[px,h-.035,pz],[px+.026*r(),h-.583-.639*r(),pz-.05]],.011,1,3)
  }
}
