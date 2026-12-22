import { useState } from 'react'
import { Barcode, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { useScope } from '../../stores/app'
import { Button, Empty, Icon, Panel, SearchBox, Select, Title, Field, Input } from '../../components/ui'
import { label, money, norm, stock, sum } from '../../utils/format'
import { current, totals } from '../../services/operations'
import { Art } from '../products/Art'
import { amount, CartLines, Pay, Receipt, Summary, useCart } from '../sales/Cart'
import type { Sale } from '../../types/model'
export function Pos() {
  const { d, site, notify, role } = useScope(),
    cart = useCart()
  const [q, search] = useState(''),
    [cat, category] = useState(''),
    [customer, select] = useState(''),
    [discount, set] = useState(''),
    [pay, checkout] = useState(false),
    [sale, receipt] = useState<Sale>(),
    [mobile, expand] = useState(false)
  const featured = [1, 8, 35, 40, 45, 20, 14, 30, 50, 55, 65, 72, 77, 80].map((i) => 'P' + i)
  const priority = (id: string) =>
    id.startsWith('PR-') ? -1 : featured.includes(id) ? featured.indexOf(id) : 100
  const list = d.products
    .filter(
      (p) =>
        p.active &&
        (role !== 'Vendedor' || stock(p, site) > 0) &&
        (!cat || p.category === cat) &&
        norm(p.name + p.sku + p.barcode).includes(norm(q)),
    )
    .sort((x, y) => Number(!stock(x, site)) - Number(!stock(y, site)) || priority(x.id) - priority(y.id))
  const basket = { customer, lines: cart.lines, tax: d.settings.tax, discount: amount(discount) },
    total = totals(basket).total,
    count = sum(cart.lines, (l) => l.qty),
    box = current(d, site)
  return (
    <>
      <Title
        title="Punto de venta"
        sub={
          label(d.branches, site) +
          ' · ' +
          (box ? 'Caja abierta' : 'Caja cerrada') +
          ' · Precios sin impuesto'
        }
      />
      <div className="pos">
        <div>
          <div className="toolbar">
            <SearchBox value={q} set={search} placeholder="Buscar por producto o SKU" />
            <div className="search">
              <Barcode />
              <input
                placeholder="Escanear código y Enter"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const p = d.products.find(
                      (p) => p.active && p.barcode === e.currentTarget.value.trim(),
                    )
                    if (p) cart.add(p)
                    else notify('Código no encontrado')
                    e.currentTarget.value = ''
                  }
                }}
              />
            </div>
            <Select
              placeholder="Todas las categorías"
              options={d.categories}
              onChange={(e) => category(e.target.value)}
            />
          </div>
          {!list.length && <Empty />}
          <div className="products">
            {list.map((p) => (
              <button
                className="product"
                key={p.id}
                onClick={() => cart.add(p)}
                disabled={!stock(p, site)}
              >
                <Art p={p} />
                <small>
                  {p.category} ·{' '}
                  <span className={stock(p, site) > p.min ? 'positive' : 'negative'}>
                    {stock(p, site)} uds.
                  </span>
                </small>
                <strong>{p.name}</strong>
                <div className="between">
                  <b>{money(p.price)}</b>
                  <span className="add">
                    <Plus />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
        {mobile && <div className="backdrop" onClick={() => expand(false)} />}
        <Panel
          className={'cart ' + (mobile ? 'expanded' : '')}
          title={'Carrito (' + count + ')'}
          action={
            <div className="row">
              <Icon title="Vaciar" disabled={!count} onClick={cart.clear}>
                <Trash2 />
              </Icon>
              <Icon className="cartclose" title="Ocultar carrito" onClick={() => expand(false)}>
                <X />
              </Icon>
            </div>
          }
        >
          <Field label="Cliente">
            <Select
              options={d.customers.filter((x) => x.active)}
              placeholder="Público general"
              value={customer}
              onChange={(e) => select(e.target.value)}
            />
          </Field>
          <CartLines cart={cart} />
          <Input
            label={'Descuento (' + d.settings.currency + ')'}
            type="number"
            placeholder="0.00"
            min={0}
            step=".01"
            value={discount}
            onChange={(e) => set(e.target.value)}
          />
          <Summary basket={basket} />
          {count > 0 && (total <= 0 || basket.discount < 0) && (
            <small className="negative">Descuento inválido</small>
          )}
          <Button
            className="w-full"
            disabled={!box || total <= 0 || basket.discount < 0}
            onClick={() => checkout(true)}
          >
            {box ? 'Procesar venta' : 'Caja cerrada'}
          </Button>
        </Panel>
      </div>
      <Button className="carttoggle" onClick={() => expand(true)}>
        <ShoppingCart />
        Ver carrito ({count}) · {money(total)}
      </Button>
      {pay && (
        <Pay
          basket={basket}
          close={() => checkout(false)}
          done={(s) => {
            receipt(s)
            cart.clear()
            checkout(false)
            expand(false)
            set('')
            select('')
          }}
        />
      )}
      {sale && <Receipt item={sale} success close={() => receipt(undefined)} />}
    </>
  )
}
