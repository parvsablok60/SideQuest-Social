import { CalendarDays, Check, Clock3, Hammer, Lightbulb, MapPin, Package, ShieldCheck, UsersRound } from 'lucide-react'
import { useLocation, useParams } from 'react-router-dom'
import { PageBackLink } from '../components/PageBackLink'
import { QuestCover, QuestStatus } from '../components/Quests'
import { formatQuestLocation, httpsUrl, questPrice, quests } from '../data/quests'
import { QuestBooking } from './Booking'
import { NotFound } from './Info'

export function QuestDetail() {
  const { slug } = useParams()
  const { state } = useLocation()
  const listSearch = typeof state?.listSearch === 'string' ? state.listSearch : ''
  const quest = quests.find(item => item.slug === slug)
  if (!quest) return <NotFound />
  const directions = quest.status === 'confirmed' ? httpsUrl(quest.directionsUrl) : undefined

  return <article className="section shell page detail-page">
    <PageBackLink to={{ pathname: '/quests', search: listSearch }}>Back to quests</PageBackLink>
    <div className="detail-hero">
      <div><p className="eyebrow">Quest #{quest.questNumber} / {quest.category}</p><h1>{quest.title}</h1><p className="page-lede">{quest.fullDescription}</p><QuestStatus quest={quest} />
      </div>
      <QuestCover quest={quest} />
    </div>
    <div className="detail-grid">
      <div className="detail-content">
        <div className="workshop-card">
          <section className="workshop-section">
            <div className="workshop-heading"><span className="workshop-icon"><Hammer size={21} aria-hidden="true" /></span><h2>What you’ll do</h2></div>
            <ol className="workshop-activities">{quest.activities.map((activity, index) => <li key={activity}>
              <span aria-hidden="true">{index + 1}</span><p>{activity}</p>
            </li>)}</ol>
          </section>
          <section className="workshop-section">
            <div className="workshop-heading"><span className="workshop-icon"><Lightbulb size={21} aria-hidden="true" /></span><h2>What you’ll learn</h2></div>
            <ul className="workshop-skills">{quest.learningOutcomes.map(outcome => <li key={outcome}><Check size={19} aria-hidden="true" />{outcome}</li>)}</ul>
          </section>
        </div>
        <section className="workshop-notes">
          <h2>Before you go</h2>
          <div className="workshop-note"><UsersRound size={20} aria-hidden="true" /><div><h3>Who it’s for</h3><p>Beginners ages 18–30. Come solo or bring friends.</p></div></div>
          <div className="workshop-note"><Package size={20} aria-hidden="true" /><div>
            <h3>What’s included</h3>
            {quest.inclusions.length ? <ul>{quest.inclusions.map(item => <li key={item}>{item}</li>)}</ul> : <p>Tools, materials and other inclusions are being finalized.</p>}
          </div></div>
          <div className="workshop-note"><ShieldCheck size={20} aria-hidden="true" /><div><h3>Safety & access</h3><p>{quest.safetyNotes ?? 'We’ll share safety and accessibility details once the venue is confirmed.'}</p></div></div>
        </section>
        {quest.gallery.length > 0 && <div className="gallery">{quest.gallery.map(photo => <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" />)}</div>}
      </div>
      <aside className="booking-panel" id="quest-booking" aria-label="Quest booking">
        <header className="booking-panel-head">
          <div className="booking-panel-title"><h2>Book your spot</h2><div className="booking-unit-price"><strong>{questPrice(quest)}</strong><span>per person</span></div></div>
          <ul className="booking-event-details">
            <li><MapPin size={17} aria-hidden="true" />{formatQuestLocation(quest.location)}{quest.status === 'draft' ? ' (planned)' : ''}</li>
            <li><Clock3 size={17} aria-hidden="true" />{quest.duration}</li>
            <li><CalendarDays size={17} aria-hidden="true" />{quest.date ?? 'Date to be announced'}</li>
          </ul>
          {directions && <a className="text-link" href={directions}>Venue directions</a>}
        </header>
        <QuestBooking key={quest.slug} quest={quest} />
      </aside>
    </div>
  </article>
}
