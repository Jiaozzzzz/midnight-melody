// Run with npm run check:shop. Simulate a single browser save in memory.
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({
  configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]}
})
const [profile,catalog]=await Promise.all(['profile','market/gifts'].map(name=>
  server.ssrLoadModule('/src/'+name+'.ts'))).finally(()=>server.close())
const {Profile,prices,jadeDeck,roseLook,giftUnlocked,waitingGift}=profile
const {gifts,roseId}=catalog
const price=gifts.find(g=>g.id===roseId).price
let saved,blocked=false
Object.defineProperty(globalThis,'localStorage',{value:{
  getItem:()=>saved,setItem:(_,value)=>{
    if(blocked)throw Error('Storage unavailable')
    saved=value
  }
}})
const total=prices.look[roseLook]+prices.board[jadeDeck]+price
const sealed=p=>{
  assert.equal(giftUnlocked(p.data),false)
  assert.equal(waitingGift(p.data),false)
  assert.equal(p.redeem(roseId),'locked')
  assert.equal(p.wear(roseId),false)
}
const look=['look',roseLook],deck=['board',jadeDeck]

for(const [first,second] of [[look,deck],[deck,look]]){
  saved=null
  let p=new Profile()
  assert.deepEqual([p.data.look,p.data.flight],[0,1])
  assert.deepEqual(p.data.owned,{look:[0],flight:[1],board:[0]})
  for(const key of [look,deck,['flight',0]])assert(!p.select(...key))
  p.data.balance=total-1
  sealed(p)
  assert(p.select(...first))
  p=new Profile()
  sealed(p)
  const wallet=p.data.balance
  blocked=true
  assert(!p.select(...second))
  blocked=false
  assert.equal(p.data.balance,wallet)
  sealed(p)
  assert(p.select(...second))
  assert(giftUnlocked(p.data))
  assert.equal(p.data.balance,price-1)
  assert(!waitingGift(p.data))
  assert.equal(p.redeem(roseId),'short')
  // These two unlocks suffice. Neither a pet nor the currently worn set
  // should affect the gift, and selecting an owned item costs nothing.
  assert(p.select('look',0)&&p.select('board',0))
  p=new Profile()
  assert(giftUnlocked(p.data))
  assert(!p.data.owned.flight.includes(0))
  p.data.balance++
  assert(waitingGift(p.data))
  blocked=true
  assert.equal(p.redeem(roseId),'unsaved')
  blocked=false
  assert.equal(p.data.balance,price)
  assert.deepEqual(p.data.gifts,{})
  assert.equal(p.redeem(roseId),'opened')
  p=new Profile()
  assert.equal(p.data.balance,0)
  assert.equal(p.data.jewel,roseId)
  assert(!waitingGift(p.data))
  assert.equal(p.redeem(roseId),'owned')
  assert(p.wear('')&&p.wear(roseId))
  assert(p.select(...first)&&p.select(...second))
  assert.equal(p.data.balance,0)
}

// The previous trial build marked both looks and mounts as free. Do not
// confuse those defaults with purchases or bill for a signed parcel again.
saved=JSON.stringify({closet:2,balance:prices.flight[0]+prices.look[1],look:1,flight:0,
  owned:{look:[0,1],board:[0,jadeDeck],flight:[0,1]},board:jadeDeck,races:8,
  gifts:{[roseId]:20261217},jewel:roseId})
let p=new Profile()
assert.deepEqual([p.data.look,p.data.flight,p.data.board,p.data.races],[0,1,jadeDeck,8])
assert(!giftUnlocked(p.data))
assert(p.select('flight',0))
p=new Profile()
assert(!giftUnlocked(p.data))
assert.equal(p.data.flight,0)
assert(p.select(...look))
assert(giftUnlocked(p.data))
assert.equal(p.redeem(roseId),'owned')
assert.equal(p.data.gifts[roseId],20261217)
assert.equal(p.data.balance,0)

saved=JSON.stringify({owned:{look:[0,1,2],board:[0]},balance:3})
for(let i=0;i<2;i++){
  p=new Profile()
  assert.equal(p.data.balance,3+380+760)
  assert.deepEqual(p.data.owned,{look:[0],board:[0],flight:[1]})
}
console.log('OK: both purchase orders, balance boundaries, persistence, storage failure, older saves')
