import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Asterisk } from 'lucide-react'
import { categories } from '../data/quests'

export function CategoryMarquee() {
  const viewport = useRef<HTMLDivElement>(null)
  const sample = useRef<HTMLUListElement>(null)
  const [layout, setLayout] = useState({ copies: 1, duration: 32 })

  useEffect(() => {
    if (!viewport.current || !sample.current) return
    const view = viewport.current
    const row = sample.current
    const measure = () => {
      const rowWidth = row.getBoundingClientRect().width
      if (!rowWidth) return
      const copies = Math.max(1, Math.ceil(view.clientWidth / rowWidth))
      const duration = copies * rowWidth / 55
      setLayout(current => current.copies === copies && current.duration === duration ? current : { copies, duration })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(view)
    observer.observe(row)
    return () => observer.disconnect()
  }, [])

  return <div className="marquee">
    <div ref={viewport} className="marquee-window" role="region" aria-label="Possible quest categories" tabIndex={0}>
      <div className="marquee-track" style={{ '--marquee-duration': `${layout.duration}s` } as CSSProperties}>
        {[0, 1].map(group => <div className="marquee-group" key={group}>
          {Array.from({ length: layout.copies }, (_, copy) => {
            const original = group === 0 && copy === 0
            return <ul key={copy} ref={original ? sample : undefined} aria-hidden={original ? undefined : true}>
              {categories.map(category => <li key={category}>{category}<Asterisk size={20} aria-hidden="true" /></li>)}
            </ul>
          })}
        </div>)}
      </div>
    </div>
  </div>
}
