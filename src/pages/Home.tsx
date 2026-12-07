import { Aperture, ArrowUpRight, Asterisk, Hand, MapPin, Radio, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { instagram, quests } from '../data/quests'
import { firstQuestSteps } from '../data/firstQuest'
import { CategoryMarquee } from '../components/CategoryMarquee'
import { PrimaryButton, Reveal, SectionHeading, WalkingMascot } from '../components/Brand'
import { FAQAccordion } from '../components/FAQAccordion'
import { HeroSection } from '../components/HeroSection'
import { QuestCard } from '../components/Quests'

const stepIcons = [MapPin, UsersRound, Hand] as const

export function Home() {
  return <>
    <HeroSection />
    <CategoryMarquee />
    <section className="section shell">
      <div className="section-top"><SectionHeading label="THE QUEST BOARD">Next <em>up.</em></SectionHeading><Link className="text-link" to="/quests">View all quests <ArrowUpRight size={20} aria-hidden="true" /></Link></div>
      <Reveal className="home-quests">{quests.slice(0, 1).map(quest => <QuestCard key={quest.id} quest={quest} />)}</Reveal>
    </section>
    <section className="section why-section">
      <div className="shell why-grid">
        <SectionHeading label="WHY SIDEQUEST EXISTS">Your screen time called. <em>We declined.</em></SectionHeading>
        <div><p>We’re putting together hands-on experiences where you can pick up a useful skill, meet people naturally, and have a good time doing it.</p><Link className="text-link" to="/about">Get to know us <ArrowUpRight size={20} /></Link></div>
      </div>
    </section>
    <section className="section shell" id="how-it-works">
      <div className="section-top">
        <SectionHeading label="HOW IT WORKS">See you <em>out there.</em></SectionHeading>
        <Link className="text-link" to="/how-it-works">How it works <ArrowUpRight size={20} aria-hidden="true" /></Link>
      </div>
      <div className="steps">{firstQuestSteps.map(({ id, title, summary }, index) => {
        const Icon = stepIcons[index]
        return <Link className="step" key={id} to={`/how-it-works#${id}`}>
          <div className="step-top"><Icon aria-hidden="true" /><ArrowUpRight size={19} aria-hidden="true" /></div>
          <h3>{title}</h3>
          <p>{summary}</p>
        </Link>
      })}</div>
    </section>
    <section className="shell" id="updates">
      <div className="updates"><div><p className="eyebrow"><Radio size={17} /> Quest updates</p><h2>First quests loading...</h2><p>Follow along for confirmed dates and booking announcements.</p><a className="button dark" href={instagram}>Follow on Instagram <ArrowUpRight size={19} /></a></div><Aperture className="updates-art" size={140} strokeWidth={1} aria-hidden="true" /></div>
    </section>
    <aside className="shell mascot-strip"><WalkingMascot /><p>Weekend pe kuch naya kaand karte hain?</p><Asterisk size={38} aria-hidden="true" /></aside>
    <section className="section shell faq-section">
      <div><SectionHeading label="GOOD TO KNOW">What’s the <em>scene?</em></SectionHeading><Link className="text-link" to="/faq">View all FAQs <ArrowUpRight size={20} aria-hidden="true" /></Link></div>
      <FAQAccordion limit={3} />
    </section>
    <section className="section final-cta"><div className="shell"><h2>Your next story isn’t on your phone.</h2><PrimaryButton to="/quests" variant="dark">Find Your Quest</PrimaryButton></div></section>
  </>
}
