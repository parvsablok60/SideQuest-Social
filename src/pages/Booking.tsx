import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUpRight, LockKeyhole, Minus, Plus } from 'lucide-react'
import { PrimaryButton } from '../components/Brand'
import { PageBackLink } from '../components/PageBackLink'
import { BookingCTA } from '../components/Quests'
import { bookingLink, formatPaise, formatQuestLocation, formatQuestStart, managedBooking, quests, type Quest } from '../data/quests'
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

type Availability = {
  pricePaise: number
  maxPerBooking: number
}

async function requestReceipt(path: string, options?: RequestInit): Promise<Receipt> {
  const response = await fetch(path, { ...options, cache: 'no-store' })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.id) throw new Error(data?.error ?? 'Booking service is temporarily unavailable.')
  return data
}

export function BookingPage() {
  const { slug } = useParams()
  const quest = quests.find(item => item.slug === slug)
  if (!quest) return <NotFound />
  return <section className="section shell page booking-page">
    <PageBackLink to={`/quests/${quest.slug}`}>Back to quest</PageBackLink>
    <p className="eyebrow">Quest #{quest.questNumber}</p>
    <h1>Book your spot.</h1>
    <p className="page-lede">{quest.title} · {quest.date ?? 'Date to be announced'} · {formatQuestLocation(quest.location)}</p>
    <QuestBooking key={quest.slug} quest={quest} />
  </section>
}

export function QuestBooking({ quest }: { quest: Quest }) {
  const { slug } = quest
  const canCheck = Boolean(managedBooking(quest))
  const [availability, setAvailability] = useState<Availability | null>()

  useEffect(() => {
    if (!canCheck) return
    const controller = new AbortController()
    async function checkAvailability() {
      try {
        const response = await fetch(`/api/quests/${encodeURIComponent(slug)}/booking`, { signal: controller.signal, cache: 'no-store' })
        const data = response.ok ? await response.json() : null
        if (!controller.signal.aborted) setAvailability(data?.maxPerBooking ? data : null)
      } catch {
        if (!controller.signal.aborted) setAvailability(null)
      }
    }
    void checkAvailability()
    return () => controller.abort()
  }, [canCheck, slug])

  if (!quest.booking) return <BookingCTA quest={quest} />
  const active = canCheck ? availability : null
  const paymentMessage = active ? undefined
    : active === undefined ? 'Checking booking availability…'
    : quest.status === 'draft' ? 'Payments open once the event details are confirmed.'
    : 'Online payments are currently unavailable.'
  return <>
    <GuestBookingForm slug={slug} pricePaise={(active ?? quest.booking).pricePaise} maxPerBooking={active?.maxPerBooking}
      paymentMessage={paymentMessage} />
    {!active && bookingLink(quest) && <BookingCTA quest={quest} />}
  </>
}

function GuestBookingForm({ slug, pricePaise, maxPerBooking, paymentMessage }: {
  slug: string; pricePaise: number; maxPerBooking?: number; paymentMessage?: string
}) {
  const [companions, setCompanions] = useState('0')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const request = useRef<{ details: string; token: string }>(null)
  const quantity = Number(companions) + 1
  const maxCompanions = (maxPerBooking ?? Math.floor(Number.MAX_SAFE_INTEGER / pricePaise)) - 1
  const validQuantity = companions !== '' && Number.isInteger(quantity) && quantity >= 1 && quantity <= maxCompanions + 1

  function changeCompanions(step: number) {
    setCompanions(current => String(Math.min(maxCompanions, Math.max(0, Math.trunc(Number(current)) + step))))
  }

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || paymentMessage || !validQuantity) return
    const fields = new FormData(event.currentTarget)
    const details = {
      quest: slug,
      name: String(fields.get('name')).trim(),
      email: String(fields.get('email')).trim(),
      phone: String(fields.get('phone')).trim(),
      city: String(fields.get('city')).trim(),
      quantity,
    }
    const serialized = JSON.stringify(details)
    setBusy(true)
    setError('')
    try {
      if (request.current?.details !== serialized) request.current = { details: serialized, token: crypto.randomUUID() }
      const { token } = request.current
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

  return <form className="guest-form quest-booking-form" aria-label="Guest booking" onSubmit={pay}>
    <div className="booking-fields">
      <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label>City<input name="city" autoComplete="address-level2" required maxLength={100} /></label>
      <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Phone number<input name="phone" type="tel" autoComplete="tel" required maxLength={32} placeholder="e.g. +91 98765 43210" /></label>
    </div>
    <div className="booking-group">
      <div><label htmlFor="booking-companions">Companions</label><small id="companion-help">Your ticket is already included.</small></div>
      <div className="companion-stepper">
        <button type="button" aria-label="Remove companion" onClick={() => changeCompanions(-1)} disabled={quantity <= 1}><Minus size={18} aria-hidden="true" /></button>
        <input id="booking-companions" name="companions" type="number" inputMode="numeric" min={0} max={maxCompanions} required
          value={companions} onChange={event => setCompanions(event.target.value)} aria-describedby="companion-help" />
        <button type="button" aria-label="Add companion" onClick={() => changeCompanions(1)} disabled={quantity > maxCompanions}><Plus size={18} aria-hidden="true" /></button>
      </div>
    </div>
    <output className="booking-total" htmlFor="booking-companions">
      <span><b>Booking total</b>{validQuantity && <small>{quantity} {quantity === 1 ? 'ticket' : 'tickets'} × {formatPaise(pricePaise)}</small>}</span>
      <strong>{validQuantity ? formatPaise(pricePaise * quantity) : '—'}</strong>
    </output>
    {error && <p role="alert">{error}</p>}
    <div className="booking-actions">
      {paymentMessage && <p className="booking-availability" role="status"><LockKeyhole size={16} aria-hidden="true" />{paymentMessage}</p>}
      <button className="button primary" type="submit" disabled={busy || Boolean(paymentMessage)}>
        {busy ? 'Preparing checkout…' : 'Proceed Booking'}<ArrowUpRight size={18} aria-hidden="true" />
      </button>
      {!paymentMessage && <p className="booking-email-note">We’ll email your confirmation after payment.</p>}
      <nav className="booking-policy" aria-label="Booking policies"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy Policy</Link><Link to="/refund">Refund Policy</Link></nav>
    </div>
  </form>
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
        <p>{formatQuestStart(receipt.startsAt)} · {receipt.venue}</p>
        <p>{receipt.quantity} {receipt.quantity === 1 ? 'ticket' : 'tickets'} · {formatPaise(receipt.amount)}</p>
        <p>Booking reference <strong className="booking-reference">{receipt.id}</strong></p>
        {receipt.checkoutUrl && <a href={receipt.checkoutUrl} className="button primary">Resume payment</a>}
        {receipt.status === 'expired' && <PrimaryButton to={`/quests/${receipt.quest}`}>View quest</PrimaryButton>}
      </div>
    </>}
  </section>
}
