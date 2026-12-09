export const categories = ['Woodworking', 'DIY skills', 'Cooking', 'Pottery', 'Outdoor challenges', 'Survival skills', 'Creative experiments'] as const
export type Category = (typeof categories)[number]

export interface QuestLocation {
  city: string
  market?: string
  venue?: string
}

export function formatQuestLocation({ city, market, venue }: QuestLocation) {
  return [venue, city, market].filter(Boolean).join(', ')
}

export interface Quest {
  id: string
  slug: string
  title: string
  questNumber: string
  category: Category
  shortDescription: string
  fullDescription: string
  status: 'draft' | 'confirmed'
  location: QuestLocation
  date?: string
  duration: string
  price: string
  coverImage?: { src: string; srcSet?: string; alt: string }
  gallery: { src: string; alt: string }[]
  inclusions: string[]
  learningOutcomes: string[]
  activities: string[]
  capacity?: number
  booking?: { pricePaise: number; startsAt?: string; maxPerBooking?: number }
  bookingUrl?: string
  directionsUrl?: string
  safetyNotes?: string
}

export function httpsUrl(value?: string) {
  if (!value) return
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {
    return
  }
}

export function bookingLink(quest: Quest) {
  return quest.status === 'confirmed' ? httpsUrl(quest.bookingUrl) : undefined
}

const zonedDate = /(?:Z|[+-]\d\d:\d\d)$/

export function managedBooking(quest: Quest) {
  if (quest.status !== 'confirmed' || !quest.booking || !quest.location.venue || !quest.capacity) return
  const { pricePaise, startsAt, maxPerBooking = quest.capacity } = quest.booking
  if (!Number.isSafeInteger(pricePaise) || pricePaise < 100 || !Number.isSafeInteger(quest.capacity) ||
      !Number.isSafeInteger(maxPerBooking) || maxPerBooking < 1 || maxPerBooking > quest.capacity ||
      !Number.isSafeInteger(pricePaise * maxPerBooking) || pricePaise * maxPerBooking > 2_147_483_647 ||
      !startsAt || !zonedDate.test(startsAt) || !(Date.parse(startsAt) > Date.now())) return
  return { pricePaise, startsAt, maxPerBooking, capacity: quest.capacity }
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const formatPaise = (amount: number) => rupees.format(amount / 100)

const questDateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
export const formatQuestStart = (startsAt: string) => `${questDateFormat.format(new Date(startsAt))} IST`

export function questPrice(quest: Quest) {
  return quest.booking ? formatPaise(quest.booking.pricePaise) : quest.price
}

const env = import.meta.env ?? (typeof process === 'undefined' ? {} : process.env)
const venue = env.VITE_QUEST_001_VENUE?.trim()
const startsAt = env.VITE_QUEST_001_STARTS_AT?.trim()
const capacity = Number(env.VITE_QUEST_001_CAPACITY)
const pricePaise = 129_900
const scheduled = Boolean(venue && startsAt && zonedDate.test(startsAt) && Number.isFinite(Date.parse(startsAt)) &&
  Number.isSafeInteger(capacity) && capacity > 0 && pricePaise * capacity <= 2_147_483_647)

export const quests: Quest[] = [{
  id: '001',
  slug: 'build-something-irl',
  title: 'Build Something IRL',
  questNumber: '001',
  category: 'Woodworking',
  shortDescription: 'Get hands-on with wood, try basic tools, and make something yourself.',
  fullDescription: 'A beginner-friendly introduction to woodworking and everyday tool skills. The plan is to take a simple project from raw material to something you made with your own hands.',
  status: scheduled ? 'confirmed' : 'draft',
  location: { city: 'Noida', market: 'Delhi NCR', venue: scheduled ? venue : undefined },
  date: scheduled && startsAt ? formatQuestStart(startsAt) : undefined,
  duration: 'Approx. 2 hours',
  price: formatPaise(pricePaise),
  capacity: scheduled ? capacity : undefined,
  booking: { pricePaise, startsAt: scheduled ? startsAt : undefined },
  coverImage: {
    src: '/quest-001-woodworking.webp',
    srcSet: '/quest-001-woodworking.webp 1000w, /quest-001-woodworking-large.webp 1536w',
    alt: 'Hands smoothing a clamped pine board with a sanding block',
  },
  gallery: [],
  inclusions: [],
  learningOutcomes: ['Get familiar with basic woodworking tools', 'Practise measuring and marking', 'Build confidence working with wood'],
  activities: ['Start with a guided introduction to basic tools', 'Work through a simple build at a beginner-friendly pace'],
  bookingUrl: env.VITE_QUEST_001_BOOKING_URL,
}]

export const instagram = httpsUrl(env.VITE_INSTAGRAM_URL) ?? 'https://www.instagram.com/sidequestafterhrs?jplx=MXB2bWdmc3I5eHJreg=='
export const contact = env.VITE_CONTACT_EMAIL?.trim() || 'letsdosidequest@gmail.com'
