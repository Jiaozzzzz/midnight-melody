import {Path} from 'three'

// Draw the shells in their fully open pose. Sample by arc length so the
// bends in a petal sparkle as evenly as the straight sides of the crown.
export function insignia(symbol:'rose'|'crown'){
  const stars:{x:number,y:number,ink:number}[]=[]
  function trail(ink:number,path:Path,interval=.034){
    const n=Math.ceil(path.getLength()/interval)
    for(const {x,y} of path.getSpacedPoints(n))stars.push({x,y,ink})
  }
  function flare(x:number,y:number,ink:number){
    trail(ink,new Path().moveTo(x-.102,y).lineTo(x+.102,y))
    trail(ink,new Path().moveTo(x,y-.146).lineTo(x,y+.146))
  }
  if(symbol==='crown'){
    const white=0xffeb9c,gold=0xffae32
    trail(gold,new Path().moveTo(-.71,-.4).lineTo(-.99,.49)
      .quadraticCurveTo(-.412,-.08,-.297,.155).lineTo(0,.706)
      .lineTo(.297,.155).quadraticCurveTo(.412,-.08,.99,.49).lineTo(.71,-.4)
      .quadraticCurveTo(0,-.594,-.71,-.4))
    trail(white,new Path().moveTo(-.709,-.55).quadraticCurveTo(0,-.771,.709,-.55))
    for(const side of [-1,1])flare(side*1.023,.58,white)
    flare(0,.842,white)
    trail(0xff427a,new Path().moveTo(0,-.298)
      .bezierCurveTo(-.382,-.059,-.116,.128,0,-.02)
      .bezierCurveTo(.116,.128,.382,-.059,0,-.298),.026)
  }else{
    const cyan=0x18b4ff,blue=0x345eff,edge=0x589fff
    trail(blue,new Path().moveTo(.012,-.716)
      .bezierCurveTo(-.519,-.769,-.991,-.275,-.862,.163)
      .quadraticCurveTo(-.795,.38,-.637,.39)
      .bezierCurveTo(-.611,.722,-.323,.93,.001,.788)
      .bezierCurveTo(.337,.95,.634,.682,.65,.47)
      .bezierCurveTo(1.02,.37,.979,-.256,.583,-.401))
    trail(cyan,new Path().moveTo(-.851,.229)
      .bezierCurveTo(-.669,-.175,-.159,.056,.203,-.342)
      .quadraticCurveTo(.292,-.439,.276,-.63))
    trail(edge,new Path().moveTo(.676,.462)
      .bezierCurveTo(.528,-.192,-.43,-.008,-.408,-.58))
    trail(cyan,new Path().moveTo(-.641,.377)
      .bezierCurveTo(-.545,.049,-.305,.004,-.108,-.109))
    trail(blue,new Path().moveTo(.854,.244)
      .bezierCurveTo(.945,-.275,.343,-.092,.154,-.32))
    trail(cyan,new Path().moveTo(.673,-.338)
      .quadraticCurveTo(.548,-.734,.023,-.716))
    trail(edge,new Path().moveTo(-.44,.128)
      .bezierCurveTo(-.545,.672,.322,.727,.405,.238))
    trail(cyan,new Path().moveTo(-.246,.085)
      .bezierCurveTo(-.334,.43,.326,.525,.188,.249)
      .quadraticCurveTo(.119,.113,-.054,.237),.028)
    trail(0x37efac,new Path().moveTo(-.125,-.739)
      .quadraticCurveTo(-.493,-.99,-.986,-.568)
      .quadraticCurveTo(-.619,-.573,-.461,-.643))
    trail(0x39cdc1,new Path().moveTo(.279,-.694)
      .quadraticCurveTo(.806,-.985,.993,-.445)
      .quadraticCurveTo(.72,-.479,.524,-.586))
  }
  return stars
}
