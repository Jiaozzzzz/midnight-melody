// The id, not the display order or the sculpture file, lives in the v1 save.
// Leave the next parcel off the shelf until there's something inside it.
export interface Gift {
  id:string
  price:number
  envelope:string
  name:string
  note:readonly string[]
}
export const roseId='blue-rose-ring'
export const gifts:readonly Gift[]=[
  {id:roseId,price:99,envelope:'环线纪念礼',name:'蓝玫瑰之戒',
    note:['维港的钟声响了，','蓝玫瑰在夜色里盛开。']}
]
