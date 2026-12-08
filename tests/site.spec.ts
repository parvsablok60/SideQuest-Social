import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test('landing cards and guide links lead to dedicated pages with clear routes home', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const main = page.getByRole('main')
  const nav = page.getByRole('navigation', { name: 'Main', exact: true })
  const homeLink = nav.getByRole('link', { name: 'Home' })
  await expect(homeLink).toHaveAttribute('aria-current', 'page')
  await expect(homeLink).toHaveCSS('text-decoration-color', 'rgb(188, 85, 0)')

  const hero = main.getByRole('region', { name: /Your weekends/ })
  await expect(hero.getByRole('link', { name: 'Build Something IRL' })).toHaveAttribute('href', '/quests/build-something-irl')
  await expect(hero.getByRole('navigation', { name: 'Adventure signpost' })).toBeHidden()
  await expect(main.getByRole('navigation', { name: 'Ways to get started' }).getByRole('link', { name: 'Meet new people' })).toHaveAttribute('href', '/how-it-works#show-up')
  const questCover = main.locator('.home-quests').getByRole('link', { name: /^Build Something IRL/ }).locator('.quest-cover')
  await questCover.scrollIntoViewIfNeeded()
  const image = questCover.getByRole('img', { name: /smoothing a clamped pine board/ })
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
  await expect(questCover.getByText('Illustrative image')).toHaveCount(0)
  await questCover.click()
  await expect(page).toHaveURL(/\/quests\/build-something-irl$/)
  await expect(main.getByText('Illustrative image', { exact: true })).toHaveCount(0)
  await expect(main.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(nav.getByRole('link', { name: 'Explore Quests' })).toHaveAttribute('aria-current', 'page')
  await main.getByRole('link', { name: 'Back to quests' }).click()
  await expect(page).toHaveURL(/\/quests$/)
  await main.getByRole('link', { name: 'Back to home' }).click()
  await expect(page).toHaveURL(/\/$/)

  await main.getByRole('link', { name: /^Show up & vibe/ }).click()
  await expect(page).toHaveURL(/\/how-it-works#show-up$/)
  const step = main.getByRole('heading', { name: 'Show up & vibe' })
  await expect(step).toBeFocused()
  expect((await step.boundingBox())?.y).toBeGreaterThanOrEqual(79)
  const nextQuest = main.getByRole('complementary', { name: 'Your next quest' })
  await expect(nextQuest.getByRole('link', { name: /^Build Something IRL/ })).toHaveAttribute('href', '/quests/build-something-irl')
  await expect(nav.getByRole('link', { name: 'How It Works' })).toHaveAttribute('aria-current', 'page')
  await main.getByRole('link', { name: 'Read the FAQs' }).click()
  await expect(page).toHaveURL(/\/faq$/)
  await expect(main.getByText('Where are events held?', { exact: true })).toBeVisible()
  const faqHelp = main.getByRole('complementary', { name: 'Still got a question?' })
  const faqMascot = faqHelp.locator('img')
  const currentFaqImage = () => faqMascot.evaluate((img: HTMLImageElement) => img.currentSrc)
  await expect.poll(currentFaqImage).toMatch(/\/mascot-faq-reading\.webp$/)
  await expect.poll(() => faqMascot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(currentFaqImage).toMatch(/\/mascot-faq-reading-still\.webp$/)
  await faqHelp.getByRole('link', { name: 'Contact Us' }).click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(main.getByRole('heading', { name: 'Contact Us', level: 1 })).toBeFocused()
  await expect(page).toHaveTitle('Contact Us | Sidequest Socials')
  const contactHref = await main.getByRole('link', { name: /^Email us/ }).getAttribute('href')
  expect(contactHref).toMatch(/^mailto:.+@.+$/)
  const instagramHref = await main.getByRole('link', { name: 'Message us on Instagram' }).getAttribute('href')
  expect(instagramHref).toMatch(/^https:\/\//)
  await main.getByRole('link', { name: 'Read the FAQs' }).click()
  await expect(page).toHaveURL(/\/faq$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/contact$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/faq$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/how-it-works#show-up$/)

  const footer = page.getByRole('contentinfo')
  const instagram = footer.getByRole('link', { name: 'Sidequest Socials on Instagram' })
  const support = footer.getByRole('navigation', { name: 'Support' })
  await expect(support.locator('a[href^="mailto:"]')).toHaveCount(0)
  await expect(instagram).toHaveAttribute('href', instagramHref ?? '')
  await support.getByRole('link', { name: 'Contact Us' }).click()
  await expect(page).toHaveURL(/\/contact$/)
  await expect(support.getByRole('link', { name: 'Contact Us' })).toHaveAttribute('aria-current', 'page')
  await main.getByRole('link', { name: 'Back to home' }).click()
  await expect(page).toHaveURL(/\/$/)
  await support.getByRole('link', { name: 'FAQs' }).click()
  await expect(page).toHaveURL(/\/faq$/)
  await footer.getByRole('link', { name: 'About Us' }).click()
  await expect(page).toHaveURL(/\/about$/)
  const wave = main.getByRole('img', { name: /waving hello/ })
  await expect.poll(() => wave.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expect(main.getByRole('heading', { name: 'Less scrolling. More doing.' })).toBeVisible()
  await expect(main.getByRole('heading', { name: 'Why we exist.' })).toBeVisible()
  for (const pillar of ['Try Something New', 'Meet New People', 'Make Better Memories']) {
    await expect(main.getByRole('heading', { name: pillar })).toBeVisible()
  }
  await expect(main.getByText(/Delhi NCR is our first launch market/)).toBeVisible()
  const aboutCta = main.getByRole('region', { name: 'Your next story starts offline.' })
  await aboutCta.getByRole('link', { name: 'Explore Quests' }).click()
  await expect(page).toHaveURL(/\/quests$/)
})

test('dark hero signpost links work on mobile and desktop', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const signpost = page.getByRole('navigation', { name: 'Adventure signpost' })
    await expect(signpost.getByRole('link', { name: 'Explore Quests' })).toHaveAttribute('href', '/quests')
    await expect(signpost.getByRole('link', { name: 'How It Works' })).toHaveAttribute('href', '/how-it-works')
    await expect(page.locator('.hero-sunset')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Possible quest categories' }).locator('.marquee-track')).toHaveCSS('animation-iteration-count', 'infinite')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await signpost.getByRole('link', { name: 'FAQ' }).click()
    await expect(page).toHaveURL(/\/faq$/)
  }
})

test('walking and FAQ mascots loop after scrolling and respect reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 650 })
  const animations = [
    { path: '/', selector: '.walking-mascot img', name: 'walk' },
    { path: '/faq', selector: '.faq-help-art img', name: 'faq-reading' },
  ]

  for (const { path, selector, name } of animations) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(path)
    const mascot = page.locator(selector)
    await mascot.scrollIntoViewIfNeeded()
    const currentImage = () => mascot.evaluate((img: HTMLImageElement) => img.currentSrc)
    const still = new URL(`/mascot-${name}-still.webp`, page.url()).href
    const animation = new URL(`/mascot-${name}.webp`, page.url()).href
    await expect.poll(currentImage).toBe(still)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect.poll(currentImage).toBe(animation)
    await expect.poll(() => mascot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)

    const response = await page.request.get(animation)
    await expect(response).toBeOK()
    const { pages, loop } = await sharp(await response.body()).metadata()
    expect(pages).toBeGreaterThan(1)
    expect(loop).toBe(0)

    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(mascot).not.toBeInViewport()
    await expect.poll(currentImage).toBe(animation)
    await mascot.scrollIntoViewIfNeeded()
    await expect(mascot).toBeInViewport({ ratio: 0.65 })
    await expect.poll(currentImage).toBe(animation)
  }
})

test('draft checkout is closed and the booking status page reads the backend', async ({ page }) => {
  await page.goto('/quests/build-something-irl/book')
  await expect(page.getByRole('heading', { name: 'Bookings are coming.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue to Razorpay' })).toHaveCount(0)
  const token = '12995721-9682-42b3-b812-1206c01899ca'
  await page.route(`**/api/bookings/${token}`, route => route.fulfill({ json: {
    id: 'test-booking', status: 'confirmed', quest: 'build-something-irl', title: 'Test quest',
    startsAt: '2030-01-01T12:00:00Z', venue: 'Test venue', quantity: 2, amount: 20000, checkoutUrl: null,
  } }))
  await page.goto(`/bookings/${token}`)
  await expect(page.getByRole('heading', { name: 'You’re booked.' })).toBeVisible()
  await expect(page.getByText('test-booking')).toBeVisible()
})

test('category strip fills a wide viewport and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 3440, height: 1050 })
  await page.goto('/')
  const heroMascot = page.locator('.hero-mascot img')
  await expect.poll(() => heroMascot.evaluate((img: HTMLImageElement) =>
    img.naturalWidth > 0 && img.offsetWidth <= img.naturalWidth,
  )).toBe(true)
  await page.evaluate(() => document.fonts.ready)
  const strip = page.getByRole('region', { name: 'Possible quest categories' })
  const track = strip.locator('.marquee-track')
  await expect.poll(() => strip.evaluate(element =>
    (element.querySelector('.marquee-group')?.getBoundingClientRect().width ?? 0) >= element.clientWidth,
  )).toBe(true)
  await expect(track).toHaveCSS('animation-iteration-count', 'infinite')
  await expect(track).toHaveCSS('animation-play-state', 'running')
  await expect(page.getByRole('button', { name: /(?:pause|play) category strip/i })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(3440)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(track).toHaveCSS('animation-name', 'none')
})

test('theme follows the device until changed and remembers a choice', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const root = page.locator('html')
  const headerBrand = page.getByRole('banner').getByRole('link', { name: 'Sidequest Socials home' })
  const wordmark = headerBrand.locator('.brand-wordmark')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  const selection = await page.locator('.hero-lede').evaluate(element => {
    const { color, backgroundColor } = getComputedStyle(element, '::selection')
    return { color, backgroundColor }
  })
  expect(selection).toEqual({ color: 'rgb(27, 16, 48)', backgroundColor: 'rgb(217, 255, 105)' })
  await expect(headerBrand).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(wordmark).toHaveCSS('background-image', /wordmark-dark\.webp/)
  const lightButton = page.getByRole('button', { name: 'Switch to light theme' })
  await lightButton.focus()
  await lightButton.press('Enter')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await expect(wordmark).toHaveCSS('background-image', /wordmark\.webp/)
  await page.reload()
  await expect(root).toHaveAttribute('data-theme', 'light')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Explore Quests' }).click()
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await expect(root).toHaveCSS('background-color', 'rgb(23, 16, 33)')
  await expect(page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Explore Quests' })).toHaveCSS('text-decoration-color', 'rgb(255, 154, 69)')
  const search = page.getByRole('searchbox')
  await search.focus()
  await expect(search).toHaveCSS('outline-style', 'none')
  await expect(page.locator('.search-box')).toHaveCSS('outline-offset', '-2px')
  await expect(page.locator('.search-box')).toHaveCSS('outline-color', 'rgb(209, 173, 255)')
  for (const label of ['Category', 'Status']) {
    const dropdown = page.getByRole('combobox', { name: label })
    await dropdown.focus()
    await expect(dropdown).toHaveCSS('outline-offset', '-2px')
    await expect(dropdown).toHaveCSS('outline-color', 'rgb(209, 173, 255)')
  }
})

test.describe('high-density screens', () => {
  test.use({ deviceScaleFactor: 2 })

  test('quest cover picks an image sized for mobile and desktop', async ({ page }) => {
    const image = page.getByRole('img', { name: /smoothing a clamped pine board/ })
    for (const [width, file] of [[390, 'quest-001-woodworking.webp'], [1440, 'quest-001-woodworking-large.webp']] as const) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/quests/build-something-irl')
      await image.scrollIntoViewIfNeeded()
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => new URL(img.currentSrc || img.src).pathname)).toBe(`/${file}`)
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
  })
})

