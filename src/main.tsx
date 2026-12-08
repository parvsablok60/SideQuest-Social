import { Component, StrictMode, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import '@fontsource-variable/outfit'
import '@fontsource-variable/space-grotesk'
import './styles/site.css'
import { Footer, Navbar } from './components/Layout'
import { Home } from './pages/Home'
import { Explore } from './pages/Explore'
import { QuestDetail } from './pages/QuestDetail'
import { ContactPage, FAQPage, NotFound, Policy, policies } from './pages/Info'
import { About } from './pages/About'
import { HowItWorks } from './pages/HowItWorks'
import { BookingPage, BookingStatusPage } from './pages/Booking'
import { BookingAdmin } from './pages/BookingAdmin'
import { httpsUrl, quests } from './data/quests'

const titles: Record<string, string> = { '/quests': 'Explore Quests', '/how-it-works': 'How It Works', '/about': 'About', '/faq': 'FAQ', '/contact': 'Contact Us', ...Object.fromEntries(Object.entries(policies).map(([slug, value]) => [`/${slug}`, value[0]])) }
const tagline = 'Your weekends need a side quest'
const description = 'Try hands-on experiences, learn real-world skills, and meet new people with Sidequest Socials.'
const siteUrl = httpsUrl(import.meta.env.VITE_SITE_URL)

function RouteEffects() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef(pathname)
  useEffect(() => {
    const pagePath = pathname.replace(/\/$/, '') || '/'
    const quest = quests.find(item => pagePath === `/quests/${item.slug}`)
    const bookingTitle = pagePath === '/admin/bookings' ? 'Manage bookings'
      : pagePath.startsWith('/bookings/') ? 'Booking status'
      : /^\/quests\/[^/]+\/book$/.test(pagePath) ? 'Book your quest' : undefined
    const pageTitle = titles[pagePath] ?? quest?.title ?? bookingTitle ?? 'Page not found'
    document.querySelector('meta[name="robots"]')?.remove()
    if (bookingTitle) {
      const robots = document.createElement('meta')
      robots.name = 'robots'
      robots.content = 'noindex'
      document.head.append(robots)
    }
    const title = pagePath === '/' ? `Sidequest Socials — ${tagline}` : `${pageTitle} | Sidequest Socials`
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', quest?.shortDescription ?? description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', quest?.shortDescription ?? description)
    if (siteUrl) document.querySelector('meta[property="og:image"]')?.setAttribute('content', new URL('/brand-share.webp', siteUrl).href)
    const frame = requestAnimationFrame(() => {
      const target = hash ? document.getElementById(hash.slice(1)) : null
      if (target) {
        const heading = target.querySelector<HTMLElement>('h2') ?? target
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
        target.scrollIntoView()
      } else {
        if (previousPath.current !== pathname) {
          const heading = document.querySelector<HTMLElement>('#content h1')
          if (heading) {
            heading.tabIndex = -1
            heading.focus({ preventScroll: true })
          }
        }
        if (navigationType === 'PUSH') window.scrollTo(0, 0)
      }
      previousPath.current = pathname
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash, navigationType])
  return null
}

class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <main className="section shell page"><h1>Couldn’t load this page.</h1><a className="button primary" href="/">Back to home</a></main>
  }
}

createRoot(document.getElementById('root')!).render(<StrictMode><PageErrorBoundary><BrowserRouter>
  <RouteEffects />
  <a href="#content" className="skip-link">Skip to content</a>
  <Navbar />
  <main id="content" tabIndex={-1}><Routes>
    <Route index element={<Home />} />
    <Route path="/quests" element={<Explore />} />
    <Route path="/quests/:slug" element={<QuestDetail />} />
    <Route path="/quests/:slug/book" element={<BookingPage />} />
    <Route path="/bookings/:token" element={<BookingStatusPage />} />
    <Route path="/admin/bookings" element={<BookingAdmin />} />
    <Route path="/how-it-works" element={<HowItWorks />} />
    <Route path="/about" element={<About />} />
    <Route path="/faq" element={<FAQPage />} />
    <Route path="/contact" element={<ContactPage />} />
    {(Object.keys(policies) as (keyof typeof policies)[]).map(key => <Route key={key} path={`/${key}`} element={<Policy name={key} />} />)}
    <Route path="*" element={<NotFound />} />
  </Routes></main>
  <Footer />
</BrowserRouter></PageErrorBoundary></StrictMode>)
