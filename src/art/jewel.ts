import * as T from 'three'

// Joint space, not screen space. The two hand meshes have different
// knuckles. Their fourth fingers run along +X, slightly towards -Z.
// The GLB bore runs along Z and is centred on the object's origin.
export function ringSeat(denim:boolean){
  const seat=new T.Group()
  seat.name='MelodyRing'
  if(denim){
    seat.position.set(.0156,.0025,-.017)
    seat.rotation.set(-.096,-1.401,-.281,'YXZ')
    seat.scale.setScalar(.0121)
  }else{
    seat.position.set(.016,.0026,-.013)
    seat.rotation.set(-.108,-1.539,-.198,'YXZ')
    seat.scale.setScalar(.0118)
  }
  return seat
}
