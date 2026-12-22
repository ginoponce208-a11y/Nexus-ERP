import { useState } from 'react'
import { useScope } from '../../stores/app'
import {
  Badge,
  Button,
  Confirm,
  Grid,
  Panel,
  Select,
  Title,
  Exports,
  SearchBox,
} from '../../components/ui'
import { label, matches, money, norm, sum, time, within } from '../../utils/format'
import { methods, type Sale } from '../../types/model'
import { reverse } from '../../services/operations'
import { Receipt } from './Cart'
export function Sales() {
  const { d, b, role, user, run } = useScope(),
    [seller, pick] = useState(''),
    [method, choose] = useState(''),
    [sale, set] = useState<Sale>(),
    [date, filter] = useState(''),
    [q, search] = useState('')
  const list = d.sales.filter(
    (s) =>
      matches(s, b) &&
      (!date || within(s.date, { start: date, end: date })) &&
      (!seller || s.user === seller) &&
      (role !== 'Vendedor' || s.user === user) &&
      (!method || (method === 'Mixto' ? Object.keys(s.payments).length > 1 : method in s.payments)) &&
      norm(s.id + label(d.customers, s.customer)).includes(norm(q)),
  )
  const heads = ['Venta', 'Fecha', 'Cliente', 'Vendedor', 'Pago', 'Uds.', 'Total', 'Estado'],
    rows = list.map((s) => [
      s.id,
      time(s.date),
      label(d.customers, s.customer),
      label(d.staff, s.user),
      Object.keys(s.payments).join(' + '),
      sum(s.lines, (l) => l.qty),
      money(s.total),
      s.status,
    ])
  return (
    <>
      <Title title="Ventas" sub={list.length + ' operaciones'}>
        <Exports
          report={{
            title: 'Historial de ventas',
            period: date,
            heads,
            rows,
            summary: [
              'Total vigente ' + money(sum(list, (s) => (s.status === 'Completada' ? s.total : 0))),
            ],
          }}
        />
      </Title>
      <Panel>
        <div className="toolbar">
          <SearchBox value={q} set={search} placeholder="Venta o cliente" />
          <input type="date" aria-label="Fecha" value={date} onChange={(e) => filter(e.target.value)} />
          {role !== 'Vendedor' && (
            <Select options={d.staff} placeholder="Vendedores" onChange={(e) => pick(e.target.value)} />
          )}
          <Select
            options={[...methods, 'Mixto']}
            placeholder="Método de pago"
            onChange={(e) => choose(e.target.value)}
          />
        </div>
        <Grid
          heads={[...heads, 'Acciones']}
          rows={list.map((s, i) => [
            <code>{s.id}</code>,
            ...rows[i].slice(1, -1),
            <Badge tone={s.status === 'Completada' ? 'green' : 'gray'}>{s.status}</Badge>,
            <div className="row wrap">
              <Button variant="outline" size="sm" onClick={() => set(s)}>
                Detalle
              </Button>
              {s.status === 'Completada' &&
                (['Anulada', 'Devuelta'] as const).map((status) => (
                  <Confirm
                    key={status}
                    title={status === 'Anulada' ? 'Anular' : 'Devolver'}
                    note={
                      'Se revertirá toda la venta ' +
                      s.id +
                      ' por ' +
                      money(s.total) +
                      ' y se repondrá el stock.'
                    }
                    action={() => run((x, c) => reverse(x, c, s.id, status))}
                  />
                ))}
            </div>,
          ])}
        />
      </Panel>
      {sale && <Receipt item={sale} close={() => set(undefined)} />}
    </>
  )
}
