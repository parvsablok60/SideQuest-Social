import { PrimaryButton } from '../components/Brand'
import { PageBackLink } from '../components/PageBackLink'
import { QuestCard } from '../components/Quests'
import { firstQuestSteps } from '../data/firstQuest'
import { quests } from '../data/quests'

export function HowItWorks() {
  const featured = quests[0]

  return <section className="section shell page guide-page">
    <PageBackLink />
    <div className={featured ? 'guide-layout' : undefined}>
      <div className="guide-content">
        <p className="eyebrow">Your first side quest</p>
        <h1>How it <em>works.</em></h1>
        <p className="page-lede">From picking an activity to showing up for your first quest, here’s what to expect.</p>
        <ol className="guide-steps">
          {firstQuestSteps.map(({ id, title, detail }, index) => <li key={id}>
            <section className="guide-step" id={id}>
              <span aria-hidden="true">0{index + 1}</span>
              <div><h2>{title}</h2><p>{detail}</p></div>
            </section>
          </li>)}
        </ol>
      </div>
      {featured && <aside className="guide-featured" aria-labelledby="guide-featured-title">
        <h2 id="guide-featured-title">Your next quest</h2>
        <QuestCard quest={featured} />
      </aside>}
    </div>
    <div className="button-row guide-actions">
      <PrimaryButton to="/quests">Explore Quests</PrimaryButton>
      <PrimaryButton to="/faq" variant="outline">Read the FAQs</PrimaryButton>
    </div>
  </section>
}
