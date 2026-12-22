import { useState } from 'react'
import { useScope } from '../../stores/app'
import { Exports, Grid, Panel, Select, Title, usePeriod } from '../../components/ui'
import { day, label, matches, money, stock, sum, within } from '../../utils/format'
import { group, metrics, type Pair } from '../../services/metrics'
import { subtotal, totals } from '../../services/operations'
import type { Report } from '../../services/documents'
const names = [
  'Ventas diarias',
  'Ventas mensuales',
  'Ventas por vendedor',
  'Ventas por categoría',
  'Productos más vendidos',
  'Productos menos vendidos',
  'Inventario actual',
  'Stock bajo',
  'Compras por proveedor',
  'Ganancias',
  'Gastos',
  'Rendimiento por sucursal',
]
export function Reports() {
  const { d, b } = useScope(),
    [title, set] = useState(names[0]),
    index = names.indexOf(title),
    { p, filter, period } = usePeriod(),
    m = metrics(d, b, p)
  function report(): Report {
    const inventory = index === 6 || index === 7,
      base = {
        title,
        period:
          (inventory ? 'Existencias actuales' : period) +
          ' · ' +
          (b ? label(d.branches, b) : 'Todas las sucursales'),
      }
    if (inventory) {
      const list = index === 7 ? m.low : d.products.filter((x) => x.active)
      return {
        ...base,
        heads: ['SKU', 'Producto', 'Stock', 'Mínimo', 'Costo', 'Valor'],
        rows: list.map((x) => [
          x.sku,
          x.name,
          stock(x, b),
          x.min,
          money(x.cost),
          money(x.cost * stock(x, b)),
        ]),
        summary: [
          'Unidades ' + sum(list, (x) => stock(x, b)),
          'Valor total ' + money(sum(list, (x) => stock(x, b) * x.cost)),
        ],
      }
    }
    let data: Pair[] = [],
      head = 'Fecha'
    switch (index) {
      case 0:
      case 1:
        data = group(
          m.sales,
          (s) => s.date.slice(0, index ? 7 : 10),
          (s) => s.total,
        ).sort((a, b) => b[0].localeCompare(a[0]))
        break
      case 2:
        head = 'Vendedor'
        data = m.sellers
        break
      case 3:
        head = 'Categoría'
        data = m.categories
        break
      case 4:
      case 5: {
        head = 'Producto'
        const units = new Map(
          group(
            m.sales.flatMap((s) => s.lines),
            (l) => l.product,
            (l) => l.qty,
          ),
        )
        data = d.products
          .map((x): Pair => [x.name, units.get(x.id) || 0])
          .sort((a, b) => (index === 4 ? b[1] - a[1] : a[1] - b[1]))
        break
      }
      case 8:
        head = 'Proveedor'
        data = group(
          d.orders.filter((x) => matches(x, b) && x.arrival && within(x.arrival, p)),
          (x) => label(d.suppliers, x.supplier),
          (x) => subtotal(x.lines),
        )
        break
      case 9:
        data = group(
          m.sales,
          (s) => day(s.date),
          (s) => totals(s).profit,
        )
        break
      case 10:
        head = 'Concepto'
        data = group(
          m.flows.filter((x) => x.kind === 'Gasto'),
          (x) => x.note,
          (x) => -x.amount,
        )
        break
      case 11:
        head = 'Sucursal'
        data = m.branches
    }
    const units = index === 4 || index === 5,
      fmt = (v: number) => (units ? v : money(v))
    return {
      ...base,
      heads: [head, units ? 'Unidades' : index === 9 ? 'Utilidad bruta' : 'Importe'],
      rows: data.map(([name, v]) => [name, fmt(v)]),
      summary: ['Total · ' + fmt(sum(data, (x) => x[1]))],
    }
  }
  const r = report()
  return (
    <>
      <Title title="Reportes" sub={r.period}>
        <Exports report={r} />
      </Title>
      <Panel>
        <div className="toolbar">
          <Select
            aria-label="Reporte"
            options={names}
            value={title}
            onChange={(e) => set(e.target.value)}
          />
          {![6, 7].includes(index) && filter}
        </div>
        <div className="between wrap">
          <h2>{title}</h2>
          <strong>{r.summary?.join(' · ')}</strong>
        </div>
        <Grid key={title} heads={r.heads} rows={r.rows} />
      </Panel>
    </>
  )
}
