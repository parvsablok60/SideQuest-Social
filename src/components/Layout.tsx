import { useState } from 'react'
import { Instagram, Mail, MapPin, Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { contact, instagram } from '../data/quests'
import { Brand, PrimaryButton } from './Brand'
import { ThemeToggle } from './ThemeToggle'

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  return <header className="site-header" onKeyDown={event => {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      document.getElementById('menu-toggle')?.focus()
    }
  }}>
    <div className="shell nav-wrap">
      <Brand onClick={() => setMenuOpen(false)} />
      <button id="menu-toggle" type="button" className="menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="site-nav" onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <X /> : <Menu />}
      </button>
      <nav className={menuOpen ? 'site-nav is-open' : 'site-nav'} id="site-nav" aria-label="Main">
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/quests" onClick={() => setMenuOpen(false)}>Explore Quests</NavLink>
        <NavLink to="/how-it-works" onClick={() => setMenuOpen(false)}>How It Works</NavLink>
        <NavLink to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
        <NavLink to="/faq" onClick={() => setMenuOpen(false)}>FAQ</NavLink>
        <a className="instagram-link" aria-label="Sidequest Socials on Instagram" href={instagram} onClick={() => setMenuOpen(false)}><Instagram size={20} /></a>
      </nav>
      <div className="nav-cta"><PrimaryButton to="/quests" variant="dark">Find Your Quest</PrimaryButton></div>
      <ThemeToggle />
    </div>
  </header>
}

export function Footer() {
  return <footer className="site-footer">
    <div className="shell">
      <div className="footer-grid">
        <div className="footer-intro">
          <Brand />
          <p><strong>Real experiences. Better weekends.</strong><br />Try new things and meet people IRL. Starting in Delhi NCR, with more cities to come.</p>
        </div>
        <nav className="footer-links" aria-labelledby="footer-explore">
          <h2 id="footer-explore">Explore</h2>
          <ul>
            <li><Link to="/quests">Side Quests</Link></li>
            <li><Link to="/how-it-works">How It Works</Link></li>
            <li><Link to="/about">About Us</Link></li>
          </ul>
        </nav>
        <nav className="footer-links" aria-labelledby="footer-support">
          <h2 id="footer-support">Support</h2>
          <ul>
            <li><Link to="/faq">FAQs</Link></li>
            <li><a href={instagram}>Contact Us</a></li>
            <li><Link to="/terms">Terms of Service</Link></li>
            <li><Link to="/privacy">Privacy Policy</Link></li>
            <li><Link to="/refund">Refund Policy</Link></li>
          </ul>
        </nav>
        <div className="footer-connect">
          <h2>Connect</h2>
          <div className="footer-socials">
            <a href={instagram} aria-label="Sidequest Socials on Instagram"><Instagram size={19} aria-hidden="true" /></a>
            {contact && <a href={`mailto:${contact}`} aria-label="Email Sidequest Socials"><Mail size={19} aria-hidden="true" /></a>}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Sidequest Socials</span>
        <span className="footer-location"><MapPin size={16} aria-hidden="true" /> First launch · Delhi NCR</span>
      </div>
    </div>
  </footer>
}
