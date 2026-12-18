import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

// A reset of a long-running HTTP/2 stream rejects FileLoader's fetch. Retry
// that model once, not every other texture, the film and the whole scene.
export async function sculpture(url:string){
  try{return await loader.loadAsync(url)}
  catch(error){
    if(!(error instanceof TypeError))throw error
    performance.mark('model:retry')
    return loader.loadAsync(url)
  }
}
