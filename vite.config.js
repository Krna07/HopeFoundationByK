import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const config = {
    plugins: [
      tailwindcss(),
      react()
    ],
  }

  if (command === 'serve') {
    // Development server
    config.base = '/'
  } else {
    // Production build
    config.base = '/HopeFoundationByReact/'
  }

  return config
})
