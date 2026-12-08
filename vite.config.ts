import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const bookingPort = loadEnv(mode, process.cwd(), 'BOOKINGS_PORT').BOOKINGS_PORT || '8787'
  let origin: string | undefined
  try {
    const url = new URL(env.VITE_SITE_URL)
    if (url.protocol === 'https:' && !url.username && !url.password) origin = url.origin
  } catch {
    // Local previews can use a root-relative share image.
  }
  return {
    server: { proxy: { '/api': `http://127.0.0.1:${bookingPort}` } },
    plugins: [react(), tailwindcss(), {
      name: 'sidequest-share-image',
      transformIndexHtml(html) {
        return origin ? html.replace('content="/brand-share.webp"', `content="${origin}/brand-share.webp"`) : html
      },
    }],
  }
})
