import {networkInterfaces} from 'node:os'
import {createInterface} from 'node:readline/promises'
import {stdin,stdout} from 'node:process'
import {build,preview} from 'vite'
import qr from 'qrcode-terminal'

// Only an explicitly selected private IPv4 gets a listener. Do not expose
// Vite's dev server, the source tree or the user's original artwork.
async function chooseAddress(){
  const local=/^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/
  const virtual=/vpn|tunnel|wintun|vEthernet|virtual|vmware|vbox|tailscale|zerotier|虚拟/i
  const choices=Object.entries(networkInterfaces()).filter(([name])=>!virtual.test(name)).flatMap(([name,addresses])=>
    addresses.filter(a=>a.family==='IPv4'&&!a.internal&&local.test(a.address))
      .map(a=>({name,host:a.address})))
  console.log('\n霓虹夜跑  /  手机试玩\n')
  if(!choices.length){
    console.log('未找到局域网地址。请先把电脑和手机连到同一个 Wi-Fi，再打开手机试玩。')
    process.exitCode=1
    return
  }
  console.log('仅在可信任的网络使用。启动后，同一网络的其他设备也可以打开游戏。')
  for(const [i,{name,host}] of choices.entries())console.log(`  ${i+1}  ${name}  ·  ${host}`)
  const reader=createInterface({input:stdin,output:stdout})
  try{
    const pick=await reader.question('\n选择与手机同网的网卡编号，直接回车退出：')
    if(!pick.trim())return
    const chosen=choices.find((_,i)=>String(i+1)===pick.trim())
    if(!chosen){
      console.log('没有这个网卡编号，未启动共享。')
      process.exitCode=1
      return
    }
    return chosen.host
  }finally{reader.close()}
}

const host=await chooseAddress()
if(host){
  console.log('正在准备游戏…')
  await build({logLevel:'warn'})
  const port=4173
  const server=await preview({preview:{host,port,strictPort:true,cors:false}})
  const url=`http://${host}:${port}/`
  console.log('\n用手机相机扫码，在浏览器里打开：\n')
  // Add a plain border so phone cameras do not read terminal text as
  // part of the small QR code. No third-party QR service is involved.
  qr.generate(url,{small:true},square=>{
    // The compact renderer starts with a half-block border. Replace it
    // with a continuous four-module quiet zone on all sides.
    const lines=square.trimEnd().split('\n').slice(1)
    const edge='█'.repeat(lines[0].length+6)
    console.log([edge,edge,...lines.map(row=>'███'+row+'███'),edge,edge].join('\n'))
  })
  console.log(url+'\n\n请保留此窗口，结束时按 Ctrl+C。')
  process.once('SIGINT',()=>server.close())
}
