import { createHash, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { formatPaise, formatQuestLocation, formatQuestStart, managedBooking, type Quest } from '../src/data/quests.ts'
import type { Database } from './database.ts'
import { checkoutUrl, type Confirmation, type Gateway, type PaymentLink } from './providers.ts'

export class BookingError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const bookingInput = z.object({
  quest: z.string().regex(/^[a-z0-9-]{1,100}$/),
  token: z.uuid(),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(254).transform(value => value.toLowerCase()),
  city: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(32).transform(value => {
    const compact = value.replace(/[ ()-]/g, '')
    return /^[1-9]\d{9}$/.test(compact) ? `+91${compact}` : compact
  }).pipe(z.string().regex(/^(?:\+91[1-9]\d{9}|\+(?!91)[1-9]\d{7,14})$/)),
  quantity: z.number().int().positive(),
})

type Mode = 'test' | 'live'
type Booking = {
  id: string
  customer_email: string
  customer_name: string
  customer_city: string | null
  customer_phone: string | null
  quest_slug: string
  quest_title: string
  starts_at: Date
  venue: string
  quantity: number
  amount: number
  currency: string
  status: 'pending' | 'confirmed' | 'expired' | 'review' | 'refunded'
  expires_at: Date
  provider_link_id: string | null
  checkout_url: string | null
}

interface Options {
  db: Database
  gateway: Gateway
  catalog: Quest[]
  mode: Mode
  siteOrigin: string
  testEmail?: string
  send: (id: string, message: Confirmation) => Promise<string>
}

// Razorpay can require at least 15 minutes remaining when it receives the request.
const holdMinutes = 20
const hash = (value: string) => createHash('sha256').update(value).digest('hex')

export function bookingService({ db, gateway, catalog, mode, siteOrigin, testEmail, send }: Options) {
  function checkout(slug: string) {
    const quest = catalog.find(item => item.slug === slug)
    const config = quest && managedBooking(quest)
    if (!quest || !config) return
    const expiresAt = new Date(Date.now() + holdMinutes * 60_000)
    if (expiresAt.getTime() > Date.parse(config.startsAt)) return
    return { quest, config, expiresAt }
  }

  const byToken = async (token: string) => (await db.query<Booking>(
    'SELECT * FROM bookings WHERE mode = $1 AND access_hash = $2', [mode, hash(token)],
  )).rows[0]

  function publicBooking(row: Booking) {
    const canPay = row.status === 'pending' && new Date(row.expires_at).getTime() > Date.now()
    return {
      id: row.id, status: row.status, quest: row.quest_slug, title: row.quest_title,
      startsAt: row.starts_at, venue: row.venue, quantity: row.quantity, amount: row.amount,
      expiresAt: row.expires_at, checkoutUrl: canPay ? row.checkout_url : null,
    }
  }

  async function applyLink(link: PaymentLink) {
    if (!z.uuid().safeParse(link.reference_id).success) return
    const payment = link.status === 'paid' && link.amount_paid === link.amount
      ? link.payments?.find(item => ['captured', 'refunded'].includes(item.status) && item.amount === link.amount)
      : undefined
    const captured = payment && await gateway.refundStatus(payment.payment_id)
    await db.transaction(async sql => {
      const { rows: [row] } = await sql.query<Booking>(
        'SELECT * FROM bookings WHERE id = $1 AND mode = $2 FOR UPDATE', [link.reference_id, mode],
      )
      if (!row || (row.provider_link_id && row.provider_link_id !== link.id)) return
      if (link.amount !== row.amount || link.currency !== row.currency) {
        await sql.query("UPDATE bookings SET status = 'review' WHERE id = $1 AND status = 'pending'", [row.id])
        return
      }
      if (['expired', 'cancelled'].includes(link.status) && link.amount_paid === 0) {
        await sql.query("UPDATE bookings SET status = 'expired' WHERE id = $1 AND status = 'pending'", [row.id])
      }
      if (!payment || !captured || captured.amount !== row.amount || captured.currency !== row.currency || row.status === 'refunded') return

      const { rows: [recorded] } = await sql.query<{ booking_id: string }>(
        `INSERT INTO payments (id, booking_id, amount, currency, refunded_amount) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING RETURNING booking_id`, [payment.payment_id, row.id, row.amount, row.currency, captured.amount_refunded],
      )
      if (!recorded) return
      if (captured.amount_refunded >= row.amount) {
        await sql.query("UPDATE bookings SET status = 'refunded', provider_link_id = $2 WHERE id = $1", [row.id, link.id])
        return
      }
      if (row.status !== 'pending') {
        await sql.query("UPDATE bookings SET status = 'review', provider_link_id = $2 WHERE id = $1", [row.id, link.id])
        return
      }
      await sql.query("UPDATE bookings SET status = 'confirmed', provider_link_id = $2 WHERE id = $1", [row.id, link.id])
      const outbox: Confirmation = {
        to: row.customer_email,
        subject: `${mode === 'test' ? '[TEST] ' : ''}Booking confirmed · ${row.quest_title}`,
        text: [
          `Hi ${row.customer_name}, your Sidequest Socials booking is confirmed!`, '',
          row.quest_title, formatQuestStart(new Date(row.starts_at).toISOString()), row.venue,
          `Tickets: ${row.quantity}`, `Total paid: ${formatPaise(row.amount)}`,
          `Booking reference: ${row.id}`, '',
          `See the quest page for details: ${siteOrigin}/quests/${row.quest_slug}`,
        ].join('\n'),
      }
      await sql.query('INSERT INTO confirmation_outbox (booking_id, body) VALUES ($1, $2) ON CONFLICT DO NOTHING', [row.id, JSON.stringify(outbox)])
    })
  }

  async function reserve(input: z.infer<typeof bookingInput>) {
    if (mode === 'test' && input.email !== testEmail) throw new BookingError(400, 'Test bookings use the configured test email.')
    const available = checkout(input.quest)
    if (!available) throw new BookingError(409, 'Bookings are not open for this quest.')
    const { quest, config, expiresAt } = available
    if (input.quantity > config.maxPerBooking) throw new BookingError(400, 'Choose a smaller ticket quantity.')

    const booking = await db.transaction(async sql => {
      await sql.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${mode}:${quest.slug}`])
      const { rows: [previous] } = await sql.query<Booking>(
        'SELECT * FROM bookings WHERE mode = $1 AND access_hash = $2', [mode, hash(input.token)],
      )
      if (previous) {
        if (previous.quest_slug !== quest.slug || previous.quantity !== input.quantity ||
            previous.customer_email !== input.email || previous.customer_name !== input.name ||
            (previous.customer_city !== null && previous.customer_city !== input.city) ||
            (previous.customer_phone !== null && previous.customer_phone !== input.phone)) {
          throw new BookingError(409, 'This checkout is already linked to a booking.')
        }
        if (previous.customer_phone === null) {
          await sql.query('UPDATE bookings SET customer_phone = $2 WHERE id = $1', [previous.id, input.phone])
        }
        return previous
      }
      const { rows: [inventory] } = await sql.query<{ held: number }>(
        "SELECT COALESCE(SUM(quantity), 0)::integer AS held FROM bookings WHERE mode = $1 AND quest_slug = $2 AND status IN ('pending', 'confirmed', 'review')",
        [mode, quest.slug],
      )
      if (inventory.held + input.quantity > config.capacity) throw new BookingError(409, 'That ticket quantity is currently unavailable.')
      await sql.query('INSERT INTO customers (email, name) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING', [input.email, input.name])
      const { rows: [row] } = await sql.query<Booking>(
        `INSERT INTO bookings (id, access_hash, customer_email, customer_name, customer_city, customer_phone, mode, quest_slug, quest_title, starts_at, venue, quantity, amount, expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
        [randomUUID(), hash(input.token), input.email, input.name, input.city, input.phone, mode, quest.slug, quest.title, config.startsAt,
          formatQuestLocation(quest.location), input.quantity, config.pricePaise * input.quantity, expiresAt],
      )
      return row
    })

    if (booking.status !== 'pending' || booking.checkout_url) return publicBooking(booking)
    const { rows: [claimed] } = await db.query<Booking>(
      `UPDATE bookings SET link_claim_until = now() + interval '45 seconds' WHERE id = $1 AND status = 'pending'
       AND provider_link_id IS NULL AND expires_at > now() AND (link_claim_until IS NULL OR link_claim_until < now()) RETURNING *`, [booking.id],
    )
    if (!claimed) return publicBooking((await byToken(input.token)) ?? booking)
    const link = await gateway.find(booking.id) ?? await gateway.create({
      reference: booking.id, amount: booking.amount, title: booking.quest_title, expiresAt: new Date(booking.expires_at),
      callback: `${siteOrigin}/bookings/${input.token}`,
    })
    if (link.reference_id !== booking.id || link.amount !== booking.amount || link.currency !== booking.currency) {
      throw new Error('Razorpay link did not match the booking')
    }
    await db.query(
      'UPDATE bookings SET provider_link_id = $2, checkout_url = $3, link_claim_until = NULL WHERE id = $1 AND (provider_link_id IS NULL OR provider_link_id = $2)',
      [booking.id, link.id, checkoutUrl(link.short_url)],
    )
    if (link.status !== 'created') await applyLink(await gateway.get(link.id))
    return publicBooking((await byToken(input.token)) ?? booking)
  }

  async function refund(paymentId: string) {
    const { rows: [record] } = await db.query<{ id: string; amount: number; currency: string; booking_id: string }>(
      'SELECT p.* FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE b.mode = $1 AND p.id = $2', [mode, paymentId],
    )
    if (!record) return
    const details = await gateway.refundStatus(paymentId)
    if (details.amount !== record.amount || details.currency !== record.currency) return
    await db.transaction(async sql => {
      await sql.query('UPDATE payments SET refunded_amount = GREATEST(refunded_amount, $2) WHERE id = $1', [paymentId, details.amount_refunded])
      if (details.amount_refunded >= record.amount) {
        await sql.query("UPDATE bookings SET status = 'refunded' WHERE id = $1 AND status IN ('confirmed', 'review')", [record.booking_id])
      }
    })
  }

  async function reconcile() {
    const { rows } = await db.query<Booking>(
      `SELECT * FROM bookings WHERE mode = $1 AND status = 'pending' AND created_at < now() - interval '30 seconds'
       AND (last_checked_at IS NULL OR last_checked_at < now() - interval '60 seconds')
       ORDER BY last_checked_at NULLS FIRST, expires_at LIMIT 12`, [mode],
    )
    await Promise.all(rows.map(async row => {
      try {
        await db.query('UPDATE bookings SET last_checked_at = now() WHERE id = $1', [row.id])
        const recovered = !row.provider_link_id ? await gateway.find(row.id) : undefined
        const linkId = row.provider_link_id ?? recovered?.id
        if (linkId) await applyLink(await gateway.get(linkId))
        else await db.query(
          `UPDATE bookings SET status = 'expired' WHERE id = $1 AND status = 'pending' AND provider_link_id IS NULL
           AND expires_at < now() - interval '60 seconds' AND (link_claim_until IS NULL OR link_claim_until < now())`, [row.id],
        )
      } catch {
        console.error('Could not reconcile booking', row.id)
      }
    }))
  }

  async function sendConfirmation() {
    const { rows: [item] } = await db.query<{ booking_id: string; body: Confirmation }>(
      `UPDATE confirmation_outbox o SET
         attempts = o.attempts + 1, first_attempt_at = COALESCE(o.first_attempt_at, now()),
         next_attempt_at = now() + make_interval(secs => LEAST(1800, 30 * power(2, LEAST(o.attempts, 6))))
       WHERE booking_id = (
         SELECT queue.booking_id FROM confirmation_outbox queue JOIN bookings b ON b.id = queue.booking_id
         WHERE b.mode = $1 AND b.status = 'confirmed' AND queue.sent_at IS NULL AND queue.next_attempt_at <= now()
         AND (queue.first_attempt_at IS NULL OR queue.first_attempt_at > now() - interval '23 hours')
         ORDER BY queue.next_attempt_at LIMIT 1 FOR UPDATE OF queue SKIP LOCKED
       ) RETURNING booking_id, body`, [mode],
    )
    if (!item) return false
    try {
      const mailId = await send(item.booking_id, item.body)
      await db.query('UPDATE confirmation_outbox SET sent_at = now(), provider_message_id = $2 WHERE booking_id = $1', [item.booking_id, mailId])
    } catch {
      console.error('Confirmation email will be retried for booking', item.booking_id)
    }
    return true
  }

  return {
    reserve, reconcile, sendConfirmation, refund,
    availability(slug: string) {
      const available = checkout(slug)
      if (!available) return
      const { pricePaise, maxPerBooking } = available.config
      return { pricePaise, maxPerBooking }
    },
    async status(token: string) {
      const row = await byToken(token)
      return row && publicBooking(row)
    },
    async paymentEvent(linkId: string, reference: string) {
      const { rows: [row] } = await db.query<Booking>('SELECT * FROM bookings WHERE mode = $1 AND id = $2', [mode, reference])
      if (!row || (row.provider_link_id && row.provider_link_id !== linkId)) return
      const link = await gateway.get(linkId)
      if (link.id === linkId && link.reference_id === reference) await applyLink(link)
    },
    async adminList(offset: number) {
      const result = await db.query(
        `SELECT b.id, b.customer_email, b.customer_name, b.customer_city, b.customer_phone, b.quest_title, b.quantity, b.amount, b.status, b.created_at,
          p.id AS payment_id, p.refunded_amount, b.provider_link_id, o.sent_at AS confirmation_sent_at,
          CASE WHEN o.sent_at IS NOT NULL THEN 'sent'
               WHEN o.first_attempt_at < now() - interval '23 hours' THEN 'needs follow-up'
               WHEN o.booking_id IS NOT NULL THEN 'pending' ELSE NULL END AS email_status
         FROM bookings b LEFT JOIN payments p ON p.booking_id = b.id LEFT JOIN confirmation_outbox o ON o.booking_id = b.id
         WHERE b.mode = $1 ORDER BY b.created_at DESC, b.id LIMIT 51 OFFSET $2`, [mode, offset],
      )
      return { bookings: result.rows.slice(0, 50), hasMore: result.rows.length > 50 }
    },
  }
}
