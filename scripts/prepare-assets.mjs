import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

await mkdir('public', { recursive: true })
const reference = 'sidequest_brand_reference.png'

function clearPaperBackground(data, width, height, ignored = () => false) {
  const queue = []
  function visit(x, y) {
    const offset = (y * width + x) * 4
    const [r, g, b, alpha] = data.subarray(offset, offset + 4)
    if (!alpha) return
    if (!ignored(x, y) && !(r > 225 && g > 214 && b > 195 && r - b < 38)) return
    data[offset + 3] = 0
    queue.push(y * width + x)
  }
  for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1) }
  for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y) }
  for (let index = 0; index < queue.length; index++) {
    const x = queue[index] % width
    const y = Math.floor(queue[index] / width)
    if (x) visit(x - 1, y)
    if (x + 1 < width) visit(x + 1, y)
    if (y) visit(x, y - 1)
    if (y + 1 < height) visit(x, y + 1)
  }
}

async function cutout(name, region, ignored, widths, source = reference) {
  const { data, info } = await sharp(source).extract(region).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  clearPaperBackground(data, info.width, info.height, (x, y) => ignored(x + region.left, y + region.top))
  for (const [suffix, targetWidth] of widths) {
    await sharp(data, { raw: info }).resize({ width: targetWidth }).webp({ quality: 92, alphaQuality: 100 }).toFile(`public/${name}${suffix}.webp`)
  }
}

await cutout('mascot', { left: 329, top: 53, width: 543, height: 449 }, (x, y) => (x < 393 && y > 473) || (x < 444 && y > 491), [['', 543], ['-icon', 150]])
await cutout('wordmark', { left: 234, top: 458, width: 727, height: 285 }, (x, y) => x > 391 && x < 869 && y < 501, [['', 440]])

const { data: wordmark, info: wordmarkInfo } = await sharp('public/wordmark.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const { width: wordmarkWidth, height: wordmarkHeight } = wordmarkInfo
for (let x = 0; x < wordmarkWidth; x++) {
  let abovePlaque = true
  for (let y = 0; y < wordmarkHeight; y++) {
    const offset = (y * wordmarkWidth + x) * 4
    const [r, g, b, alpha] = wordmark.subarray(offset, offset + 4)
    if (!alpha) continue
    if (b > 100 && b - r > 23 && r - g > 18) abovePlaque = false
    if (abovePlaque && r > 225 && g > 210 && b > 193 && r - b < 38) {
      // Clear the paper inside enclosed letter shapes while keeping the Socials lettering.
      wordmark[offset + 3] = 0
      continue
    }
    // Lift the dark lettering to cream while keeping the purple plaque and yellow accents.
    const ink = Math.max(0, Math.min(1, (110 - Math.max(r, g, b)) / 44))
    wordmark[offset] = Math.round(r + (255 - r) * ink)
    wordmark[offset + 1] = Math.round(g + (248 - g) * ink)
    wordmark[offset + 2] = Math.round(b + (240 - b) * ink)
  }
}
await sharp(wordmark, { raw: wordmarkInfo })
  .webp({ quality: 93, alphaQuality: 100 })
  .toFile('public/wordmark-dark.webp')

await cutout('mascot-phone', { left: 0, top: 103, width: 411, height: 416 }, () => false, [['', 411]], 'Animated Ghost Mascot Scrolling Phone Loop.gif')
await sharp(reference).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 88 }).toFile('public/brand-share.webp')

const walkCycle = 'Animated Ghost Backpacker Walk Cycle-6.gif'
await sharp(walkCycle, { animated: true }).resize(336)
  .webp({ quality: 88, alphaQuality: 100, loop: 3 })
  .toFile('public/mascot-walk.webp')
await sharp(walkCycle).resize(336)
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile('public/mascot-walk-still.webp')

const faqJourney = sharp('FAQ Reading Journey Animation.gif', { animated: true })
const { pageHeight, pages, delay } = await faqJourney.metadata()
const { data: faqFrames, info: faqInfo } = await faqJourney.ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const frameSize = faqInfo.width * pageHeight * faqInfo.channels
for (let frame = 0; frame < pages; frame++) {
  clearPaperBackground(faqFrames.subarray(frame * frameSize, (frame + 1) * frameSize), faqInfo.width, pageHeight)
}
await sharp(faqFrames, { animated: true, raw: { ...faqInfo, pageHeight } }).resize(480)
  .webp({ quality: 88, alphaQuality: 100, loop: 0, delay })
  .toFile('public/mascot-faq-reading.webp')
await sharp(faqFrames.subarray(0, frameSize), { raw: { width: faqInfo.width, height: pageHeight, channels: faqInfo.channels } }).resize(480)
  .webp({ quality: 88, alphaQuality: 100 })
  .toFile('public/mascot-faq-reading-still.webp')
