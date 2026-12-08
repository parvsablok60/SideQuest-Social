import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PrimaryButton } from '../components/Brand'
import { PageBackLink } from '../components/PageBackLink'
import { formatPaise, formatQuestLocation, managedBooking, quests } from '../data/quests'
import { NotFound } from './Info'

type Receipt = {
  id: string
  status: 'pending' | 'confirmed' | 'expired' | 'review' | 'refunded'
  quest: string
  title: string
  startsAt: string
  venue: string
  quantity: number
  amount: number
  checkoutUrl: string | null
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' })

async function requestReceipt(path: string, options?: RequestInit): Promise<Receipt> {
  const response = await fetch(path, { ...options, cache: 'no-store' })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.id) throw new Error(data?.error ?? 'Booking service is temporarily unavailable.')
  return data
}

export function BookingPage() {
  const { slug } = useParams()
  const quest = quests.find(item => item.slug === slug)
  const config = quest && managedBooking(quest)
  const [quantity, setQuantity] = useState('1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<{ details: string; token: string }>(null)

  if (!quest) return <NotFound />
  if (!config) return <section className="section shell page">
    <PageBackLink to={`/quests/${quest.slug}`}>Back to quest</PageBackLink>
    <h1>Bookings are coming.</h1><p className="page-lede">Check the quest page for updates.</p>
  </section>

  const total = config.pricePaise * (Number(quantity) || 1)
  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const fields = new FormData(event.currentTarget)
    const details = { quest: slug, name: String(fields.get('name')).trim(), email: String(fields.get('email')).trim(), quantity: Number(quantity) }
    const serialized = JSON.stringify(details)
    if (request.current?.details !== serialized) request.current = { details: serialized, token: crypto.randomUUID() }
    const { token } = request.current
    setBusy(true)
    setError('')
    try {
      const booking = await requestReceipt('/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...details, token }),
      })
      if (booking.checkoutUrl) window.location.assign(booking.checkoutUrl)
      else if (booking.status !== 'pending') window.location.assign(`/bookings/${token}`)
      else setError('Your booking is saved. Give the payment link a moment, then try again.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start checkout. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="section shell page booking-page">
    <PageBackLink to={`/quests/${quest.slug}`}>Back to quest</PageBackLink>
    <p className="eyebrow">Quest #{quest.questNumber}</p>
    <h1>Book your spot.</h1>
    <p className="page-lede">{quest.title} · {dateFormat.format(new Date(config.startsAt))} IST · {formatQuestLocation(quest.location)}</p>
    <form className="guest-form" onSubmit={pay}>
      <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Tickets<input name="quantity" type="number" inputMode="numeric" min={1} max={config.maxPerBooking} required value={quantity} onChange={event => setQuantity(event.target.value)} /></label>
      <p>We’ll send your booking confirmation to this email after payment.</p>
      <p><strong>Total {formatPaise(total)}</strong></p>
      <p className="booking-policy">See our <Link to="/terms">Terms</Link>, <Link to="/privacy">Privacy Policy</Link>, and <Link to="/refund">Refund Policy</Link>.</p>
      {error && <p role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={busy}>{busy ? 'Preparing checkout…' : 'Continue to Razorpay'}</button>
    </form>
  </section>
}

const statusCopy: Record<Receipt['status'], [string, string]> = {
  pending: ['Payment pending.', 'This page updates when your payment is verified. If you’ve already paid, give it a moment.'],
  confirmed: ['You’re booked.', 'Your payment is confirmed. We’ll email your booking details.'],
  expired: ['This booking expired.', 'Check the quest page to try again.'],
  review: ['Your booking needs a check.', 'Contact Sidequest Socials with your booking reference before trying to pay again.'],
  refunded: ['Booking refunded.', 'This booking no longer has active tickets.'],
}

export function BookingStatusPage() {
  const { token } = useParams()
  const [receipt, setReceipt] = useState<Receipt>()
  const [error, setError] = useState('')
  const [refreshAttempt, setRefreshAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>

    async function refresh() {
      try {
        const result = await requestReceipt(`/api/bookings/${encodeURIComponent(token ?? '')}`, { signal: controller.signal })
        if (controller.signal.aborted) return
        setReceipt(result)
        setError('')
        if (result.status === 'pending') timer = setTimeout(refresh, 4000)
      } catch (cause) {
        if (controller.signal.aborted) return
        setError(cause instanceof Error ? cause.message : 'Unable to load booking status.')
      }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [token, refreshAttempt])

  const [title, message] = receipt ? statusCopy[receipt.status] : ['Booking status.', '']
  return <section className="section shell page booking-page">
    <PageBackLink to={receipt ? `/quests/${receipt.quest}` : '/quests'}>Back to quests</PageBackLink>
    <h1>{title}</h1>
    {!receipt && !error && <p className="page-lede" role="status">Checking your booking…</p>}
    {error && <><p className="page-lede" role="alert">{error}</p><button className="button outline" onClick={() => { setError(''); setRefreshAttempt(attempt => attempt + 1) }}>Check again</button></>}
    {receipt && <>
      <p className="page-lede" role="status">{message}</p>
      <div className="guest-form">
        <h2>{receipt.title}</h2>
        <p>{dateFormat.format(new Date(receipt.startsAt))} IST · {receipt.venue}</p>
        <p>{receipt.quantity} {receipt.quantity === 1 ? 'ticket' : 'tickets'} · {formatPaise(receipt.amount)}</p>
        <p>Booking reference <strong className="booking-reference">{receipt.id}</strong></p>
        {receipt.checkoutUrl && <a href={receipt.checkoutUrl} className="button primary">Continue to Razorpay</a>}
        {receipt.status === 'expired' && <PrimaryButton to={`/quests/${receipt.quest}`}>View quest</PrimaryButton>}
      </div>
    </>}
  </section>
}
