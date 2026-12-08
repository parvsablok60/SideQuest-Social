import { useId } from 'react'
import { ArrowUpRight, CalendarDays, Clock, MapPin, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { bookingLink, categories, formatQuestLocation, managedBooking, questPrice, type Quest } from '../data/quests'
import { MascotSticker, PrimaryButton } from './Brand'

export function QuestCover({ quest }: { quest: Quest }) {
  if (quest.coverImage) return <figure className="quest-cover">
    <img
      src={quest.coverImage.src}
      srcSet={quest.coverImage.srcSet}
      sizes={quest.coverImage.srcSet ? 'auto, (min-width: 1600px) min(42vw, 880px), (min-width: 600px) min(50vw, 635px), calc(100vw - 40px)' : undefined}
      alt={quest.coverImage.alt}
      loading="lazy"
      decoding="async"
    />
  </figure>

  return <div className="quest-cover quest-poster" aria-hidden="true">
    <span className="poster-index">SIDEQUEST SOCIALS / {quest.questNumber}</span>
    <div className="poster-orbit" />
    <Sparkles className="poster-spark" />
    <span className="poster-title">MAKE<br />IT <i>IRL.</i></span>
    <span className="poster-index">{quest.category.toUpperCase()} / {quest.location.city.toUpperCase()}</span>
  </div>
}

export function QuestStatus({ quest }: { quest: Quest }) {
  return <span className={`status ${quest.status}`}><span />{quest.status === 'confirmed' ? 'Confirmed' : 'Coming Soon'}</span>
}

export function QuestCard({ quest, listSearch }: { quest: Quest; listSearch?: string }) {
  const titleId = useId()
  const detailsId = useId()

  return <Link className="quest-card" to={`/quests/${quest.slug}`} state={{ listSearch }} aria-labelledby={`${titleId} ${detailsId}`}>
    <QuestCover quest={quest} />
    <div className="quest-card-content">
      <div className="quest-card-top"><p className="eyebrow">Quest #{quest.questNumber}</p><QuestStatus quest={quest} /></div>
      <h3 id={titleId}>{quest.title}</h3>
      <p>{quest.shortDescription}</p>
      <ul className="quest-meta">
        <li><MapPin size={17} />{formatQuestLocation(quest.location)}{quest.status === 'draft' ? ' (planned)' : ''}</li>
        <li><Clock size={17} />{quest.duration}</li>
        <li><CalendarDays size={17} />{quest.date ?? 'Date to be announced'}</li>
      </ul>
      <div className="quest-card-bottom"><div><small>{quest.status === 'draft' ? 'Indicative ticket range' : 'Ticket price'}</small><strong>{questPrice(quest)}</strong></div>
        <span id={detailsId} className="card-action">Quest details <ArrowUpRight size={20} aria-hidden="true" /></span>
      </div>
    </div>
  </Link>
}

export function BookingCTA({ quest }: { quest: Quest }) {
  if (managedBooking(quest)) return <PrimaryButton to={`/quests/${quest.slug}/book`}>Book this quest</PrimaryButton>
  const url = bookingLink(quest)
  if (url) return <a className="button primary" href={url}>Book this quest <ArrowUpRight size={19} /></a>
  return <><p>{quest.status === 'draft' ? 'Bookings will open after the quest is confirmed.' : 'The booking link is coming soon.'}</p><PrimaryButton to="/#updates">Get Updates</PrimaryButton></>
}

export function QuestFilters({ search, category, status, onChange }: {
  search: string; category: string; status: string; onChange: (key: string, value: string) => void
}) {
  return <form className="quest-filters" role="search" onSubmit={event => event.preventDefault()}>
    <label>Search quests<span className="search-box"><Search size={19} aria-hidden="true" /><input type="search" placeholder="Try woodworking" value={search} onChange={event => onChange('q', event.target.value)} /></span></label>
    <label>Category<select value={category} onChange={event => onChange('category', event.target.value)}><option value="">All categories</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
    <label>Status<select value={status} onChange={event => onChange('status', event.target.value)}><option value="">All statuses</option><option value="confirmed">Upcoming</option><option value="draft">Coming Soon</option></select></label>
  </form>
}

export function EmptyState({ onReset }: { onReset: () => void }) {
  return <div className="empty-state"><MascotSticker /><h2>No quests found</h2><p>Try a different search or clear your filters.</p><button type="button" className="button outline" onClick={onReset}>Clear filters</button></div>
}
