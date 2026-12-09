import { useRef, useState, type FormEvent } from 'react'
import { PageBackLink } from '../components/PageBackLink'
import { formatPaise } from '../data/quests'

type Row = {
  id: string
  customer_name: string
  customer_email: string
  customer_city: string | null
  customer_phone: string | null
  quest_title: string
  quantity: number
  amount: number
  status: string
  payment_id: string | null
  refunded_amount: number | null
  provider_link_id: string | null
  email_status: string | null
}

export function BookingAdmin() {
  const [rows, setRows] = useState<Row[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const key = useRef('')

  async function load(next: number) {
    const accessKey = key.current
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/admin/bookings?offset=${next}`, {
        headers: { Authorization: `Bearer ${accessKey}` }, cache: 'no-store',
      })
      const data = await response.json().catch(() => null)
      if (key.current !== accessKey) return
      if (!response.ok || !Array.isArray(data?.bookings)) throw new Error(data?.error ?? 'Could not load bookings.')
      setRows(data.bookings)
      setOffset(next)
      setHasMore(data.hasMore)
    } catch (cause) {
      if (key.current === accessKey) setError(cause instanceof Error ? cause.message : 'Could not load bookings.')
    } finally { setBusy(false) }
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    key.current = String(new FormData(event.currentTarget).get('key')).trim()
    void load(0)
  }

  return <section className="section shell page booking-page">
    <PageBackLink />
    <h1>Bookings</h1>
    {error && <p role="alert" className="page-lede">{error}</p>}
    {rows === undefined ? <form className="guest-form" onSubmit={signIn}>
      <label>Admin access key<input name="key" type="password" autoComplete="off" required /></label>
      <button type="submit" className="button primary" disabled={busy}>{busy ? 'Loading…' : 'View bookings'}</button>
    </form> : <>
      <div className="button-row booking-admin-actions">
        <button className="button outline" disabled={busy} onClick={() => void load(offset)}>Refresh</button>
        <button className="button outline" onClick={() => { key.current = ''; setRows(undefined); setError('') }}>Sign out</button>
      </div>
      {rows.length ? <div className="booking-admin-table" role="region" aria-label="Booking records" tabIndex={0}>
        <table><thead><tr><th>Guest</th><th>Quest</th><th>Status</th><th>Payment</th><th>Confirmation</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <td>{row.customer_name}<small>{row.customer_email}</small>{row.customer_phone && <small>{row.customer_phone}</small>}{row.customer_city && <small>{row.customer_city}</small>}</td>
            <td>{row.quest_title}<small>{row.quantity} tickets · {row.id}</small></td>
            <td>{row.status}</td>
            <td>{formatPaise(row.amount)}<small>{row.payment_id ?? row.provider_link_id}</small>
              {Boolean(row.refunded_amount) && <small>Refunded {formatPaise(row.refunded_amount ?? 0)}</small>}</td>
            <td>{row.email_status ?? '—'}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p className="page-lede">No bookings on this page.</p>}
      <div className="button-row">
        {offset > 0 && <button className="button outline" disabled={busy} onClick={() => void load(offset - 50)}>Previous</button>}
        {hasMore && <button className="button outline" disabled={busy} onClick={() => void load(offset + 50)}>Next</button>}
      </div>
    </>}
  </section>
}
