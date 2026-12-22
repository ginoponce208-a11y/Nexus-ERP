import type {
  Basket,
  Context,
  Data,
  Line,
  Flow,
  Payment,
  Method,
  Product,
  Drawer,
  Quote,
  Sale,
} from '../types/model'
import { methods } from '../types/model'
import { day, money, norm, sum } from '../utils/format'
export function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg)
}
export function get<T extends { id: string }>(items: T[], id: string) {
  const item = items.find((i) => i.id === id)
  check(item, 'Registro no encontrado')
  return item
}
export function entry(d: Data, c: Context, prefix: string) {
  return { ...c, id: prefix + '-' + String(++d.seq).padStart(6, '0') }
}
export function log(d: Data, c: Context, action: string, note: string) {
  d.log.unshift({ ...entry(d, c, 'A'), action, note, read: false })
}
export const subtotal = (lines: Line[]) => sum(lines, (l) => l.qty * l.price)
export function totals(b: Basket) {
  const base = subtotal(b.lines),
    net = base - b.discount,
    tax = Number((BigInt(net) * BigInt(b.tax) + 5000n) / 10000n)
  return { base, net, tax, total: net + tax, profit: net - sum(b.lines, (l) => l.cost * l.qty) }
}
export function validateLines(lines: Line[]) {
  check(lines.length, 'Agrega productos primero')
  for (const l of lines)
    check(
      Number.isSafeInteger(l.qty) &&
        l.qty > 0 &&
        l.qty <= 1000000 &&
        Number.isSafeInteger(l.price) &&
        l.price > 0,
      'Verifica cantidades y precios',
    )
  check(Number.isSafeInteger(subtotal(lines)) && subtotal(lines) < 5e14, 'Importe demasiado alto')
}
export function validateBasket(b: Basket) {
  validateLines(b.lines)
  check(
    Number.isSafeInteger(b.discount) && b.discount >= 0 && b.discount < subtotal(b.lines),
    'El descuento debe ser menor al subtotal',
  )
  check(Number.isInteger(b.tax) && b.tax >= 0 && b.tax <= 10000, 'Impuesto inválido')
}
export const quoteState = (q: Quote, date: string) =>
  ['Pendiente', 'Aprobada'].includes(q.status) && q.due < day(date) ? 'Vencida' : q.status
export function saveProduct(d: Data, c: Context, p: Product) {
  check(
    !d.products.some((i) => i.id !== p.id && (norm(i.sku) === norm(p.sku) || i.barcode === p.barcode)),
    'SKU o código de barras ya registrado',
  )
  check(
    p.price > 0 && p.cost >= 0 && Number.isInteger(p.min) && p.min >= 0,
    'Revisa precios y stock mínimo',
  )
  const old = d.products.find((i) => i.id === p.id)
  const desired = { ...p.stock }
  if (old) {
    Object.assign(old, { ...p, stock: old.stock })
  } else {
    d.products.unshift({ ...p, stock: {} })
  }
  for (const b of d.branches) {
    const diff = (desired[b.id] || 0) - (old?.stock[b.id] || 0)
    if (diff)
      move(
        d,
        { ...c, branch: b.id },
        p.id,
        diff,
        'Ajuste',
        old ? 'Edición de ficha' : 'Inventario inicial',
        p.sku,
      )
  }
  log(d, c, old ? 'Producto editado' : 'Producto registrado', p.name)
}
export function move(
  d: Data,
  c: Context,
  id: string,
  qty: number,
  kind: string,
  reason: string,
  ref: string,
) {
  const p = get(d.products, id),
    before = p.stock[c.branch] || 0,
    after = before + qty
  check(
    c.branch && Number.isSafeInteger(after) && after <= 1000000 && after >= 0 && qty !== 0,
    'Stock insuficiente o cantidad fuera de 0 a 1 000 000 para ' + p.name,
  )
  p.stock[c.branch] = after
  d.moves.unshift({
    ...entry(d, c, 'M'),
    product: id,
    sku: p.sku,
    kind,
    qty,
    before,
    after,
    reason,
    ref,
  })
}
export const current = (d: Data, b: string) => d.drawers.find((i) => i.branch === b && !i.closed)
export function open(d: Data, c: Context, initial: number) {
  check(c.branch && !current(d, c.branch) && initial >= 0, 'Caja abierta o fondo inválido')
  d.drawers.unshift({ ...entry(d, c, 'C'), initial })
  log(d, c, 'Apertura de caja', money(initial))
}
export const expected = (d: Data, box: Drawer) =>
  box.initial + sum(d.flows, (f) => (f.drawer === box.id && f.method === 'Efectivo' ? f.amount : 0))
