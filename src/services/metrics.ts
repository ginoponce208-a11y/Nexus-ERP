import { differenceInCalendarDays } from 'date-fns'
import type { Data, Period, Sale } from '../types/model'
import { methods } from '../types/model'
import { label, matches, shift, show, stock, sum, within } from '../utils/format'
import { get, totals } from './operations'
export type Pair = [string, number]
export const revenue = (s: Sale[]) => sum(s, (x) => x.total)
export const gross = (s: Sale[]) => sum(s, (x) => totals(x).profit)
export const salesOf = (d: Data, b: string, p?: Period) =>
  d.sales.filter((s) => s.status === 'Completada' && matches(s, b) && (!p || within(s.date, p)))
export const delta = (value: number, old: number) => (old ? ((value - old) / Math.abs(old)) * 100 : null)
export const span = (p: Period) =>
  differenceInCalendarDays(new Date(p.end + 'T12:00'), new Date(p.start + 'T12:00')) + 1
export const previous = (p: Period) => ({ start: shift(p.start, -span(p)), end: shift(p.start, -1) })
export function group<T>(data: T[], key: (t: T) => string, val: (t: T) => number): Pair[] {
  const map = new Map<string, number>()
  for (const x of data) map.set(key(x), (map.get(key(x)) || 0) + val(x))
  return [...map].sort((a, b) => b[1] - a[1])
}
export function metrics(d: Data, b: string, p: Period) {
  const sales = salesOf(d, b, p),
    flows = d.flows.filter((x) => matches(x, b) && within(x.date, p)),
    lines = sales.flatMap((s) => s.lines)
  const income = sum(flows, (x) => (x.kind === 'Ingreso' ? x.amount : 0)),
    expenses = -sum(flows, (x) => (x.kind === 'Gasto' ? x.amount : 0))
  const branches = group(
      sales,
      (s) => label(d.branches, s.branch),
      (s) => s.total,
    ),
    sellers = group(
      sales,
      (s) => label(d.staff, s.user),
      (s) => s.total,
    )
  // Allocate the final cent residual to the last line of each sale.
  const allocated = sales.flatMap((s) => {
    let remaining = s.total,
      base = totals(s).base
    return s.lines.map((l) => {
      const weight = l.qty * l.price
      const amount =
        base === weight
          ? remaining
          : Number((BigInt(remaining) * BigInt(weight) + BigInt(Math.floor(base / 2))) / BigInt(base))
      base -= weight
      remaining -= amount
      return { category: get(d.products, l.product).category, amount }
    })
  })
  const categories = group(
    allocated,
    (l) => l.category,
    (l) => l.amount,
  )
  const products = group(
    lines,
    (l) => label(d.products, l.product),
    (l) => l.qty,
  )
  const payments: Pair[] = methods.map((m) => [m, sum(sales, (s) => s.payments[m] || 0)])
  const count = span(p),
    hour = count === 1,
    month = count > 62,
    key = (date: string) => date.slice(0, hour ? 13 : month ? 7 : 10)
  const keys = new Set<string>()
  for (let i = 0; i < (hour ? 24 : Math.min(count, 3660)); i++)
    keys.add(hour ? p.start + 'T' + String(i).padStart(2, '0') : key(shift(p.start, i)))
  const points = [...keys].map((t) => {
    const data = sales.filter((s) => key(s.date) === t),
      f = flows.filter((x) => key(x.date) === t)
    return {
      name: hour ? t.slice(-2) + 'h' : month ? show(t + '-01', 'MMM yy') : show(t, 'dd MMM'),
      ventas: revenue(data),
      ganancia: gross(data),
      ingresos: sum(f, (x) => Math.max(x.amount, 0)),
      egresos: sum(f, (x) => Math.max(-x.amount, 0)),
    }
  })
  return {
    sales,
    flows,
    branches,
    sellers,
    categories,
    products,
    payments,
    points,
    income,
    expenses,
    revenue: revenue(sales),
    gross: gross(sales),
    net: gross(sales) + income - expenses,
    cash: sum(flows, (x) => x.amount),
    low: d.products.filter((x) => x.active && stock(x, b) <= x.min),
  }
}
export function demand(d: Data, b: string, p: Period) {
  const sold = salesOf(d, b, p).flatMap((x) => x.lines)
  return d.products
    .filter((x) => x.active)
    .map((x) => {
      const units = sum(sold, (l) => (l.product === x.id ? l.qty : 0)),
        balance = stock(x, b),
        need = Math.max(0, Math.ceil((units * 30) / span(p)) + x.min - balance)
      return { x, units, balance, need }
    })
    .sort((a, b) => b.units - a.units)
}
