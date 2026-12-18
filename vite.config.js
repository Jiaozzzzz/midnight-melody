import { defineConfig } from 'vite'

// Fetch the street during the cover's refresh-rate sample. Only the four
// street models are needed at startup; the parcel loads on demand.
function preloadStreet() {
  return {
    name: 'preload-street',
    transformIndexHtml(html, { bundle }) {
      if (!bundle) return
      const entries = Object.values(bundle)
      const scene = entries.find(file => file.type === 'chunk' &&
        file.moduleIds.some(id => id.endsWith('/src/main.ts')))
      const tags = []
      for (const file of [scene.fileName, ...scene.imports]) {
        if (bundle[file]?.isEntry) continue
        tags.push({ tag: 'link', injectTo: 'head', attrs: {
          rel: 'modulepreload', href: './' + file, crossorigin: ''
        } })
      }
      for (const file of entries) {
        if (!file.fileName.endsWith('.glb') ||
            file.originalFileNames.some(path => path.includes('assets/gifts/'))) continue
        tags.push({ tag: 'link', injectTo: 'head', attrs: {
          rel: 'preload', as: 'fetch', href: './' + file.fileName, crossorigin: '', fetchpriority: 'low'
        } })
      }
      return { html, tags }
    }
  }
}

export default defineConfig({
  base: './',
  plugins: [preloadStreet()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'math-and-geometry'
          if (id.includes('/node_modules/three/')) return 'engine'
        }
      }
    }
  }
})