export function close(d: Data, c: Context, counted: number) {
  const box = current(d, c.branch)
  check(box && counted >= 0, 'Caja cerrada o monto inválido')
  Object.assign(box, { closed: c.date, expected: expected(d, box), counted })
  log(d, c, 'Cierre de caja', 'Diferencia ' + money(counted - box.expected!))
}
export function flow(
  d: Data,
  c: Context,
  kind: Flow['kind'],
  amount: number,
  method: Method,
  note: string,
) {
  const box = current(d, c.branch)
  check(box, 'Abre la caja de esta sucursal antes de continuar')
  check(Number.isSafeInteger(amount) && amount, 'Importe inválido')
  d.flows.unshift({ ...entry(d, c, 'F'), drawer: box.id, kind, amount, method, note })
}
export function change(received: number, due: number) {
  check(received >= due, 'El efectivo recibido es insuficiente')
  return received - due
}
export function sell(
  d: Data,
  c: Context,
  b: Basket,
  payments: Payment,
  received: number,
  quote?: string,
) {
  validateBasket(b)
  const { total } = totals(b)
  check(current(d, c.branch), 'La caja está cerrada')
  check(
    methods.every((m) => Number.isSafeInteger(payments[m] ?? 0) && (payments[m] ?? 0) >= 0) &&
      sum(methods, (m) => payments[m] || 0) === total,
    'El pago debe cubrir el total exacto',
  )
  change(received, payments.Efectivo || 0)
  if (b.customer) check(get(d.customers, b.customer).active, 'Cliente inactivo')
  const q = quote ? get(d.quotes, quote) : undefined
  if (q)
    check(
      q.branch === c.branch && ['Pendiente', 'Aprobada'].includes(quoteState(q, c.date)),
      'Cotización no disponible',
    )
  const lines = b.lines.map((l) => {
    const p = get(d.products, l.product)
    check(p.active, 'Producto inactivo')
    return { ...l, cost: p.cost }
  })
  const sale: Sale = {
    customer: b.customer,
    tax: b.tax,
    discount: b.discount,
    lines,
    ...entry(d, c, 'V'),
    payments,
    total,
    received,
    status: 'Completada',
    quote,
  }
  for (const l of lines) move(d, c, l.product, -l.qty, 'Venta', 'Punto de venta', sale.id)
  for (const m of methods) if (payments[m]) flow(d, c, 'Venta', payments[m]!, m, sale.id)
  if (q) q.status = 'Convertida en venta'
  d.sales.unshift(sale)
  log(d, c, 'Nueva venta', sale.id + ' · ' + money(total))
  return sale
}
export function reverse(d: Data, c: Context, id: string, status: 'Anulada' | 'Devuelta') {
  const s = get(d.sales, id)
  check(s.status === 'Completada', 'Esta venta ya fue revertida')
  const ctx = { ...c, branch: s.branch }
  for (const m of methods) if (s.payments[m]) flow(d, ctx, 'Reversión', -s.payments[m]!, m, id)
  for (const l of s.lines)
    move(
      d,
      ctx,
      l.product,
      l.qty,
      status === 'Anulada' ? 'Anulación' : 'Devolución',
      'Venta ' + status.toLowerCase(),
      id,
    )
  s.status = status
  log(d, ctx, 'Venta ' + status.toLowerCase(), id)
}
export function receive(d: Data, c: Context, id: string, credit: boolean) {
  const o = get(d.orders, id)
  check(['Pendiente', 'En tránsito'].includes(o.status), 'Orden no disponible para recepción')
  validateLines(o.lines)
  const ctx = { ...c, branch: o.branch },
    amount = subtotal(o.lines)
  if (credit)
    d.accounts.unshift({
      ...entry(d, ctx, 'CP'),
      kind: 'Pagar',
      due: o.due,
      person: o.supplier,
      amount,
      note: id,
    })
  else flow(d, ctx, 'Compra', -amount, 'Transferencia', id)
  for (const l of o.lines) move(d, ctx, l.product, l.qty, 'Entrada', 'Recepción de compra', id)
  o.arrival = c.date
  o.status = 'Recibida'
  log(d, ctx, 'Compra recibida', id + ' · ' + money(amount))
}
export function settle(d: Data, c: Context, id: string, method: Method) {
  const a = get(d.accounts, id),
    ctx = { ...c, branch: a.branch }
  check(!a.paid, 'Cuenta ya liquidada')
  flow(
    d,
    ctx,
    a.kind === 'Cobrar' ? 'Cobro' : 'Pago',
    a.kind === 'Cobrar' ? a.amount : -a.amount,
    method,
    a.id,
  )
  a.paid = c.date
  log(d, ctx, 'Cuenta liquidada', a.id)
}
