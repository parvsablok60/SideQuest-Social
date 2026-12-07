import { Clock, MapPin } from 'lucide-react'
import { useLocation, useParams } from 'react-router-dom'
import { PageBackLink } from '../components/PageBackLink'
import { BookingCTA, QuestCover, QuestStatus } from '../components/Quests'
import { formatQuestLocation, httpsUrl, quests } from '../data/quests'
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
      <div><p className="eyebrow">Quest #{quest.questNumber} / {quest.category}</p><h1>{quest.title}</h1><p className="page-lede">{quest.fullDescription}</p><QuestStatus quest={quest} /></div>
      <div>
        <QuestCover quest={quest} />
        {quest.coverImage?.caption && <p className="detail-cover-caption">{quest.coverImage.caption}</p>}
      </div>
    </div>
    <div className="detail-grid">
      <div className="detail-copy">
        <h2>What you’ll do</h2><ul>{quest.activities.map(activity => <li key={activity}>{activity}</li>)}</ul>
        <h2>What you’ll learn</h2><ul>{quest.learningOutcomes.map(outcome => <li key={outcome}>{outcome}</li>)}</ul>
        <h2>Who it’s for</h2><p>Beginners ages 18–30. Come on your own or with friends.</p>
        <h2>What’s included</h2>{quest.inclusions.length ? <ul>{quest.inclusions.map(item => <li key={item}>{item}</li>)}</ul> : <p>Final inclusions and equipment details are pending.</p>}
        <h2>Safety & access</h2><p>{quest.safetyNotes ?? 'We’ll share workshop safety guidance and venue accessibility details once confirmed.'}</p>
        {quest.gallery.length > 0 && <div className="gallery">{quest.gallery.map(photo => <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" />)}</div>}
      </div>
      <aside className="booking-panel" aria-label="Quest booking">
        <QuestStatus quest={quest} />
        <h2>{quest.price}</h2><p>{quest.status === 'draft' ? 'Indicative ticket range' : 'Ticket price'}</p>
        <p><MapPin size={17} /> {formatQuestLocation(quest.location)}{quest.status === 'draft' ? ' (planned)' : ''}</p>
        <p><Clock size={17} /> {quest.duration}</p><p>{quest.date ?? 'Date to be announced'}</p>
        {directions && <a className="text-link" href={directions}>Venue directions</a>}
        <BookingCTA quest={quest} />
      </aside>
    </div>
  </article>
}
