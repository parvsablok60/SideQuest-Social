import { useRef, type ReactNode } from 'react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const mascotPoses = {
  walking: { src: '/mascot.webp', width: 543, height: 449, action: '' },
  phone: { src: '/mascot-phone.webp', width: 411, height: 416, action: ', looking at a phone' },
  wave: { src: '/mascot-wave.webp', width: 960, height: 960, action: ', waving hello' },
}

export function MascotIllustration({ priority = false, decorative = false, pose = 'walking' }: {
  priority?: boolean
  decorative?: boolean
  pose?: keyof typeof mascotPoses
}) {
  const { src, width, height, action } = mascotPoses[pose]
  const alt = 'Sidequest ghost wearing an orange cap, black sunglasses and a purple backpack'

  return <img className="mascot" src={src} width={width} height={height} decoding="async" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} alt={decorative ? '' : alt + action} />
}

export function MascotSticker() {
  return <span className="mascot-sticker"><MascotIllustration decorative /></span>
}

function AnimatedMascot({ name, width, height, className }: { name: string; width: number; height: number; className: string }) {
  const picture = useRef<HTMLPictureElement>(null)
  const seen = useInView(picture, { once: true, amount: 0.65 })

  return <picture className={className} ref={picture}>
    {seen && <source media="(prefers-reduced-motion: no-preference)" srcSet={`/mascot-${name}.webp`} type="image/webp" />}
    <img className="mascot" src={`/mascot-${name}-still.webp`} width={width} height={height} alt="" loading="lazy" decoding="async" />
  </picture>
}

export function WalkingMascot() {
  return <AnimatedMascot name="walk" width={336} height={336} className="walking-mascot" />
}

export function FAQMascot() {
  return <AnimatedMascot name="faq-reading" width={480} height={484} className="faq-help-art" />
}

export function Brand({ onClick }: { onClick?: () => void }) {
  return <Link to="/" className="brand" aria-label="Sidequest Socials home" onClick={onClick}>
    <img src="/mascot-icon.webp" width="150" height="124" alt="" />
    <span className="brand-wordmark" aria-hidden="true" />
  </Link>
}

export function PrimaryButton({ to, children, variant = 'primary' }: { to: string; children: ReactNode; variant?: 'primary' | 'outline' | 'dark' }) {
  const content = <>{children}<ArrowUpRight size={19} aria-hidden="true" /></>
  return <Link className={`button ${variant}`} to={to}>{content}</Link>
}

export function SectionHeading({ label, children }: { label: string; children: ReactNode }) {
  return <div className="section-heading"><p className="eyebrow">{label}</p><h2>{children}</h2></div>
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reducedMotion = useReducedMotion()
  return <motion.div className={className} initial={reducedMotion ? false : { opacity: 0.88, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.36 }}>{children}</motion.div>
}
