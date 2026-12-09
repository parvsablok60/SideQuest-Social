import { ArrowUpRight, Asterisk, Compass, Crown, MapPin, Sparkles, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { quests } from '../data/quests'
import { MascotIllustration, PrimaryButton } from './Brand'

const perks = [
  { icon: UsersRound, label: 'Meet new people', to: '/how-it-works#show-up' },
  { icon: Sparkles, label: 'Try a new skill', to: '/how-it-works#make-something' },
  { icon: MapPin, label: 'Explore local quests', to: '/quests' },
] as const

const signpost = [
  { label: 'Explore Quests', to: '/quests' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'FAQ', to: '/faq' },
] as const

export function HeroSection() {
  const featured = quests[0]

  return <>
    <section className="hero-stage" aria-labelledby="home-title">
      <div className="shell hero">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow"><Compass size={15} aria-hidden="true" /> The offline weekend club</p>
          <h1 id="home-title">Your weekends<br /> need a <em>side quest.</em></h1>
          <p className="hero-lede">Hands-on experiences, cool people, and weekends worth talking about.</p>
          <div className="button-row"><PrimaryButton to={`/quests/${featured.slug}`}>See the upcoming quest</PrimaryButton><PrimaryButton to="/quests" variant="outline">Explore Quests</PrimaryButton></div>
        </div>
        <div className="hero-art">
          <div className="hero-sunset" aria-hidden="true"><span /></div>
          <Crown className="hero-crown" size={52} strokeWidth={1.7} aria-hidden="true" />
          <Asterisk className="hero-spark" size={48} strokeWidth={1.8} aria-hidden="true" />
          <div className="hero-mascot"><MascotIllustration priority pose="phone" /></div>
          {featured && <Link className="hero-note hero-note-quest" to={`/quests/${featured.slug}`}>
            <span className="hero-note-art" aria-hidden="true">MAKE<br /><i>IT IRL.</i></span>
            <span className="hero-note-label">{featured.title}<ArrowUpRight size={17} aria-hidden="true" /></span>
          </Link>}
          <Link className="hero-note hero-note-guide" to="/how-it-works#show-up">
            <span className="hero-note-art" aria-hidden="true"><UsersRound size={40} strokeWidth={1.8} /><Sparkles size={22} /></span>
            <span className="hero-note-label">Come solo?<ArrowUpRight size={17} aria-hidden="true" /></span>
          </Link>
          <nav className="hero-signpost" aria-label="Adventure signpost">
            {signpost.map(({ label, to }) => <Link key={to} to={to}>{label}<ArrowUpRight size={17} aria-hidden="true" /></Link>)}
          </nav>
        </div>
      </div>
    </section>
    <nav className="hero-perks" aria-label="Ways to get started">
      <ul className="shell">
        {perks.map(({ icon: Icon, label, to }) => <li key={label}>
          <Link to={to}><Icon size={24} aria-hidden="true" /><span>{label}</span></Link>
        </li>)}
      </ul>
    </nav>
  </>
}
