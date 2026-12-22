import { TZDate } from '@date-fns/tz'
import { format, subDays, startOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Period, Product, Entry } from '../types/model'
export const lima = () => new TZDate(Date.now(), 'America/Lima')
export const stamp = () => format(lima(), "yyyy-MM-dd'T'HH:mm:ss.SSS")
export const today = () => stamp().slice(0, 10)
export const day = (d: string) => d.slice(0, 10)
export const shift = (d: string, n: number) =>
  format(subDays(new Date(day(d) + 'T12:00'), -n), 'yyyy-MM-dd')
export const show = (d: string, pattern = 'dd MMM yyyy') =>
  format(new Date(d.length === 10 ? d + 'T12:00' : d), pattern, { locale: es })
export const time = (d: string) => show(d, 'dd MMM yy · HH:mm')
export const periods = [
  'Hoy',
  'Ayer',
  'Últimos 7 días',
  'Últimos 30 días',
  'Este mes',
  'Este año',
  'Personalizado',
]
export function range(index: number, d = today()): Period {
  const start = [
    d,
    shift(d, -1),
    shift(d, -6),
    shift(d, -29),
    d.slice(0, 7) + '-01',
    d.slice(0, 4) + '-01-01',
    format(startOfWeek(new Date(d + 'T12:00'), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
  ][index]
  return { start, end: index === 1 ? start : d }
}
export const within = (date: string, p: Period) => day(date) >= p.start && day(date) <= p.end
export const matches = (e: Pick<Entry, 'branch'>, b: string) => !b || e.branch === b
export const stock = (p: Product, b: string) =>
  b ? p.stock[b] || 0 : sum(Object.values(p.stock), (n) => n)
export const sum = <T>(items: readonly T[], fn: (i: T) => number) => items.reduce((s, i) => s + fn(i), 0)
let symbol = 'S/'
export const currency = (s: string) => {
  symbol = s
}
const nf = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const money = (cents: number) => symbol + ' ' + nf.format(cents / 100)
export function cents(v: string | number) {
  const raw = String(v).trim() || '0'
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(raw))
    throw Error('Ingresa un importe válido de hasta dos decimales.')
  const [whole, frac = ''] = raw.split('.')
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export const initials = (s: string) =>
  s
    .split(' ')
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase()
export const label = (list: { id: string; name: string }[], id: string) =>
  list.find((i) => i.id === id)?.name || 'Público general'
