import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { LocalRepository } from '../database/local'
import { seed } from '../database/seed'
import {
  open,
  close,
  expected,
  current,
  totals,
  change,
  sell,
  reverse,
  receive,
  move,
  subtotal,
  saveProduct,
  settle,
  quoteState,
} from '../services/operations'
import { salesOf, gross, metrics } from '../services/metrics'
import { allowed } from '../routes/menu'
import { cents, label, money, range, stock, sum, today, day } from '../utils/format'
import { localAssistant, projection, questions } from '../services/assistant'
import type { Basket, Context, Data } from '../types/model'
const ctx: Context = { date: today() + 'T12:34:00.000', branch: 'B0', user: 'E0' }
const data = seed(ctx.date)
const basket: Basket = {
  customer: 'D0',
  lines: [{ product: 'P1', qty: 2, price: 10000, cost: 5000 }],
  discount: 1000,
  tax: 1800,
}
const copy = () => structuredClone(data)
const available = (d: Data) => stock(d.products[1], 'B0')
describe('Importes enteros y operación comercial', () => {
  it('formatea soles y rechaza decimales extra', () => {
    expect(cents('0.29')).toBe(29)
    expect(money(125000)).toBe('S/ 1,250.00')
    expect(() => cents('1.005')).toThrow()
  })
  it('aplica el descuento antes del impuesto', () =>
    expect(totals(basket)).toEqual({ base: 20000, net: 19000, tax: 3420, total: 22420, profit: 9000 }))
  it('calcula vuelto y rechaza pagos insuficientes', () => {
    expect(change(20000, 15750)).toBe(4250)
    expect(() => change(10, 20)).toThrow()
    expect(() => sell(copy(), ctx, basket, { Efectivo: 22420 }, 22419)).toThrow()
  })
  it('descuenta stock y guarda un movimiento', () => {
    const d = copy(),
      start = available(d)
    const s = sell(d, ctx, basket, { Yape: 22420 }, 0)
    expect(available(d)).toBe(start - 2)
    expect(d.moves[0].ref).toBe(s.id)
    expect(gross([s])).toBe(19000 - d.products[1].cost * 2)
  })
  it('rechaza stock insuficiente y ajustes negativos', () => {
    const d = copy()
    d.products[1].stock.B0 = 1
    expect(() => sell(d, ctx, basket, { Plin: 22420 }, 0)).toThrow(/Stock/)
    expect(() => move(d, ctx, 'P1', -2, 'Salida', '', '')).toThrow()
  })
  it('revierte pago mixto e inventario una sola vez', () => {
    const d = copy(),
      box = current(d, 'B0')!,
      start = expected(d, box)
    const s = sell(d, ctx, basket, { Efectivo: 10000, Tarjeta: 12420 }, 20000)
    expect(expected(d, box)).toBe(start + 10000)
    reverse(d, ctx, s.id, 'Anulada')
    expect(available(d)).toBe(available(data))
    expect(expected(d, box)).toBe(start)
    expect(() => reverse(d, ctx, s.id, 'Anulada')).toThrow()
  })
  it('recibe una orden a crédito una sola vez y liquida la deuda', () => {
    const d = copy(),
      o = d.orders.find((x) => x.status === 'En tránsito' && x.branch === 'B0')!,
      l = o.lines[0],
      p = d.products.find((p) => p.id === l.product)!,
      start = p.stock.B0
    receive(d, ctx, o.id, true)
    expect(p.stock.B0).toBe(start + l.qty)
    expect(d.accounts[0].amount).toBe(subtotal(o.lines))
    expect(() => receive(d, ctx, o.id, true)).toThrow()
    settle(d, ctx, d.accounts[0].id, 'Transferencia')
    expect(() => settle(d, ctx, d.accounts[0].id, 'Yape')).toThrow()
  })
  it('cierra y abre caja sin sumar medios digitales', () => {
    const d = copy(),
      box = current(d, 'B0')!,
      start = expected(d, box)
    sell(d, ctx, basket, { Plin: 22420 }, 0)
    close(d, ctx, start)
    expect(box.expected).toBe(start)
    expect(() => close(d, ctx, 0)).toThrow()
    open(d, ctx, 5000)
    expect(expected(d, current(d, 'B0')!)).toBe(5000)
    expect(() => open(d, ctx, 1)).toThrow()
  })
  it('no duplica SKU o código de barras', () =>
    expect(() => saveProduct(copy(), ctx, { ...data.products[0], id: 'new' })).toThrow(/SKU/))
  it('una cotización convertida no se puede volver a cobrar', () => {
    const d = copy(),
      q = d.quotes.find(
        (x) =>
          x.branch === 'B0' &&
          quoteState(x, ctx.date) === 'Pendiente' &&
          stock(
            d.products.find((p) => p.id === x.lines[0].product)!,
            'B0',
          ) >= 2,
      )!
    sell(d, ctx, q, { Plin: totals(q).total }, 0, q.id)
    expect(() => sell(d, ctx, q, { Plin: totals(q).total }, 0, q.id)).toThrow()
  })
})
describe('Coherencia del historial', () => {
  it('semilla reproducible con entidades relacionadas y stock conciliado', () => {
    const d = data
    expect(d.products.length).toBeGreaterThanOrEqual(80)
    expect(d.sales.length).toBeGreaterThanOrEqual(500)
    expect(d.orders.filter((x) => x.arrival).length).toBeGreaterThanOrEqual(100)
    expect(seed(ctx.date).sales[0]).toEqual(d.sales[0])
    expect(
      d.sales.every(
        (s) =>
          s.lines.every((l) => d.products.some((p) => p.id === l.product)) &&
          s.total === sum(Object.values(s.payments), (n) => n),
      ),
    ).toBe(true)
    for (const p of d.products) {
      expect(d.categories).toContain(p.category)
      expect(label(d.suppliers, p.supplier)).not.toBe('Público general')
      for (const b of d.branches)
        expect(p.stock[b.id]).toBe(
          sum(d.moves, (x) => (x.branch === b.id && x.product === p.id ? x.qty : 0)),
        )
    }
    expect(d.drawers.every((x) => !x.closed || x.expected === expected(d, x))).toBe(true)
  })
  it('filtra por fecha y sucursal', () => {
    const p = range(0),
      s = salesOf(data, 'B0', p)
    expect(s.length).toBe(4)
    expect(s.every((x) => day(x.date) === today() && x.branch === 'B0')).toBe(true)
    expect(metrics(data, '', p).sales.length).toBe(12)
  })
  it('reparte impuestos y descuento por categoría sin perder centavos', () => {
    const d = copy(),
      b = {
        ...basket,
        discount: 317,
        lines: [...basket.lines, { product: 'P8', price: 38923, qty: 1, cost: 13000 }],
      }
    sell(d, ctx, b, { Yape: totals(b).total }, 0)
    const m = metrics(d, 'B0', range(0))
    expect(sum(m.categories, (x) => x[1])).toBe(m.revenue)
    expect(sum(m.payments, (x) => x[1])).toBe(m.revenue)
  })
  it('limita las vistas por rol', () => {
    expect(allowed(data.permissions, 'Vendedor', 'pos')).toBe(true)
    expect(allowed(data.permissions, 'Almacenero', 'ventas')).toBe(false)
    expect(allowed(data.permissions, 'Administrador', 'roles')).toBe(true)
  })
  it('responde las consultas locales y calcula proyecciones', async () => {
    for (const q of questions)
      expect((await localAssistant.answer(data, 'B0', q)).a).not.toContain('Puedo consultar')
    expect(projection(data, 'B0')?.future).toHaveLength(30)
    expect(projection({ ...data, sales: [] }, 'B0')).toBeNull()
  })
})
it('persiste, rechaza escrituras obsoletas, revierte una transacción fallida y restablece', async () => {
  const db = new LocalRepository('test')
  const d = await db.load()
  const saved = await db.commit(d.rev, ctx, (x) => sell(x, ctx, basket, { Tarjeta: 22420 }, 0))
  db.close()
  await db.open()
  expect(available(await db.load())).toBe(available(d) - 2)
  await expect(db.commit(d.rev, ctx, () => {})).rejects.toThrow()
  await expect(
    db.commit(saved.rev, ctx, (x) => {
      move(x, ctx, 'P1', -1, 'Salida', '', '')
      move(x, ctx, 'P1', -9999, 'Salida', '', '')
    }),
  ).rejects.toThrow()
  expect(available(await db.load())).toBe(available(saved))
  expect(available(await db.reset())).toBe(available(d))
  await db.delete()
}, 15000)
