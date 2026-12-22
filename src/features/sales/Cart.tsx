import { useState } from 'react'
import { Minus, Plus, Trash2, CheckCircle2 } from 'lucide-react'
import type { Basket, Line, Payment, Product, Quote, Sale } from '../../types/model'
import { methods } from '../../types/model'
import { useScope } from '../../stores/app'
import { Button, Empty, Field, Icon, Input, Select, Modal, Exports, Grid } from '../../components/ui'
import { Art } from '../products/Art'
import { cents, label, money, time, stock, today } from '../../utils/format'
import { get, sell, totals, quoteState } from '../../services/operations'
export function useCart(buy = false, initial: Line[] = []) {
  const [lines, set] = useState(initial),
    { d, site, notify } = useScope()
  function update(id: string, qty: number, price?: number) {
    const p = get(d.products, id)
    if (!buy && qty > stock(p, site)) return notify('No hay más unidades disponibles')
    set(
      lines
        .map((l) => (l.product === id ? { ...l, qty, price: price ?? l.price } : l))
        .filter((l) => l.qty > 0),
    )
  }
  function add(p: Product) {
    const l = lines.find((x) => x.product === p.id)
    if (l) update(p.id, l.qty + 1)
    else if (buy || stock(p, site))
      set([...lines, { product: p.id, qty: 1, price: buy ? p.cost : p.price, cost: p.cost }])
    else notify('Producto agotado')
  }
  return { lines, add, update, clear: () => set([]) }
}
export function CartLines({ cart, edit = false }: { cart: ReturnType<typeof useCart>; edit?: boolean }) {
  const { d } = useScope()
  return cart.lines.length ? (
    <div className="cartlines">
      {cart.lines.map((l) => {
        const p = get(d.products, l.product)
        return (
          <div className="cartline" key={l.product}>
            <Art p={p} />
            <div>
              <strong>{p.name}</strong>
              <div className="row wrap">
                <div className="counter">
                  <Icon title="Disminuir" onClick={() => cart.update(p.id, l.qty - 1)}>
                    <Minus />
                  </Icon>
                  <input
                    aria-label="Cantidad"
                    type="number"
                    min={1}
                    key={l.qty}
                    defaultValue={l.qty}
                    onBlur={(e) => {
                      const qty = Math.max(1, Math.floor(+e.target.value))
                      e.target.value = String(l.qty)
                      if (qty !== l.qty) cart.update(p.id, qty)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        e.currentTarget.blur()
                      }
                    }}
                  />
                  <Icon title="Aumentar" onClick={() => cart.update(p.id, l.qty + 1)}>
                    <Plus />
                  </Icon>
                </div>
                {edit && (
                  <input
                    aria-label="Precio unitario"
                    type="number"
                    min=".01"
                    step=".01"
                    defaultValue={l.price / 100}
                    onChange={(e) => cart.update(p.id, l.qty, amount(e.target.value))}
                  />
                )}
                <b>{money(l.price * l.qty)}</b>
              </div>
            </div>
            <Icon title="Quitar" onClick={() => cart.update(p.id, 0)}>
              <Trash2 />
            </Icon>
          </div>
        )
      })}
    </div>
  ) : (
    <Empty text="Agrega productos para comenzar" />
  )
}
export function amount(raw: string) {
  try {
    return cents(raw)
  } catch {
    return -1
  }
}
export function Summary({ basket }: { basket: Basket }) {
  const t = totals(basket)
  return (
    <div className="summary">
      <div>
        Subtotal <b>{money(t.base)}</b>
      </div>
      <div>
        Descuento <b>− {money(basket.discount)}</b>
      </div>
      <div>
        Impuesto ({basket.tax / 100}%) <b>{money(t.tax)}</b>
      </div>
      <div>
        Total <b>{money(t.total)}</b>
      </div>
    </div>
  )
}
export function Pay({
  basket,
  quote,
  close,
  done,
}: {
  basket: Basket
  quote?: Quote
  close: () => void
  done: (s: Sale) => void
}) {
  const { run, d, site, busy } = useScope()
  const [method, pick] = useState<string>('Efectivo'),
    [other, choose] = useState<string>('Yape'),
    [cash, set] = useState(''),
    [part, split] = useState('')
  const total = totals(basket).total,
    mixed = method === 'Mixto',
    due = mixed ? amount(part) : method === 'Efectivo' ? total : 0,
    received = due ? amount(cash) : 0
  const pay: Payment = mixed ? { Efectivo: due, [other]: total - due } : { [method]: total }
  const invalid = mixed && (due <= 0 || due >= total)
  return (
    <Modal title="Procesar venta" close={close}>
      <p>Pago simulado · {label(d.branches, quote?.branch || site)}</p>
      <Summary basket={basket} />
      <div className="paymethods">
        {[...methods, 'Mixto'].map((x) => (
          <Button key={x} variant={method === x ? 'default' : 'outline'} onClick={() => pick(x)}>
            {x}
          </Button>
        ))}
      </div>
      {mixed && (
        <>
          <Input
            label="Parte en efectivo"
            type="number"
            min=".01"
            step=".01"
            value={part}
            onChange={(e) => split(e.target.value)}
          />
          <Field label={'Saldo digital · ' + money(total - due)}>
            <Select options={methods.slice(1)} value={other} onChange={(e) => choose(e.target.value)} />
          </Field>
        </>
      )}
      {(method === 'Efectivo' || mixed) && (
        <>
          <Input
            label="Efectivo recibido"
            type="number"
            min="0"
            step=".01"
            value={cash}
            onChange={(e) => set(e.target.value)}
          />
          <p className={received < due ? 'negative' : 'positive'}>
            {invalid
              ? 'Revisa la distribución del pago'
              : received < due
                ? 'Faltan ' + money(due - received)
                : 'Vuelto ' + money(received - due)}
          </p>
        </>
      )}
      <footer>
        <Button
          disabled={busy || invalid || received < due || total <= 0}
          onClick={async () => {
            let result: Sale | undefined
            if (
              (await run(
                (x, c) => {
                  result = sell(x, c, basket, pay, received, quote?.id)
                },
                'Venta registrada',
                quote?.branch,
              )) &&
              result
            )
              done(result)
          }}
        >
          Confirmar venta · {money(total)}
        </Button>
      </footer>
    </Modal>
  )
}
export function Receipt({
  item,
  close,
  success = false,
}: {
  item: Sale | Quote
  close: () => void
  success?: boolean
}) {
  const { d } = useScope(),
    sale = 'payments' in item,
    t = totals(item)
  const heads = ['Producto', 'Cant.', 'Precio', 'Importe'],
    rows = item.lines.map((l) => [
      label(d.products, l.product),
      l.qty,
      money(l.price),
      money(l.price * l.qty),
    ])
  const title = (sale ? 'Ticket ' : 'Cotización ') + item.id
  const summary = [
    'Cliente · ' + label(d.customers, item.customer),
    'Atención · ' + label(d.staff, item.user),
    'Sucursal · ' + label(d.branches, item.branch),
    'Subtotal ' + money(t.base),
    'Descuento ' + money(item.discount),
    'Impuesto ' + money(t.tax),
    'Total ' + money(t.total),
    ...(sale
      ? [
          item.status,
          ...Object.entries(item.payments).map(([m, n]) => m + ' ' + money(n)),
          ...(item.payments.Efectivo
            ? [
                'Recibido ' + money(item.received),
                'Vuelto ' + money(item.received - item.payments.Efectivo),
              ]
            : []),
        ]
      : [quoteState(item, today()), 'Vence ' + item.due, item.note]),
  ]
  return (
    <Modal wide title={title} close={close}>
      {success && (
        <div className="row positive">
          <CheckCircle2 />
          Venta completada
        </div>
      )}
      <p>
        {time(item.date)} · {summary[0]}
      </p>
      <Grid heads={heads} rows={rows} compact />
      <Summary basket={item} />
      {[...summary.slice(1, 3), ...summary.slice(7)].map((x, i) => (
        <p key={i}>{x}</p>
      ))}
      <footer>
        <Exports
          excel={false}
          print
          report={{ title, heads, rows, summary, ticket: sale, period: time(item.date) }}
        />
      </footer>
    </Modal>
  )
}
