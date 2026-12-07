import { Plus } from 'lucide-react'
import { faqs } from '../data/faq'

export function FAQAccordion({ limit = faqs.length }: { limit?: number }) {
  return <div className="accordion">{faqs.slice(0, limit).map(([question, answer]) => <details key={question}><summary>{question}<Plus size={21} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div>
}
