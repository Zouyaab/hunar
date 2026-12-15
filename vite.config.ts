import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { aiProxy } from './server/aiProxy.ts'

export default defineConfig(({ mode }) => {
  // The empty prefix loads every variable, but only here on the server.
  // Vite exposes nothing to the browser unless its name starts with VITE_.
  const env = loadEnv(mode, process.cwd(), '')
  return { plugins: [react(), tailwindcss(), aiProxy(env.ANTHROPIC_API_KEY || undefined)] }
})
