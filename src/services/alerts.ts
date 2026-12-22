import type { Data, Role } from '../types/model'
import { matches, stock, today } from '../utils/format'
import { quoteState } from './operations'
export function alerts(d: Data, b: string, role: Role, user: string) {
  const can = (k: string) => d.permissions[role].includes(k),
    out: { id: string; title: string; text: string; link: string }[] = []
  if (can('productos'))
    for (const p of d.products)
      if (p.active && stock(p, b) <= p.min)
        out.push({
          id: 'p' + b + p.id + stock(p, b),
          title: stock(p, b) ? 'Stock bajo' : 'Agotado',
          text: p.name + ' · ' + stock(p, b) + ' uds.',
          link: 'productos',
        })
  if (can('cotizaciones'))
    for (const q of d.quotes)
      if (matches(q, b) && quoteState(q, today()) === 'Vencida')
        out.push({ id: q.id, title: 'Cotización vencida', text: q.id, link: 'cotizaciones' })
  for (const a of d.accounts)
    if (!a.paid && matches(a, b) && can(a.kind.toLowerCase()))
      out.push({
        id: a.id,
        title: 'Por ' + a.kind.toLowerCase(),
        text: a.note + ' · ' + a.due,
        link: a.kind.toLowerCase(),
      })
  const links: Record<string, string> = {
    'Nueva venta': 'ventas',
    'Compra recibida': 'compras',
    'Apertura de caja': 'caja',
    'Cierre de caja': 'caja',
  }
  for (const a of d.log
    .filter((a) => matches(a, b) && can(links[a.action]) && (role !== 'Vendedor' || user === a.user))
    .slice(0, 10))
    out.push({ id: a.id, title: a.action, text: a.note, link: links[a.action] })
  return out
    .map((a) => ({ ...a, read: d.read.includes(user + a.id) }))
    .sort((a, b) => Number(a.read) - Number(b.read))
}
