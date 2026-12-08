import { ArrowUpRight, Instagram, Mail } from 'lucide-react'
import { FAQMascot, MascotIllustration, PrimaryButton } from '../components/Brand'
import { FAQAccordion } from '../components/FAQAccordion'
import { PageBackLink } from '../components/PageBackLink'
import { contact, instagram } from '../data/quests'

export const policies = {
  privacy: ['Privacy Policy', 'We’re preparing details about what information we collect, how we use it, and who to contact with privacy questions.'],
  terms: ['Terms', 'We’re preparing participation and booking terms for Sidequest Socials experiences.'],
  refund: ['Refund Policy', 'Cancellation, transfer and refund terms are awaiting approval. Check the applicable terms before booking when tickets open.'],
} as const

export function FAQPage() {
  return <section className="section shell page faq-page">
    <PageBackLink />
    <div className="faq-layout">
      <div className="faq-content">
        <p className="eyebrow">FAQ</p><h1>What’s the <em>scene?</em></h1><p className="page-lede">What to know before your first side quest.</p>
        <FAQAccordion />
        <div className="guide-actions"><PrimaryButton to="/quests">Explore Quests</PrimaryButton></div>
      </div>
      <aside className="faq-help" aria-labelledby="faq-help-title">
        <FAQMascot />
        <h2 id="faq-help-title">Still got a question?</h2>
        <PrimaryButton to="/contact">Contact Us</PrimaryButton>
      </aside>
    </div>
  </section>
}

export function ContactPage() {
  return <section className="section shell page contact-page">
    <PageBackLink />
    <h1>Contact <em>Us</em></h1>
    <p className="page-lede">Have a question about a quest, need help with a booking, or want to work together? Drop us a line.</p>
    <ul className="contact-options" aria-label="Ways to reach us">
      <li>
        <a className="contact-card" href={`mailto:${contact}`}>
          <span className="contact-icon"><Mail size={24} aria-hidden="true" /></span>
          <span className="contact-card-copy"><strong>Email us</strong><span>{contact}</span></span>
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
      </li>
      <li>
        <a className="contact-card" href={instagram}>
          <span className="contact-icon"><Instagram size={24} aria-hidden="true" /></span>
          <span className="contact-card-copy"><strong>Message us on Instagram</strong></span>
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
      </li>
    </ul>
    <PrimaryButton to="/faq" variant="outline">Read the FAQs</PrimaryButton>
  </section>
}

export function Policy({ name }: { name: keyof typeof policies }) {
  const [title, content] = policies[name]
  return <section className="section shell page policy-page">
    <PageBackLink />
    <p className="eyebrow">Draft · Pending approval</p><h1>{title}</h1><p className="page-lede">{content}</p><PrimaryButton to="/faq" variant="outline">Visit the FAQ</PrimaryButton>
  </section>
}

export function NotFound() {
  return <section className="section shell page not-found">
    <MascotIllustration decorative /><p className="eyebrow">404</p><h1>Wrong <em>turn?</em></h1><p>We couldn’t find that page.</p>
    <div className="button-row"><PrimaryButton to="/">Back to home</PrimaryButton><PrimaryButton to="/quests" variant="outline">Explore Quests</PrimaryButton></div>
  </section>
}
