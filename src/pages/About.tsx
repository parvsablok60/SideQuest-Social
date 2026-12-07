import { Camera, Sparkles, UsersRound } from 'lucide-react'
import { MascotIllustration, PrimaryButton, Reveal } from '../components/Brand'
import { PageBackLink } from '../components/PageBackLink'

const pillars = [
  { title: 'Try Something New', icon: Sparkles, copy: 'Get hands-on with something you’ve always wanted to try. Beginners are welcome.' },
  { title: 'Meet New People', icon: UsersRound, copy: 'Make something together and let the conversation happen naturally.' },
  { title: 'Make Better Memories', icon: Camera, copy: 'Go home with something you made, a new skill, or a story worth retelling.' },
] as const

export function About() {
  return <article className="about-page page">
    <section className="section shell" aria-labelledby="about-title">
      <PageBackLink />
      <div className="about-hero">
        <div className="about-intro">
          <p className="eyebrow">About Sidequest Socials</p>
          <h1 id="about-title">Less scrolling.<br /> <em>More doing.</em></h1>
          <p className="page-lede">Same cafés. Same movies. Same &apos;bhai weekend pe kya karein?&apos; conversation.</p>
          <div className="about-copy">
            <p>We thought weekends deserved better.</p>
            <p>Meet Sidequest Socials — a community built around trying new things, learning real-world skills, and meeting interesting people through unforgettable offline experiences.</p>
            <p>Come solo, bring your gang, or drag your favourite person along.</p>
            <p>We&apos;re kicking things off in Delhi NCR, but we&apos;re not stopping there. More cities, more experiences, more stories.</p>
            <p>No boring classes. No awkward networking. Just really good stories waiting to happen.</p>
          </div>
          <div className="button-row">
            <PrimaryButton to="/quests">Explore Quests</PrimaryButton>
            <PrimaryButton to="/how-it-works" variant="outline">How it works</PrimaryButton>
          </div>
        </div>
        <div className="about-art">
          <MascotIllustration pose="wave" priority />
          <span className="about-sticker about-sticker-lime" aria-hidden="true">IRL &gt; URL</span>
          <span className="about-sticker about-sticker-orange" aria-hidden="true">Weekend mode on</span>
        </div>
      </div>
    </section>

    <section className="section about-why" aria-labelledby="about-why-title">
      <div className="shell about-split">
        <h2 id="about-why-title">Why we <em>exist.</em></h2>
        <div className="about-copy">
          <p>It’s easy to end up doing the same thing every weekend. Someone drops “plan?” in the group chat, and you wind up at the same table having the same conversation.</p>
          <p>A side quest gives you something to do together. You can work with your hands, try a skill you’ve been curious about, and meet people while you’re at it.</p>
        </div>
      </div>
    </section>

    <section className="section shell" aria-labelledby="about-pillars-title">
      <h2 id="about-pillars-title">What makes a sidequest <em>different?</em></h2>
      <div className="about-pillars">
        {pillars.map(({ title, icon: Icon, copy }) => <Reveal className="about-pillar" key={title}>
          <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{copy}</p>
        </Reveal>)}
      </div>
    </section>

    <section className="shell about-launch" aria-labelledby="about-launch-title">
      <div className="about-split">
        <h2 id="about-launch-title">We’re just <em>getting started.</em></h2>
        <p>Delhi NCR is our first launch market. As we grow, we want to bring hands-on sidequests to more cities across India and build a local community wherever we go.</p>
      </div>
    </section>

    <section className="section final-cta about-cta" aria-labelledby="about-cta-title">
      <div className="shell">
        <h2 id="about-cta-title">Your next story starts offline.</h2>
        <PrimaryButton to="/quests">Explore Quests</PrimaryButton>
      </div>
    </section>
  </article>
}
