import {clamp,random,TAU} from '../math'

// Original instrument samples. Notes reuse these buffers at different playback
// rates so a busy bar never has to build a separate synth graph per voice.
const hz=32000
const sin=Math.sin,exp=Math.exp
function sample(duration:number,fn:(t:number,noise:number,high:number)=>number,seed=135){
  const length=Math.round(duration*hz)
  const b=new AudioBuffer({numberOfChannels:1,sampleRate:hz,length})
  const data=b.getChannelData(0)
  const r=random(seed)
  let prev=0
  for(let i=0;i<length;i++){
    const noise=r()*2-1
    data[i]=fn(i/hz,noise,(noise-prev)*.5)*clamp((length-i)/(hz*.016))
    prev=noise
  }
  return b
}
const middle=261.625565*TAU
export function instruments(){
  return {
    kick:sample(.47,(t,n,h)=>{
      const p=TAU*(47.6*t+2.488*(1-exp(-t*45)))
      return Math.tanh(1.43*sin(p)*exp(-t*8.71)+.21*h*exp(-t*255))
    }),
    // A damped membrane with a felt beater. The low note falls to F#;
    // the 2nd and 3rd partials carry the weight on a phone speaker.
    felt:sample(.576,(t,n)=>{
      const p=TAU*(46.249*t+2.54*(1-exp(-t*34))+.316*(1-exp(-t*285)))
      const body=.852*sin(p)+(.479*sin(2*p+.189)+.311*sin(3.014*p+.34))*exp(-t*5.91)
      const tap=.38*sin(1881*t+1.38*sin(p))+.263*n
      return Math.tanh(1.441*body+.92*tap*exp(-t*62))*exp(-t*6.589)
    },631),
    // Resonant knock of the folded rail. Two small joints rattle in
    // sympathy after the first contact, rather than another snare.
    rail:sample(.289,(t,n,h)=>{
      const a=t*TAU
      const beam=.484*sin(a*341+.32)+.344*sin(a*493.5)+.173*sin(a*947)
      const hinge=.292*sin(a*1321)+.19*sin(a*1783.1)+.138*sin(a*2616)
      const rattle=t<.017?exp(-t*78):t<.044?.685*exp((.017-t)*163):.47*exp((.044-t)*106)
      return beam*exp(-t*24.1)+(hinge+.274*n+.137*h)*rattle
    },146),
    // Rubber mallet on a small hollow key. More body and much less
    // metallic ring than the tram or a coin. Shares one sample per note.
    mallet:sample(1.247,(t,n)=>{
      const p=2*middle*t+.164*(1-exp(-t*143))
      const wood=.675*sin(p)+.084*sin(p*1.995)
      const tip=.244*sin(3.974*p+.162)+.137*sin(p*7.092)+.105*n
      return (wood*exp(-t*5.427)+tip*exp(-t*34.1))*clamp(t*553)
    },837),
    snare:sample(.48,(t,n,h)=>{
      const body=sin(TAU*(154*t+1.176*(1-exp(-t*51))))*.52*exp(-t*21)
      const snap=(.63*n+.46*h)*(.43*exp(-t*8.55)+.225*exp(-t*28))
      return body+snap+.114*h*clamp((.198-t)*27)
    }),
    clap:sample(.36,(t,n,h)=>{
      const stutter=t<.029?exp(-(t%.009)*313):exp(-(t-.029)*23)
      return (n*.521+h*.537)*stutter
    },571),
    hat:sample(.226,(t,n,h)=>h*exp(-t*49)*(.87+.21*sin(t*42133)),482),
    open:sample(.389,(t,n,h)=>(h+.114*n)*exp(-t*10.1)*(.722+.147*sin(41208*t)),773),
    rim:sample(.212,t=>exp(-t*48.61)*(.53*sin(t*4827)+.305*sin(t*6591)+.13*sin(t*9019))),
    bass:sample(1.89,t=>{
      const p=middle*.25*t
      const bite=exp(-t*7.8)
      const raw=.733*sin(p+.46*sin(p)*bite)+.14*sin(2*p)+.185*sin(3*p)*bite+.08*sin(5*p)*bite
      return Math.tanh(raw*1.37)*clamp(t*442)*(.775+.225*bite)
    }),
    pad:sample(6.17,t=>{
      const p=middle*.5*t
      const sway=.163*sin(t*3.48)
      const fundamental=sin(p)+.565*sin(p*1.003+sway)+.48*sin(p*.997)
      const haze=.37*sin(p*2.003)+.282*sin(p*3-.36)+.158*sin(p*4.989+sway)+.072*sin(p*7)
      return (.34*fundamental+.28*haze)*(.81+.13*sin(t*4))
    }),
    // Tine attack, with the modulator fading before the body of the note.
    keys:sample(3.8,t=>{
      const p=t*middle
      const edge=exp(-t*19)
      const tine=sin(p+.069*sin(p*2)+.726*edge*sin(p*3.004))+.281*sin(1.0031*p)+.163*sin(p*2.003)
      return (.516*tine+.077*sin(p*7)*edge)*exp(-t*1.087)
    }),
    lead:sample(3.9,t=>{
      const p=middle*t+.24*sin(31.89*t)*clamp((t-.1)*3.97)
      const shade=exp(-t*6.23)
      const low=.49*sin(p)+.238*sin(.9973*p)+.18*sin(1.0042*p)
      const glow=.164*sin(2.002*p)+.116*sin(3*p)+shade*(.092*sin(p*5.011)+.066*sin(p*6.008))
      return (.85*low+glow)*(.89+.11*sin(t*5.22))*exp(-t*.44)
    }),
    pluck:sample(2.83,(t,n)=>{
      const p=middle*t+.533*(1-exp(-t*27))
      return (.466*sin(p)+.162*sin(2.005*p)+.218*sin(p*3.019)*exp(-t*5)+.112*n*exp(-t*174))*exp(-t*2.85)
    }),
    glass:sample(2.31,t=>{
      const p=t*middle*2
      return (.473*sin(p)+.23*sin(p*1.004)+.158*sin(p*2.012)*exp(-t*4)+.112*sin(p*3.915)*exp(-t*10))*exp(-2.6*t)
    }),
    bell:sample(2.245,t=>{
      const p=t*TAU*811
      const core=.363*sin(p)+.271*sin(p*1.006)+.194*sin(p*1.48)+.239*sin(p*2.126)*exp(-t*1.9)
      return (core+.134*sin(p*3.37)*exp(-t*9)+.174*sin(p*4.76)*exp(-t*19))*exp(-t*2.765)
    }),
    noise:sample(2.47,(t,n)=>n,580)
  }
}
export type Bank=ReturnType<typeof instruments>
export type Instrument=keyof Bank
export const baseNote:Partial<Record<Instrument,number>>={pad:48,bass:36,keys:60,lead:60,pluck:60,mallet:72,glass:72}
