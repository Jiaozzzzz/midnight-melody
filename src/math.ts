export const clamp = (v: number, lo=0, hi=1) => Math.min(hi, Math.max(lo, v))
export const mix = (a:number,b:number,f:number) => a + (b-a)*f
export const damp = (a:number,b:number,k:number,dt:number) => mix(a,b,1-Math.exp(-k*dt))
export function smooth(f:number) {
  f=clamp(f)
  return f*f*(3-2*f)
}
export const span = (a:number,b:number,x:number) => smooth((x-a)/(b-a))
export const TAU=Math.PI*2
export function random(seed:number) {
  let n=seed|0
  return () => {
    n = (Math.imul(n,1664525) + 1013904223) | 0
    return (n>>>0) / 4294967296
  }
}
