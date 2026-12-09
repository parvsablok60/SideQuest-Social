import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { quests, type Quest } from '../src/data/quests.ts'
import { createApp } from './app.ts'
import { bookingService } from './bookings.ts'
import type { Gateway, PaymentLink } from './providers.ts'

test('guest booking checks capacity, verifies payments, and sends one confirmation', async t => {
  const pg = new PGlite()
  t.after(() => pg.close())
  await pg.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
  const groupTotal = 259_800
  const links = new Map<string, PaymentLink>()
  let refund = 0
  const gateway: Gateway = {
    async find(reference) { return [...links.values()].find(link => link.reference_id === reference) },
    async get(id) { return links.get(id)! },
    async create(input) {
      const id = `plink_test${links.size + 1}`
      const link = {
        id, reference_id: input.reference, amount: input.amount, amount_paid: 0, currency: 'INR',
        status: 'created', short_url: `https://rzp.io/rzp/${id}`, payments: null,
      }
      links.set(id, link)
      return link
    },
    async refundStatus(id) { return { amount: groupTotal, currency: 'INR', amount_refunded: id === 'pay_test1' ? refund : 0 } },
  }
  const event: Quest = {
    ...quests[0],
    slug: 'fixture-quest',
    status: 'confirmed',
    location: { city: 'Noida', venue: 'Test venue' },
    capacity: 2,
    booking: { pricePaise: 129_900, startsAt: new Date(Date.now() + 86_400_000).toISOString() },
  }
  const sent: string[] = []
  const service = bookingService({
    db: pg, gateway, catalog: [...quests, event], mode: 'test', testEmail: 'guest@example.com',
    siteOrigin: 'https://example.com',
    async send(id, message) {
      assert.equal(message.to, 'guest@example.com')
      assert.match(message.text, /Tickets: 2/)
      assert.match(message.text, /Total paid: ₹2,598/)
      sent.push(id)
      return 'mock-email'
    },
  })
  const secret = 'test-webhook-secret'
  const adminToken = 'test-admin-key-with-at-least-32-letters'
  const app = createApp({ service, origin: 'https://example.com', webhookSecret: secret, adminToken })
  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>(resolve => server.once('listening', resolve))
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())))
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const phone = '+919876543210'
  const input = { quest: event.slug, token: randomUUID(), name: 'Test Guest', email: 'guest@example.com', city: ' Noida ', phone: '98765 43210', quantity: 2 }
  const start = (details: object) => fetch(base + '/api/bookings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(details),
  })
  assert.equal((await fetch(`${base}/api/quests/${quests[0].slug}/booking`)).status, 404)
  const availability = await fetch(`${base}/api/quests/${event.slug}/booking`)
  assert.deepEqual(await availability.json(), { pricePaise: 129_900, maxPerBooking: 2 })
  assert.equal((await start({ ...input, quest: quests[0].slug })).status, 409)
  assert.equal((await start({ ...input, city: ' ' })).status, 400)
  assert.equal((await start({ ...input, phone: '123' })).status, 400)
  assert.equal((await start({ ...input, phone: undefined })).status, 400)
  const requests = [{ ...input, amount: 1 }, { ...input, token: randomUUID(), amount: 1 }]
  const attempts = await Promise.all(requests.map(start))
  assert.deepEqual(attempts.map(response => response.status).sort(), [200, 409])
  const winner = attempts.findIndex(response => response.ok)
  const result = await attempts[winner].json()
  const preview = links.get('plink_test1')!
  assert.equal(result.status, 'pending')
  assert.equal(result.amount, groupTotal)
  assert.equal(preview.amount, groupTotal)
  assert.equal(preview.reference_id, result.id)

  const { rows: [booking] } = await pg.query<{ access_hash: string; customer_phone: string }>('SELECT access_hash, customer_phone FROM bookings WHERE id = $1', [result.id])
  assert.equal(booking.access_hash.length, 64)
  assert.equal(booking.customer_phone, phone)
  assert.equal((await start({ ...requests[winner], phone })).status, 200)
  assert.equal((await start({ ...requests[winner], phone: '+919876543211' })).status, 409)
  const publicStatus = await fetch(`${base}/api/bookings/${requests[winner].token}`).then(response => response.json())
  assert.equal(publicStatus.id, result.id)
  assert.equal(publicStatus.customer_email, undefined)
  assert.equal(publicStatus.customer_city, undefined)
  assert.equal(publicStatus.customer_phone, undefined)
  assert.equal(links.size, 1)
  assert.equal(await service.sendConfirmation(), false)
  const webhook = (name: string, payload: object, valid = true) => {
    const body = JSON.stringify({ event: name, payload })
    const signature = createHmac('sha256', secret).update(valid ? body : 'different body').digest('hex')
    return fetch(base + '/api/webhooks/razorpay', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': signature }, body,
    })
  }
  const payload = { payment_link: { entity: { id: preview.id, reference_id: result.id } } }
  assert.equal((await webhook('payment_link.paid', payload, false)).status, 401)
  assert.equal((await webhook('payment_link.paid', payload)).status, 204)
  assert.equal(await service.sendConfirmation(), false)

  preview.status = 'paid'
  preview.amount_paid = groupTotal
  preview.payments = [{ payment_id: 'pay_test1', amount: groupTotal, status: 'captured' }]
  const deliveries = await Promise.all([webhook('payment_link.paid', payload), webhook('payment_link.paid', payload)])
  assert.deepEqual(deliveries.map(response => response.status), [204, 204])
  await Promise.all([service.sendConfirmation(), service.sendConfirmation()])
  assert.deepEqual(sent, [result.id])

  assert.equal((await fetch(base + '/api/admin/bookings')).status, 401)
  const admin = () => fetch(base + '/api/admin/bookings', { headers: { Authorization: `Bearer ${adminToken}` } }).then(response => response.json())
  assert.equal((await admin()).bookings[0].status, 'confirmed')
  assert.equal((await admin()).bookings[0].email_status, 'sent')
  assert.equal((await admin()).bookings[0].customer_city, 'Noida')
  assert.equal((await admin()).bookings[0].customer_phone, phone)
  refund = groupTotal
  assert.equal((await webhook('refund.processed', { refund: { entity: { payment_id: 'pay_test1' } } })).status, 204)
  assert.equal((await admin()).bookings[0].status, 'refunded')

  const next = await start({ ...input, token: randomUUID() })
  assert.equal(next.status, 200)
  const nextBooking = await next.json()
  const nextLink = links.get('plink_test2')!
  nextLink.status = 'expired'
  assert.equal((await webhook('payment_link.expired', { payment_link: { entity: { id: nextLink.id, reference_id: nextBooking.id } } })).status, 204)
  assert.equal((await admin()).bookings.find((row: { id: string }) => row.id === nextBooking.id).status, 'expired')
  nextLink.status = 'paid'
  nextLink.amount_paid = groupTotal
  nextLink.payments = [{ payment_id: 'pay_late', amount: groupTotal, status: 'captured' }]
  assert.equal((await webhook('payment_link.paid', { payment_link: { entity: { id: nextLink.id, reference_id: nextBooking.id } } })).status, 204)
  assert.equal((await admin()).bookings.find((row: { id: string }) => row.id === nextBooking.id).status, 'review')
  assert.equal(await service.sendConfirmation(), false)
})
