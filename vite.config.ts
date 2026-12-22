import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1100,
    // three + react change rarely, the game code every release: separate chunks keep the big vendor file cached across deploys
    rolldownOptions: {
      // @react-three/postprocessing imports n8ao for a wrapper we do not use: without this it lands in the first load,
      // and not in the lazy chunk of src/world/fx/AoPass.tsx
      treeshake: { moduleSideEffects: [{ test: /[\\/]n8ao[\\/]/, sideEffects: false }] },
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/](three|postprocessing)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/ },
          ],
        },
      },
    },
  },
})
