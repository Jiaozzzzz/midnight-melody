// npm run check:routes -- 96
// Exercise the actual 120 Hz runner without rendering, browser storage,
// or server sockets. No gameplay test hooks are bundled in the game.
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const count=Number(process.argv[2]??96)
assert(Number.isSafeInteger(count)&&count>0,'Expected a positive course count')
const server=await createServer({
  configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]}
})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const [{Run},{Profile},{shape,speedAt,firstMove,lineFor,zoneAt,lapLength,lessonEnd},{coach}]=await Promise.all([
  load('run'),load('profile'),load('route'),load('guide')
]).finally(()=>server.close())

let stored
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:()=>stored,setItem:(_,json)=>{stored=json}
}})
let last=0
for(let round=0;round<40;round++){
  const dealt=new Set(),stations=new Set()
  for(let i=0;i<6;i++){
    const profile=new Profile()
    assert.equal(profile.data.lastSeed,last)
    const seed=profile.depart()
    const line=lineFor(seed)
    if(last){
      assert.notEqual(line.start,lineFor(last).start)
      assert.notEqual(Math.min(2,firstMove(last)),Math.min(2,firstMove(seed)))
    }
    dealt.add(line.id)
    stations.add(line.start)
    if(i%3===2){
      assert.equal(stations.size,3)
      stations.clear()
    }
    last=seed
  }
  assert.equal(dealt.size,6)
}

const keys=['up','down','left','right','up',null,'up','left','right']
const period=1/120
function ride(seed,service){
  const g=new Run(seed,service)
  g.mode='intro'
  g.cue=e=>{
    if(['stumble','rescue','break','bump'].includes(e))
      assert.fail(`${e} at ${g.distance.toFixed(2)} m, seed ${seed}, ${service}`)
  }
  return g
}
function lesson(seed,delay){
  const g=ride(seed,'learn')
  let pending
  for(let i=0;g.distance<lessonEnd;i++){
    if(i%4===0){
      const hint=coach(g)
      if(!pending&&hint.tip>=0)pending={key:keys[hint.tip],at:g.time+delay}
      if(pending&&g.time>=pending.at){g.action(pending.key);pending=null}
    }
    g.tick(period)
  }
  assert(g.route.signals.filter(s=>s.at>lessonEnd).every(s=>s.at>=lessonEnd+18))
}

function checkClearance(blocks){
  const tail=[-Infinity,-Infinity,-Infinity]
  for(const b of blocks){
    const i=b.lane+1
    assert(b.s>=tail[i]-.0001,`Overlapping traffic: ${b.kind} at ${b.s}`)
    tail[i]=b.s+shape[b.kind].d+(b.approach??0)
  }
}

// Place the centre of a single rail 2 mm after a tick boundary at top
// speed. The following sample is already outside the collider. A clean
// peak must count exactly once; a safe but early pass must not score.
function fastGate(kind,offset){
  const g=ride(1,'live'),at=36000
  g.distance=at;g.mode='play'
  const ticks=(kind==='jump'?45:37)+offset
  const centre=at+speedAt(at)*period*ticks+.002
  g.route.prolong=()=>{}
  g.route.items.length=0
  g.route.blocks=[{kind,section:0,s:centre-shape[kind].d/2,lane:0,broken:false}]
  g.action(kind==='jump'?'up':'down')
  for(let i=0;i<ticks+6;i++)g.tick(period)
  assert.equal(g.beats,offset?0:1,kind+' at full speed')
}

// Zero pickups for the first pass. Then fly both forks with actual items.
// Allow four simulation ticks between commands and vary their timing.
function follow(seed,sky){
  const g=ride(seed,seed%2?'learn':'live')
  g.daily=seed%7
  let last,moveAfter=0,landings=0
  const shift=to=>{
    if(g.time>=moveAfter&&Math.abs(to-g.lane)>.48){
      g.action(to>g.lane?'right':'left')
      moveAfter=g.time+.132
    }
  }
  const report=g.cue
  g.cue=e=>{
    report(e)
    if(e==='endJet'){
      assert.equal(g.skySign,sky)
      assert.equal(g.skyPrizes,++landings)
    }
  }
  for(let i=0;g.distance<3*lapLength;i++){
    if(i%4===0&&g.mode==='play'){
      const s=g.distance,v=g.speed
      if(!sky)g.route.items.length=0
      if(g.sky){
        const coin=g.route.items.find(p=>!p.got&&p.s>s+v*.145&&(p.skyCoin==='trail'||p.skyCoin===sky))
        if(coin)shift(coin.lane)
      }else{
        const sign=g.route.signals.find(a=>a.at>s-.18)
        const t=(sign.at-s)/v,offset=((seed+sign.section)%5-2)*.04
        if(t<.64+offset)shift(sign.lane)
        if(sign!==last&&t+(sign.move==='flight'?3/v:0)<(sign.move==='duck'?.315:.38)+offset){
          if(sign.move==='hop'||sky&&sign.move==='flight')g.action('up')
          if(sign.move==='duck')g.action('down')
          last=sign
        }
      }
    }
    g.tick(period)
    if(i%120===0){
      assert.equal(g.zone,zoneAt(g.distance,lapLength,g.route.circuit))
      checkClearance(g.route.blocks)
      assert(g.route.items.length<512&&g.route.blocks.length<64,'Unbounded course window')
    }
  }
  if(!sky)assert.equal(g.coins+g.skyPrizes+g.bellsFound,0)
  else assert(landings>0)
  return g
}

const prints=new Set(),book=new Set()
let issued
for(const gate of ['jump','slide']){fastGate(gate,0);fastGate(gate,-17)}
lesson(1899485068,.19) // An approaching bus used to touch the last lesson tick.
for(let i=1;i<=count;i++){
  const seed=(Math.imul(i,0x437fcdad)>>>1)+1
  lesson(seed,.05);lesson(seed,.44)
  follow(seed,null)
  const trip=follow(seed,i%4<2?'crown':'rose')
  const opening=ride(seed,'learn').route.blocks.filter(b=>b.s<100)
  prints.add(opening.map(b=>b.kind+b.lane+'@'+b.s.toFixed(3)).join(','))
  const p=new Profile(),id=trip.route.circuit.id
  if(trip.jobPoints)book.add(id)
  const receipt=p.finish(trip)
  const saved=new Profile().data
  assert.equal(saved.lastRide.line,id)
  assert.equal(saved.lastRide.earned,!!trip.jobPoints)
  assert.equal(receipt.issued,!issued&&book.size===6)
  if(receipt.issued){
    assert.equal(saved.nightPass.races,saved.races)
    issued=saved.nightPass
  }
  assert.deepEqual(saved.nightPass,issued??null)
}
if(count>=96)assert(issued,'Not all six challenges were achievable')
assert(prints.size>=count*.9,'First 100 m are repeating')
console.log(`OK: ${count} seeds · ${prints.size} distinct starts · ${2*count} lessons · ${2*count} three-lap runs`)