for (const width of [320, 360, 390, 430, 768, 1024, 1440, 3440]) {
  test(`layout fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 })
    for (const path of ['/', '/quests', '/quests/build-something-irl', '/how-it-works', '/about', '/faq', '/contact', '/privacy']) {
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}

test('mobile navigation, filters, draft booking and FAQ', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  const mascot = page.getByRole('img', { name: /Sidequest ghost/ })
  await expect(mascot).toBeVisible()
  await expect(mascot).toHaveAttribute('src', '/mascot-phone.webp')
  await expect.poll(() => mascot.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Explore Quests' }).click()
  await expect(page).toHaveURL(/\/quests$/)
  await page.getByRole('searchbox').fill('Delhi NCR')
  await expect(page.getByRole('link', { name: /^Build Something IRL/ })).toContainText('Noida, Delhi NCR (planned)')
  await page.getByRole('searchbox').fill('pottery')
  await expect(page.getByRole('heading', { name: 'No quests found' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
  await page.getByLabel('Category').selectOption('Woodworking')
  await page.getByLabel('Status').selectOption('confirmed')
  await expect(page).toHaveURL(/category=Woodworking&status=confirmed/)
  await expect(page.getByRole('heading', { name: 'No quests found' })).toBeVisible()
  await page.getByLabel('Status').selectOption('draft')
  const questCard = page.getByRole('link', { name: /^Build Something IRL/ })
  await questCard.focus()
  await questCard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Build Something IRL' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to quests' }).click()
  await expect(page).toHaveURL(/\/quests\?category=Woodworking&status=draft$/)
  await expect(page.getByLabel('Category')).toHaveValue('Woodworking')
  await questCard.click()
  await expect(page.getByRole('link', { name: 'Book this quest' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Get Updates' }).click()
  await expect(page).toHaveURL(/#updates$/)
  await expect(page.getByRole('heading', { name: 'First quests loading...' })).toBeVisible()
  await page.getByText('Can I come alone?', { exact: true }).click()
  await expect(page.getByText(/Solo participants are welcome/)).toBeVisible()
  await page.getByRole('link', { name: 'View all FAQs' }).click()
  await expect(page).toHaveURL(/\/faq$/)
  await page.goto('/quests/build-something-irl')
  await expect(page.getByRole('link', { name: 'Back to quests' })).toHaveAttribute('href', '/quests')
  await page.goto('/quests/a-missing-quest')
  await expect(page.getByRole('heading', { name: 'Wrong turn?' })).toBeVisible()
  expect(errors).toEqual([])
})
