import { ArrowLeft } from 'lucide-react'
import { Link, type To } from 'react-router-dom'

export function PageBackLink({ to = '/', children = 'Back to home' }: { to?: To; children?: string }) {
  return <Link className="text-link back-link" to={to}><ArrowLeft size={18} aria-hidden="true" />{children}</Link>
}
