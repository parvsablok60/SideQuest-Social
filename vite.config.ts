import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  let origin: string | undefined
  try {
    const url = new URL(env.VITE_SITE_URL)
    if (url.protocol === 'https:' && !url.username && !url.password) origin = url.origin
  } catch {
    // Local previews can use a root-relative share image.
  }
  return {
    plugins: [react(), tailwindcss(), {
      name: 'sidequest-share-image',
      transformIndexHtml(html) {
        return origin ? html.replace('content="/brand-share.webp"', `content="${origin}/brand-share.webp"`) : html
      },
    }],
  }
})