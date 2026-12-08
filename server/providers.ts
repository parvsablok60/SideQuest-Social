import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'

const paymentSchema = z.object({
  payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/),
  amount: z.number().int(),
  status: z.string(),
})

const linkSchema = z.object({
  id: z.string().regex(/^plink_[a-zA-Z0-9]+$/),
  reference_id: z.string().nullable().optional(),
  amount: z.number().int(),
  amount_paid: z.number().int(),
  currency: z.string(),
  status: z.string(),
  short_url: z.url(),
  payments: z.array(paymentSchema).nullable().optional(),
})

export type PaymentLink = z.infer<typeof linkSchema>
export interface Gateway {
  find(reference: string): Promise<PaymentLink | undefined>
  get(id: string): Promise<PaymentLink>
  create(input: { reference: string; amount: number; title: string; expiresAt: Date; callback: string }): Promise<PaymentLink>
  refundStatus(paymentId: string): Promise<{ amount: number; currency: string; amount_refunded: number }>
}

export interface Confirmation {
  to: string
  subject: string
  text: string
}

export function razorpay(key: string, secret: string): Gateway {
  const auth = Buffer.from(`${key}:${secret}`).toString('base64')
  async function request(path: string, body?: object): Promise<unknown> {
    const response = await fetch(`https://api.razorpay.com/v1${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`Razorpay request failed (${response.status})`)
    return response.json()
  }

  return {
    async find(reference) {
      const { payment_links } = z.object({ payment_links: z.array(linkSchema).nullable() })
        .parse(await request(`/payment_links?reference_id=${encodeURIComponent(reference)}`))
      return payment_links?.find(link => link.reference_id === reference)
    },
    async get(id) {
      return linkSchema.parse(await request(`/payment_links/${encodeURIComponent(id)}`))
    },
    async create(input) {
      return linkSchema.parse(await request('/payment_links', {
        amount: input.amount,
        currency: 'INR',
        accept_partial: false,
        description: input.title.slice(0, 200),
        reference_id: input.reference,
        expire_by: Math.floor(input.expiresAt.getTime() / 1000),
        callback_url: input.callback,
        callback_method: 'get',
        notify: { sms: false, email: false },
        reminder_enable: false,
      }))
    },
    async refundStatus(paymentId) {
      return z.object({ amount: z.number().int().positive(), currency: z.string(), amount_refunded: z.number().int().nonnegative() })
        .parse(await request(`/payments/${encodeURIComponent(paymentId)}`))
    },
  }
}

export function checkoutUrl(value: string) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password || url.port ||
      !['rzp.io', 'razorpay.com', 'pages.razorpay.com', 'rzp.in'].includes(url.hostname)) {
    throw new Error('Unexpected Razorpay checkout URL')
  }
  return url.href
}

export function validSignature(body: Buffer, signature: string | undefined, secret: string) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false
  const expected = createHmac('sha256', secret).update(body).digest()
  return timingSafeEqual(expected, Buffer.from(signature, 'hex'))
}

export function resend(apiKey: string, from: string) {
  return async (id: string, message: Confirmation) => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `booking-confirmed/${id}` },
      body: JSON.stringify({ ...message, to: [message.to], from }),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`Resend request failed (${response.status})`)
    return z.object({ id: z.string() }).parse(await response.json()).id
  }
}
