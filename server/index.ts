import { createApp } from './app.ts'
import { bookingService } from './bookings.ts'
import { openDatabase } from './database.ts'
import { razorpay, resend } from './providers.ts'
import { quests } from '../src/data/quests.ts'

const mode = process.env.BOOKINGS_MODE?.trim()
const port = Number(process.env.BOOKINGS_PORT || process.env.PORT || 8787)
if (mode && mode !== 'test' && mode !== 'live') throw new Error('BOOKINGS_MODE must be test, live, or blank.')

function required(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing ${name}`)
  return value
}

let app = createApp()
let shutdown = async () => {}
if (mode === 'test' || mode === 'live') {
  const origin = new URL(required('BOOKINGS_SITE_URL'))
  if (origin.protocol !== 'https:' || origin.username || origin.password) throw new Error('BOOKINGS_SITE_URL must be the public HTTPS website URL.')
  const key = required('RAZORPAY_KEY_ID')
  if (!key.startsWith(`rzp_${mode}_`)) throw new Error('Razorpay key must match BOOKINGS_MODE.')
  const webhookSecret = required('RAZORPAY_WEBHOOK_SECRET')
  const adminToken = required('BOOKINGS_ADMIN_TOKEN')
  if (adminToken.length < 32) throw new Error('BOOKINGS_ADMIN_TOKEN must be at least 32 characters.')
  const gateway = razorpay(key, required('RAZORPAY_KEY_SECRET'))
  const send = resend(required('RESEND_API_KEY'), required('BOOKINGS_EMAIL_FROM'))
  const testEmail = mode === 'test' ? required('BOOKINGS_TEST_EMAIL').toLowerCase() : undefined
  const { db, close } = await openDatabase(required('DATABASE_URL'))
  const service = bookingService({ db, gateway, catalog: quests, mode, siteOrigin: origin.origin, testEmail, send })
  app = createApp({ service, origin: origin.origin, webhookSecret, adminToken, trustProxy: process.env.BOOKINGS_TRUST_PROXY === '1' })
  let working = false
  const tick = async () => {
    if (working) return
    working = true
    try {
      await service.reconcile()
      for (let n = 0; n < 12 && await service.sendConfirmation(); n++) { /* Drain the bounded batch. */ }
    } catch {
      console.error('Booking background work failed; it will retry.')
    } finally {
      working = false
    }
  }
  const worker = setInterval(() => void tick(), 8000)
  worker.unref()
  shutdown = async () => { clearInterval(worker); await close() }
}
const server = app.listen(port, process.env.BOOKINGS_HOST || '127.0.0.1', () => {
  console.log(`Sidequest Socials listening on port ${port}. Bookings: ${mode || 'disabled'}.`)
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => { void shutdown() }))
}
