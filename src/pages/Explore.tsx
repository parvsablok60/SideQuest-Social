import { useSearchParams } from 'react-router-dom'
import { EmptyState, QuestCard, QuestFilters } from '../components/Quests'
import { PageBackLink } from '../components/PageBackLink'
import { formatQuestLocation, quests } from '../data/quests'

export function Explore() {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const status = params.get('status') ?? ''
  const matches = quests.filter(quest =>
    (!category || quest.category === category) && (!status || quest.status === status)
    && [quest.title, quest.category, formatQuestLocation(quest.location), quest.shortDescription].join(' ').toLowerCase().includes(search.trim().toLowerCase())
  )

  function update(key: string, value: string) {
    const next = new URLSearchParams(window.location.search)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return <section className="section shell page">
    <PageBackLink />
    <p className="eyebrow">The quest board</p><h1>Find your <em>quest.</em></h1>
    <p className="page-lede">Find hands-on experiences to try on your next weekend out.</p>
    <QuestFilters search={search} category={category} status={status} onChange={update} />
    <p role="status" className="result-count">{matches.length} {matches.length === 1 ? 'quest' : 'quests'}</p>
    <div className="quest-results">{matches.map(quest => <QuestCard quest={quest} listSearch={params.toString()} key={quest.id} />)}</div>
    {!matches.length && <EmptyState onReset={() => setParams({})} />}
  </section>
}
