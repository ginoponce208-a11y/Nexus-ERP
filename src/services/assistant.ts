import type { Data } from '../types/model'
import { day, money, norm, range, shift, show, stock, sum, today } from '../utils/format'
import { demand, metrics, salesOf, type Pair } from './metrics'
export const questions = [
  '¿Cuánto vendimos hoy?',
  '¿Cuál es el producto más vendido?',
  '¿Qué productos tienen poco stock?',
  '¿Cuánto ganamos este mes?',
  '¿Cuál es nuestra mejor sucursal?',
  '¿Qué productos debemos reponer?',
  '¿Qué vendedor tiene mayores ventas?',
  '¿Cuánto gastamos esta semana?',
]
export interface Assistant {
  answer: (d: Data, b: string, text: string) => Promise<{ a: string; values: Pair[] }>
}
export const localAssistant: Assistant = {
  async answer(d, b, text) {
    const q = norm(text),
      idx = q.includes('hoy')
        ? 0
        : q.includes('ayer')
          ? 1
          : q.includes('semana')
            ? 6
            : q.includes('mes')
              ? 4
              : q.includes('ano')
                ? 5
                : 3
    const p = range(idx),
      m = metrics(d, b, p),
      period = ' · ' + show(p.start) + ' – ' + show(p.end)
    let a = '',
      values: Pair[] = []
    if (/stock|agot|repon|reposic|inventario/.test(q)) {
      const restock = /repon|reposic/.test(q)
      values = restock
        ? demand(d, b, range(3))
            .filter((x) => x.need > 0)
            .map((x) => [x.x.name, x.need])
        : m.low.map((x) => [x.name, stock(x, b)])
      a = restock
        ? 'Cantidad sugerida para cubrir 30 días y el mínimo'
        : 'Productos en el mínimo o por debajo · ' + values.length
      a +=
        '\n' +
        (values.map(([k, v]) => k + ' · ' + v + ' uds.').join('\n') || 'Sin alertas de inventario.')
      values = []
    } else if (/sucursal|vendedor|producto/.test(q)) {
      const product = q.includes('producto')
      values = (
        q.includes('sucursal') ? metrics(d, '', p).branches : product ? m.products : m.sellers
      ).slice(0, 5)
      a =
        (values.length
          ? values[0][0] + ' lidera con ' + (product ? values[0][1] + ' unidades' : money(values[0][1]))
          : 'Sin ventas') + period
      if (product) {
        a +=
          '\n' +
          values
            .slice(1)
            .map(([n, v]) => n + ' · ' + v + ' uds.')
            .join('\n')
        values = []
      }
    } else if (/gan|utilidad|beneficio/.test(q))
      a =
        'Utilidad bruta de ' +
        money(m.gross) +
        period +
        '\nResultado operativo estimado de ' +
        money(m.net)
    else if (/gast|egres/.test(q)) a = 'Gastos operativos de ' + money(m.expenses) + period
    else if (/vend|venta|factur/.test(q)) {
      a = m.sales.length + ' ventas por ' + money(m.revenue) + period
      values = m.payments.filter((v) => v[1] > 0)
    } else
      a =
        'Puedo consultar ventas, ganancias, gastos, productos más vendidos, stock, reposición, sucursales y vendedores. Prueba una pregunta sugerida.'
    return { a, values }
  },
}
export function projection(d: Data, b: string) {
  const end = shift(today(), -1),
    p = { start: shift(end, -59), end },
    sales = salesOf(d, b, p),
    days = new Set(sales.map((x) => day(x.date)))
  if (days.size < 14) return null
  const history = Array.from({ length: 60 }, (_, i) => {
    const date = shift(p.start, i)
    return { name: show(date, 'dd MMM'), real: sum(sales, (s) => (day(s.date) === date ? s.total : 0)) }
  })
  const avg = sum(history, (x) => x.real) / 60
  const slope =
    history.reduce((s, x, i) => s + (i - 29.5) * (x.real - avg), 0) /
    history.reduce((s, _, i) => s + (i - 29.5) ** 2, 0)
  const last = sum(history.slice(-7), (x) => x.real) / 7,
    prior = sum(history.slice(-14, -7), (x) => x.real) / 7
  const future = Array.from({ length: 30 }, (_, i) => ({
    name: show(shift(today(), i + 1), 'dd MMM'),
    future: Math.max(0, Math.round(0.5 * last + 0.5 * (avg + slope * (31.5 + i)))),
  }))
  return { history, future, last, prior }
}
