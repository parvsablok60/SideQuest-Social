import { timingSafeEqual, createHash } from 'node:crypto'
import { resolve } from 'node:path'
import express from 'express'
import { z } from 'zod'
import { BookingError, bookingInput, type bookingService } from './bookings.ts'
import { validSignature } from './providers.ts'

const linkEvent = z.object({
  payment_link: z.object({ entity: z.object({
    id: z.string().regex(/^plink_[a-zA-Z0-9]+$/), reference_id: z.uuid(),
  }) }),
})
const refundEvent = z.object({ refund: z.object({ entity: z.object({ payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/) }) }) })

function sameToken(actual: string, expected: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(actual), digest(expected))
}

type AppConfig = {
  service: ReturnType<typeof bookingService>
  origin: string
  webhookSecret: string
  adminToken: string
  trustProxy?: boolean
}

export function createApp(config?: AppConfig) {
  const app = express()
  app.disable('x-powered-by')
  if (config?.trustProxy) app.set('trust proxy', 1)
  app.use((_req, res, next) => {
    res.set({ 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' })
    next()
  })
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  const counts = new Map<string, { count: number; until: number }>()
  const limited: express.RequestHandler = (req, res, next) => {
    const now = Date.now()
    for (const [key, value] of counts) if (value.until <= now) counts.delete(key)
    const key = `${req.path}:${req.ip}`
    const entry = counts.get(key) ?? { count: 0, until: now + 60_000 }
    if (++entry.count > 15 || (!counts.has(key) && counts.size >= 10_000)) {
      res.status(429).json({ error: 'Too many attempts. Try again in a minute.' })
      return
    }
    counts.set(key, entry)
    next()
  }

  if (config) {
    app.get('/api/quests/:slug/booking', (req, res) => {
      const available = config.service.availability(req.params.slug)
      if (!available) throw new BookingError(404, 'Bookings are not open for this quest.')
      res.json(available)
    })
    app.post('/api/bookings', limited, express.json({ limit: '8kb' }), async (req, res) => {
      if (req.get('origin') && req.get('origin') !== config.origin) throw new BookingError(403, 'Checkout must be started on Sidequest Socials.')
      const parsed = bookingInput.safeParse(req.body)
      if (!parsed.success) {
        const phoneError = parsed.error.issues.some(issue => issue.path[0] === 'phone')
        throw new BookingError(400, phoneError
          ? 'Enter a 10-digit Indian phone number or include your country code.'
          : 'Enter a valid name, email, city, and group size.')
      }
      const result = await config.service.reserve(parsed.data)
      res.status(result.status === 'pending' && !result.checkoutUrl ? 202 : 200).json(result)
    })
    app.get('/api/bookings/:token', async (req, res) => {
      if (!z.uuid().safeParse(req.params.token).success) throw new BookingError(404, 'Booking link not found.')
      const result = await config.service.status(req.params.token)
      if (!result) throw new BookingError(404, 'Booking link not found.')
      res.json(result)
    })
    app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json', limit: '128kb' }), async (req, res) => {
      if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('x-razorpay-signature'), config.webhookSecret)) {
        throw new BookingError(401, 'Invalid payment notification signature.')
      }
      const event = z.object({ event: z.string(), payload: z.unknown() }).safeParse(JSON.parse(req.body.toString('utf8')))
      if (!event.success) throw new BookingError(400, 'Invalid payment notification.')
      if (['payment_link.paid', 'payment_link.expired', 'payment_link.cancelled'].includes(event.data.event)) {
        const link = linkEvent.safeParse(event.data.payload)
        if (link.success) {
          const { id, reference_id } = link.data.payment_link.entity
          await config.service.paymentEvent(id, reference_id)
        }
      }
      if (event.data.event === 'refund.processed') {
        const refund = refundEvent.safeParse(event.data.payload)
        if (refund.success) await config.service.refund(refund.data.refund.entity.payment_id)
      }
      res.sendStatus(204)
    })
    app.get('/api/admin/bookings', limited, async (req, res) => {
      const auth = req.get('authorization') ?? ''
      if (!sameToken(auth, `Bearer ${config.adminToken}`)) throw new BookingError(401, 'Incorrect admin access key.')
      const offset = Number(req.query.offset ?? 0)
      if (!Number.isSafeInteger(offset) || offset < 0) throw new BookingError(400, 'Invalid page.')
      res.json(await config.service.adminList(offset))
    })
  } else {
    app.use('/api', (_req, res) => { res.status(503).json({ error: 'Online bookings are not available yet.' }) })
  }

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Not found.' }) })
  app.use(['/bookings', '/admin'], (_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' })
    next()
  })
  app.use(express.static(resolve('dist'), { index: false }))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve('dist/index.html')))
  const handleError: express.ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) { next(error); return }
    if (error instanceof BookingError) { res.status(error.status).json({ error: error.message }); return }
    if (error instanceof SyntaxError) { res.status(400).json({ error: 'Invalid request.' }); return }
    console.error('Booking request could not be completed', error?.name)
    res.status(503).json({ error: 'Checkout is temporarily unavailable. Please try again shortly.' })
  }
  app.use(handleError)
  return app
}
