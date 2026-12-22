import { useState } from 'react'
import { Plus } from 'lucide-react'
import { methods, type Drawer, type Method, type Flow } from '../../types/model'
import { useScope } from '../../stores/app'
import {
  Badge,
  Button,
  Confirm,
  Exports,
  Field,
  Grid,
  Input,
  Modal,
  Panel,
  Select,
  Stats,
  Title,
  usePeriod,
  values,
} from '../../components/ui'
import { cents, label, matches, money, shift, sum, time, today } from '../../utils/format'
import {
  check,
  close,
  current,
  entry,
  expected,
  flow,
  log,
  open,
  settle,
} from '../../services/operations'
import { metrics } from '../../services/metrics'
import { Trend } from '../../components/charts/Charts'
import { amount } from '../sales/Cart'
function FlowForm({ done }: { done: () => void }) {
  const { run, d, site } = useScope(),
    [kind, set] = useState<Flow['kind']>('Gasto')
  return (
    <Modal title="Nuevo movimiento" close={done}>
      <p>{label(d.branches, site)}</p>
      <form
        className="formgrid"
        onSubmit={async (e) => {
          e.preventDefault()
          const v = values(e.currentTarget)
          if (
            await run((x, c) => {
              flow(
                x,
                c,
                kind,
                cents(v.amount) * (kind === 'Ingreso' ? 1 : -1),
                kind === 'Retiro' ? 'Efectivo' : (v.method as Method),
                v.note,
              )
              log(x, c, kind, v.note + ' · ' + money(cents(v.amount)))
            })
          )
            done()
        }}
      >
        <Field label="Tipo">
          <Select
            options={['Gasto', 'Ingreso', 'Retiro']}
            onChange={(e) => set(e.target.value as Flow['kind'])}
          />
        </Field>
        <Input type="number" label="Importe" name="amount" step=".01" min=".01" />
        {kind === 'Gasto' ? (
          <Field label="Concepto">
            <Select
              name="note"
              options={[
                'Alquiler',
                'Internet',
                'Electricidad',
                'Transporte',
                'Publicidad',
                'Mantenimiento',
                'Otros gastos',
              ]}
            />
          </Field>
        ) : (
          <Input label="Motivo" name="note" />
        )}
        {kind !== 'Retiro' && (
          <Field label="Medio">
            <Select name="method" options={methods} />
          </Field>
        )}
        <footer>
          <Button type="submit">Registrar</Button>
        </footer>
      </form>
    </Modal>
  )
}
export function Finance() {
  const { d, b } = useScope(),
    { p, filter } = usePeriod(),
    m = metrics(d, b, p),
    [edit, set] = useState(false)
  return (
    <>
      <Title title="Ingresos y egresos" sub="Resultado operativo estimado sobre ventas sin impuesto">
        {filter}
        <Button onClick={() => set(true)}>
          <Plus />
          Movimiento
        </Button>
      </Title>
      <Stats
        items={[
          ['Utilidad bruta', money(m.gross)],
          ['Otros ingresos', money(m.income)],
          ['Gastos operativos', money(m.expenses)],
          ['Resultado operativo', money(m.net)],
          ['Flujo neto', money(m.cash)],
        ]}
      />
      <Panel title="Flujo de caja" action={<small>Azul · Ingresos / Ámbar · Egresos</small>}>
        <Trend data={m.points} kind="flujo" />
      </Panel>
      <Panel title="Movimientos financieros">
        <Grid
          heads={['Fecha', 'Sucursal', 'Tipo', 'Concepto', 'Medio', 'Importe']}
          rows={m.flows.map((f) => [
            time(f.date),
            label(d.branches, f.branch),
            f.kind,
            f.note,
            f.method,
            <strong className={f.amount < 0 ? 'negative' : 'positive'}>{money(f.amount)}</strong>,
          ])}
        />
      </Panel>
      {edit && <FlowForm done={() => set(false)} />}
    </>
  )
}
export function Accounts({ inbound }: { inbound: boolean }) {
  const { d, b, run, site } = useScope(),
    [edit, set] = useState(false),
    [id, pick] = useState('')
  const kind = inbound ? 'Cobrar' : 'Pagar',
    people = inbound ? d.customers : d.suppliers,
    list = d.accounts.filter((x) => matches(x, b) && x.kind === kind)
  return (
    <>
      <Title
        title={'Cuentas por ' + kind.toLowerCase()}
        sub={'Saldo pendiente · ' + money(sum(list, (x) => (x.paid ? 0 : x.amount)))}
      >
        <Button onClick={() => set(true)}>
          <Plus />
          Nueva cuenta
        </Button>
      </Title>
      <Panel>
        <Grid
          heads={[
            'Referencia',
            inbound ? 'Cliente' : 'Proveedor',
            'Sucursal',
            'Concepto',
            'Vencimiento',
            'Importe',
            'Estado',
            'Acciones',
          ]}
          rows={list.map((a) => [
            <code>{a.id}</code>,
            label(people, a.person),
            label(d.branches, a.branch),
            a.note,
            a.due,
            money(a.amount),
            <Badge tone={a.paid ? 'green' : a.due < today() ? 'red' : 'amber'}>
              {a.paid ? 'Liquidada' : a.due < today() ? 'Vencida' : 'Pendiente'}
            </Badge>,
            a.paid ? (
              time(a.paid)
            ) : (
              <Button size="sm" onClick={() => pick(a.id)}>
                {kind}
              </Button>
            ),
          ])}
        />
      </Panel>
      {edit && (
        <Modal title="Nueva cuenta" close={() => set(false)}>
          <p>{label(d.branches, site)}</p>
          <form
            className="formgrid"
            onSubmit={async (e) => {
              e.preventDefault()
              const v = values(e.currentTarget)
              if (
                await run((x, c) => {
                  x.accounts.unshift({
                    ...entry(x, c, inbound ? 'CC' : 'CP'),
                    kind,
                    person: v.person,
                    note: v.note,
                    due: v.due,
                    amount: cents(v.amount),
                  })
                  log(x, c, 'Cuenta por ' + kind.toLowerCase(), v.note)
                })
              )
                set(false)
            }}
          >
            <Field full label={inbound ? 'Cliente' : 'Proveedor'}>
              <Select required name="person" options={people.filter((x) => x.active)} />
            </Field>
            <Input full label="Concepto" name="note" />
            <Input label="Importe" name="amount" min=".01" step=".01" type="number" />
            <Input label="Vencimiento" name="due" type="date" defaultValue={shift(today(), 7)} />
            <footer>
              <Button type="submit">Guardar</Button>
            </footer>
          </form>
        </Modal>
      )}
      {id && (
        <Modal title={kind + ' ' + id} close={() => pick('')}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const v = values(e.currentTarget)
              if (await run((x, c) => settle(x, c, id, v.method as Method))) pick('')
            }}
          >
            <Field label="Método de pago">
              <Select name="method" options={methods} />
            </Field>
            <footer>
              <Button type="submit">Confirmar</Button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  )
}
export function Cash() {
  const { d, site, run } = useScope(),
    box = current(d, site),
    [edit, set] = useState(false),
    [counted, count] = useState(''),
    [initial, start] = useState(''),
    [history, view] = useState<Drawer>()
  function breakdown(x: Drawer): [string, string][] {
    const flows = d.flows.filter((f) => f.drawer === x.id)
    return [
      ['Fondo inicial', money(x.initial)],
      ...methods.map((m): [string, string] => [
        m,
        money(
          sum(flows, (f) => (f.method === m && ['Venta', 'Reversión'].includes(f.kind) ? f.amount : 0)),
        ),
      ]),
      ...['Ingreso', 'Gasto', 'Retiro', 'Compra', 'Cobro', 'Pago'].map((k): [string, string] => [
        k,
        money(sum(flows, (f) => (f.kind === k ? f.amount : 0))),
      ]),
      ['Efectivo esperado', money(expected(d, x))],
    ]
  }
  const exp = box ? expected(d, box) : 0,
    diff = amount(counted) - exp
  return (
    <>
      <Title
        title={'Caja · ' + label(d.branches, site)}
        sub={box ? 'Abierta desde ' + time(box.date) : 'Caja cerrada'}
      >
        {box && (
          <Button onClick={() => set(true)}>
            <Plus />
            Movimiento
          </Button>
        )}
      </Title>
      {box ? (
        <>
          <Panel title="Ventas netas y movimientos">
            <Stats items={breakdown(box)} />
          </Panel>
          <Panel title="Arqueo de efectivo">
            <div className="toolbar">
              <Input
                label="Efectivo contado"
                type="number"
                min="0"
                step=".01"
                value={counted}
                onChange={(e) => count(e.target.value)}
              />
              <div>
                <small>Diferencia final</small>
                <h2>{counted ? money(diff) : '—'}</h2>
              </div>
              {counted && amount(counted) >= 0 ? (
                <Confirm
                  title="Cerrar caja"
                  note={'Esperado ' + money(exp) + ' · Diferencia ' + money(diff)}
                  action={async () => {
                    if (
                      await run((x, c) => {
                        check(!!counted, 'Ingresa el efectivo contado')
                        close(x, c, cents(counted))
                      })
                    )
                      count('')
                  }}
                />
              ) : (
                <Button disabled>Cerrar caja</Button>
              )}
            </div>
          </Panel>
        </>
      ) : (
        <Panel title="Apertura de caja">
          <div className="toolbar">
            <Input
              label="Fondo inicial"
              type="number"
              min="0"
              step=".01"
              value={initial}
              onChange={(e) => start(e.target.value)}
            />
            <Button disabled={!initial} onClick={() => run((x, c) => open(x, c, cents(initial)))}>
              Abrir caja
            </Button>
          </div>
        </Panel>
      )}
      <Panel title="Historial de cierres">
        <Grid
          heads={['Caja', 'Apertura', 'Cierre', 'Esperado', 'Contado', 'Diferencia', 'Reporte']}
          rows={d.drawers
            .filter((x) => x.branch === site && x.closed)
            .map((x) => [
              x.id,
              time(x.date),
              time(x.closed!),
              money(x.expected!),
              money(x.counted!),
              money(x.counted! - x.expected!),
              <Button size="sm" variant="outline" onClick={() => view(x)}>
                Ver cierre
              </Button>,
            ])}
        />
      </Panel>
      {edit && <FlowForm done={() => set(false)} />}
      {history && (
        <Modal wide title={'Cierre ' + history.id} close={() => view(undefined)}>
          <Stats items={breakdown(history)} />
          <footer>
            <Exports
              excel={false}
              report={{
                title: 'Cierre ' + history.id,
                period: time(history.date) + ' - ' + time(history.closed!),
                heads: ['Concepto', 'Importe'],
                rows: breakdown(history),
                summary: [
                  label(d.branches, site),
                  'Contado ' + money(history.counted!),
                  'Diferencia ' + money(history.counted! - history.expected!),
                ],
              }}
            />
          </footer>
        </Modal>
      )}
    </>
  )
}
