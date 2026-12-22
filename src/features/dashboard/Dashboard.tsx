import {
  ArrowDownRight,
  ArrowUpRight,
  ShoppingCart,
  Wallet,
  ChartNoAxesCombined,
  Package,
  Boxes,
  Users,
  TriangleAlert,
  Truck,
  Plus,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { useScope } from '../../stores/app'
import { money, range, show, today, label, stock, sum, matches, shift, time } from '../../utils/format'
import { delta, metrics, previous, revenue, salesOf, gross } from '../../services/metrics'
import { Button, Grid, Panel, Title, usePeriod, Badge } from '../../components/ui'
import { Trend, Donut, Ranking } from '../../components/charts/Charts'
import { alerts } from '../../services/alerts'
export function Dashboard({ analytics = false }: { analytics?: boolean }) {
  const { d, b, user, role } = useScope(),
    { p, filter } = usePeriod(),
    m = metrics(d, b, p)
  const day = salesOf(d, b, range(0)),
    month = salesOf(d, b, range(4)),
    yesterday = salesOf(d, b, range(1)),
    lastEnd = shift(range(4).start, -1),
    last = salesOf(d, b, range(4, lastEnd))
  const sparks = [
    day
      .slice()
      .reverse()
      .map((x) => x.total),
    Array.from({ length: Number(today().slice(-2)) }, (_, i) =>
      revenue(month.filter((s) => +s.date.slice(8, 10) === i + 1)),
    ),
    m.points.map((x) => x.ganancia),
  ]
  const active = d.products.filter((x) => x.active),
    pending = d.orders.filter((x) => matches(x, b) && ['Pendiente', 'En tránsito'].includes(x.status))
  const cards: [string, string | number, LucideIcon, number | null, string][] = [
    [
      'Ventas del día',
      money(revenue(day)),
      ShoppingCart,
      delta(revenue(day), revenue(yesterday)),
      'ayer',
    ],
    [
      'Ventas del mes',
      money(revenue(month)),
      Wallet,
      delta(revenue(month), revenue(last)),
      'mes anterior',
    ],
    [
      'Utilidad bruta',
      money(gross(m.sales)),
      ChartNoAxesCombined,
      delta(gross(m.sales), gross(salesOf(d, b, previous(p)))),
      'periodo anterior',
    ],
    ['Total de productos', active.length, Package, null, 'Referencias activas'],
    [
      'Valor del inventario',
      money(sum(active, (x) => stock(x, b) * x.cost)),
      Boxes,
      null,
      'A precio de compra',
    ],
    ['Clientes registrados', d.customers.length, Users, null, 'Directorio general'],
    ['Stock bajo', m.low.length, TriangleAlert, null, 'Incluye agotados'],
    ['Compras pendientes', pending.length, Truck, null, 'Por recibir'],
  ]
  const more = (k: string) =>
    d.permissions[role].includes(k) ? (
      <Link className="link" to={'/' + k}>
        Ver todo <ArrowRight />
      </Link>
    ) : null
  const list = d.log.filter((a) => matches(a, b)).slice(0, 5)
  return (
    <>
      <Title
        title={analytics ? 'Analítica' : 'Bienvenido, ' + label(d.staff, user).split(' ')[0]}
        sub={show(today(), "EEEE, d 'de' MMMM 'de' yyyy") + ' · ' + day.length + ' ventas hoy'}
      >
        {filter}
        {d.permissions[role].includes('pos') && (
          <Button asChild>
            <Link to="/pos">
              <Plus />
              Nueva venta
            </Link>
          </Button>
        )}
      </Title>
      {!analytics && (
        <div className="kpis">
          {cards.map(([k, v, I, diff, hint], i) => (
            <section key={k} className="panel kpi">
              <div className="row">
                <span className={'tile t' + (i % 4)}>
                  <I />
                </span>
                {k}
              </div>
              <strong>{v}</strong>
              <small>
                {diff !== null ? (
                  <>
                    <b className={diff >= 0 ? 'positive' : 'negative'}>
                      {diff >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                      {Math.abs(diff).toFixed(1)}%
                    </b>{' '}
                    vs. {hint}
                  </>
                ) : (
                  hint
                )}
              </small>
              {i < 3 && (
                <svg viewBox="0 0 90 30" className="spark">
                  <polyline
                    fill="none"
                    stroke={i === 1 ? '#10b981' : '#3b82f6'}
                    strokeWidth="2"
                    points={sparks[i]
                      .slice(-14)
                      .map(
                        (x, j, a) =>
                          (j * 88) / Math.max(1, a.length - 1) +
                          ',' +
                          (28 - (x * 25) / Math.max(1, ...a)),
                      )
                      .join(' ')}
                  />
                </svg>
              )}
            </section>
          ))}
        </div>
      )}
      <div className="dashcols">
        <Panel title="Evolución de ventas" action={<Badge>{m.sales.length} ventas</Badge>}>
          <div className="big">{money(m.revenue)}</div>
          <Trend data={m.points} />
        </Panel>
        <Panel title="Ventas por categoría">
          <Donut items={m.categories} />
        </Panel>
      </div>
      <div className="dashcols">
        <Panel title="Últimas transacciones" action={more('ventas')}>
          <Grid
            compact
            heads={['Venta', 'Cliente', 'Pago', 'Total']}
            rows={m.sales
              .slice(0, 6)
              .map((s) => [
                <code>{s.id}</code>,
                label(d.customers, s.customer),
                Object.keys(s.payments).join(' + '),
                money(s.total),
              ])}
          />
        </Panel>
        <Panel title="Productos más vendidos">
          <Ranking units items={m.products} />
        </Panel>
      </div>
      <div className="twocol">
        <Panel title="Ingresos y egresos" action={<small>Azul · Ingresos / Ámbar · Egresos</small>}>
          <Trend kind="flujo" data={m.points} />
        </Panel>
        <Panel title="Tendencia de ganancias">
          <Trend kind="ganancia" data={m.points} />
        </Panel>
        <Panel title="Métodos de pago">
          <Donut items={m.payments} />
        </Panel>
        <Panel title="Rendimiento por sucursal">
          <Ranking items={metrics(d, '', p).branches} />
        </Panel>
        <Panel title="Mejores vendedores">
          <Ranking items={m.sellers} />
        </Panel>
        <Panel title="Próximos a agotarse" action={more('productos')}>
          <Grid
            compact
            heads={['Producto', 'Stock']}
            rows={m.low.slice(0, 5).map((x) => [x.name, <Badge tone="amber">{stock(x, b)} uds.</Badge>])}
          />
        </Panel>
        <Panel title="Actividad reciente">
          {list.map((x) => (
            <div className="listitem" key={x.id}>
              <div>
                <strong>{x.action}</strong>
                <small>
                  {x.note} · {time(x.date)}
                </small>
              </div>
            </div>
          ))}
        </Panel>
        <Panel title="Alertas comerciales">
          {alerts(d, b, role, user)
            .slice(0, 5)
            .map((a) => (
              <Link key={a.id} className="listitem" to={'/' + a.link}>
                <TriangleAlert />
                <div>
                  <strong>{a.title}</strong>
                  <small>{a.text}</small>
                </div>
              </Link>
            ))}
        </Panel>
      </div>
    </>
  )
}
