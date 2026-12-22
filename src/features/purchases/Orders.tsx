import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useScope } from '../../stores/app'
import {
  Badge,
  Button,
  Confirm,
  Field,
  Grid,
  Input,
  Modal,
  Panel,
  Select,
  Title,
  values,
} from '../../components/ui'
import { cents, label, matches, money, shift, time, today } from '../../utils/format'
import {
  entry,
  get,
  log,
  quoteState,
  receive,
  subtotal,
  totals,
  validateBasket,
  validateLines,
} from '../../services/operations'
import type { Order, Quote, Sale } from '../../types/model'
import { CartLines, Pay, Receipt, useCart } from '../sales/Cart'
function Editor({ buy, close }: { buy: boolean; close: () => void }) {
  const cart = useCart(true),
    { run, d, site } = useScope()
  return (
    <Modal side wide title={buy ? 'Nueva orden de compra' : 'Nueva cotización'} close={close}>
      <p>{label(d.branches, site)} · Precios unitarios editables</p>
      <form
        className="formgrid"
        onSubmit={async (e) => {
          e.preventDefault()
          const v = values(e.currentTarget),
            lines = cart.lines
          if (
            await run((x, c) => {
              validateLines(lines)
              if (buy) {
                const o: Order = {
                  ...entry(x, c, 'OC'),
                  lines,
                  supplier: v.person,
                  due: v.due,
                  status: v.status === 'Borrador' ? 'Borrador' : 'Pendiente',
                }
                x.orders.unshift(o)
                log(x, c, 'Orden registrada', o.id)
              } else {
                const q: Quote = {
                  ...entry(x, c, 'CT'),
                  lines,
                  customer: v.person,
                  discount: cents(v.discount),
                  tax: x.settings.tax,
                  status: 'Pendiente',
                  due: v.due,
                  note: v.note,
                }
                validateBasket(q)
                x.quotes.unshift(q)
                log(x, c, 'Cotización creada', q.id)
              }
            })
          )
            close()
        }}
      >
        <Field label={buy ? 'Proveedor' : 'Cliente'}>
          <Select
            name="person"
            required
            options={(buy ? d.suppliers : d.customers).filter((x) => x.active)}
          />
        </Field>
        <Input
          type="date"
          name="due"
          label={buy ? 'Recepción estimada' : 'Vencimiento'}
          min={today()}
          defaultValue={shift(today(), 7)}
        />
        <Field full label="Productos">
          <Select
            value=""
            placeholder="Agregar producto"
            options={d.products.filter((p) => p.active)}
            onChange={(e) => e.target.value && cart.add(get(d.products, e.target.value))}
          />
        </Field>
        <div className="full">
          <CartLines cart={cart} edit />
        </div>
        {buy ? (
          <Field label="Estado">
            <Select name="status" options={['Pendiente', 'Borrador']} />
          </Field>
        ) : (
          <>
            <Input label="Descuento" defaultValue="0" type="number" min="0" step=".01" name="discount" />
            <Input label="Observaciones" name="note" required={false} />
          </>
        )}
        <footer>
          <b>
            {buy ? 'Total' : 'Subtotal'} {money(subtotal(cart.lines))}
          </b>
          <Button type="submit" disabled={!cart.lines.length}>
            Guardar
          </Button>
        </footer>
      </form>
    </Modal>
  )
}
export function Orders({ mode }: { mode: string }) {
  const { d, b, run } = useScope(),
    quote = mode === 'cotizaciones',
    received = mode === 'compras',
    [open, set] = useState(false),
    [doc, view] = useState<Sale | Quote>(),
    [pay, convert] = useState<Quote>(),
    [order, show] = useState<Order>(),
    [status, pick] = useState('')
  const orders = d.orders.filter(
      (x) => matches(x, b) && (!received || x.status === 'Recibida') && (!status || x.status === status),
    ),
    quotes = d.quotes.filter((q) => matches(q, b) && (!status || quoteState(q, today()) === status))
  const action = (o: Order, s: Order['status']) =>
    run((x, c) => {
      get(x.orders, o.id).status = s
      log(x, { ...c, branch: o.branch }, 'Orden ' + s.toLowerCase(), o.id)
    })
  return (
    <>
      <Title
        title={quote ? 'Cotizaciones' : received ? 'Compras' : 'Órdenes de compra'}
        sub={
          received ? 'Recepciones confirmadas' : 'Los documentos pendientes no modifican el inventario.'
        }
      >
        <Button onClick={() => set(true)}>
          <Plus />
          {quote ? 'Nueva cotización' : 'Nueva orden'}
        </Button>
      </Title>
      <Panel>
        {!received && (
          <div className="toolbar">
            <Select
              placeholder="Todos los estados"
              options={
                quote
                  ? ['Pendiente', 'Aprobada', 'Rechazada', 'Vencida', 'Convertida en venta']
                  : ['Borrador', 'Pendiente', 'En tránsito', 'Recibida', 'Cancelada']
              }
              onChange={(e) => pick(e.target.value)}
            />
          </div>
        )}
        <Grid
          heads={[
            'Documento',
            quote ? 'Cliente' : 'Proveedor',
            'Sucursal',
            quote ? 'Vencimiento' : received ? 'Recepción' : 'Fecha estimada',
            'Total',
            'Estado',
            'Acciones',
          ]}
          rows={
            quote
              ? quotes.map((q) => {
                  const st = quoteState(q, today())
                  return [
                    <code>{q.id}</code>,
                    label(d.customers, q.customer),
                    label(d.branches, q.branch),
                    q.due,
                    money(totals(q).total),
                    <Badge>{st}</Badge>,
                    <div className="row wrap">
                      <Button size="sm" variant="outline" onClick={() => view(q)}>
                        Detalle
                      </Button>
                      {st === 'Pendiente' &&
                        (['Aprobada', 'Rechazada'] as const).map((s) => (
                          <Button
                            key={s}
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              run((x, c) => {
                                get(x.quotes, q.id).status = s
                                log(x, { ...c, branch: q.branch }, 'Cotización ' + s.toLowerCase(), q.id)
                              })
                            }
                          >
                            {s === 'Aprobada' ? 'Aprobar' : 'Rechazar'}
                          </Button>
                        ))}
                      {['Pendiente', 'Aprobada'].includes(st) && (
                        <Button size="sm" onClick={() => convert(q)}>
                          Convertir en venta
                        </Button>
                      )}
                    </div>,
                  ]
                })
              : orders.map((o) => [
                  <code>{o.id}</code>,
                  label(d.suppliers, o.supplier),
                  label(d.branches, o.branch),
                  received ? time(o.arrival!) : o.due,
                  money(subtotal(o.lines)),
                  <Badge>{o.status}</Badge>,
                  <div className="row wrap">
                    <Button size="sm" variant="outline" onClick={() => show(o)}>
                      Detalle
                    </Button>
                    {o.status === 'Borrador' && (
                      <Button size="sm" onClick={() => action(o, 'Pendiente')}>
                        Enviar orden
                      </Button>
                    )}
                    {o.status === 'Pendiente' && (
                      <Button size="sm" onClick={() => action(o, 'En tránsito')}>
                        En tránsito
                      </Button>
                    )}
                    {!['Recibida', 'Cancelada'].includes(o.status) && (
                      <Confirm title="Cancelar" note={o.id} action={() => action(o, 'Cancelada')} />
                    )}
                  </div>,
                ])
          }
        />
      </Panel>
      {open && <Editor buy={!quote} close={() => set(false)} />}
      {order && (
        <Modal title={'Orden ' + order.id} close={() => show(undefined)}>
          <p>
            {label(d.suppliers, order.supplier)} · {label(d.branches, order.branch)}
          </p>
          <Grid
            heads={['Producto', 'Cantidad', 'Costo unitario']}
            rows={order.lines.map((l) => [label(d.products, l.product), l.qty, money(l.price)])}
          />
          <h2>Total {money(subtotal(order.lines))}</h2>
          {['Pendiente', 'En tránsito'].includes(order.status) && (
            <footer>
              {[false, true].map((credit) => (
                <Confirm
                  key={String(credit)}
                  title={credit ? 'Recibir a crédito' : 'Recibir y pagar'}
                  note={
                    credit
                      ? 'Se actualizará el inventario y se creará una cuenta por pagar.'
                      : 'Se actualizará el inventario y se registrará una transferencia simulada.'
                  }
                  action={async () => {
                    if (await run((x, c) => receive(x, c, order.id, credit))) show(undefined)
                  }}
                />
              ))}
            </footer>
          )}
        </Modal>
      )}
      {doc && <Receipt success={'payments' in doc} item={doc} close={() => view(undefined)} />}
      {pay && (
        <Pay
          basket={pay}
          quote={pay}
          close={() => convert(undefined)}
          done={(s) => {
            convert(undefined)
            view(s)
          }}
        />
      )}
    </>
  )
}
