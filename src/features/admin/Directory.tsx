import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { useScope } from '../../stores/app'
import {
  Badge,
  Button,
  Exports,
  Field,
  Grid,
  Input,
  Modal,
  Panel,
  SearchBox,
  Select,
  Title,
  values,
} from '../../components/ui'
import { initials, label, matches, money, norm, show, sum, time, today } from '../../utils/format'
import { check, entry, log } from '../../services/operations'
import { revenue, salesOf } from '../../services/metrics'
import { roles, type Role } from '../../types/model'
export function Directory({ kind }: { kind: 'staff' | 'suppliers' | 'customers' }) {
  const { d, b, site, run, user, role } = useScope(),
    [params] = useSearchParams(),
    [q, search] = useState(params.get('q') || ''),
    [id, pick] = useState(''),
    [edit, set] = useState(false)
  const staff = kind === 'staff',
    supplier = kind === 'suppliers',
    title = staff ? 'Empleados' : supplier ? 'Proveedores' : 'Clientes',
    single = staff ? 'empleado' : supplier ? 'proveedor' : 'cliente'
  const list = d[kind].filter(
      (x) => (!staff || matches(x, b)) && norm(x.name + x.doc + x.email + x.phone).includes(norm(q)),
    ),
    person = d[kind].find((x) => x.id === id),
    sales = salesOf(d, b).filter((s) => role !== 'Vendedor' || s.user === user)
  const history = (i: string) => sales.filter((s) => (staff ? s.user === i : s.customer === i)),
    items = (i: string) => d.products.filter((p) => p.supplier === i)
  const heads = [
    supplier ? 'Empresa' : 'Nombre',
    staff ? 'Cargo' : supplier ? 'Contacto' : 'Tipo',
    staff ? 'Sucursal' : 'Documento',
    'Teléfono',
    supplier ? 'Productos' : staff ? 'Ventas' : 'Total gastado',
    'Estado',
  ]
  const rows = list.map((x) => [
    x.name,
    x.kind,
    staff ? label(d.branches, x.branch) : x.doc,
    x.phone,
    supplier ? items(x.id).length : money(revenue(history(x.id))),
    x.active ? 'Activo' : 'Inactivo',
  ])
  return (
    <>
      <Title title={title} sub={list.length + ' registros'}>
        <Exports
          pdf={false}
          report={{
            title,
            heads: [...heads, 'Correo', 'Dirección', 'Alta'],
            rows: rows.map((r, i) => [...r, list[i].email, list[i].address, list[i].date]),
          }}
        />
        <Button
          onClick={() => {
            pick('')
            set(true)
          }}
        >
          <Plus />
          Nuevo {single}
        </Button>
      </Title>
      <Panel>
        <div className="toolbar">
          <SearchBox value={q} set={search} placeholder="Nombre, documento, correo o teléfono" />
        </div>
        <Grid
          heads={[...heads, 'Acciones']}
          rows={list.map((x, i) => [
            <div className="row">
              <span className="avatar">{initials(x.name)}</span>
              <div>
                <strong>{x.name}</strong>
                {!staff && !supplier && history(x.id).length >= 5 && (
                  <small className="positive">Frecuente</small>
                )}
              </div>
            </div>,
            ...rows[i].slice(1, -1),
            <Badge tone={x.active ? 'green' : 'gray'}>{x.active ? 'Activo' : 'Inactivo'}</Badge>,
            <Button variant="outline" size="sm" onClick={() => pick(x.id)}>
              Detalle
            </Button>,
          ])}
        />
      </Panel>
      {(edit || person) && (
        <Modal
          side
          wide
          title={edit ? (person ? 'Editar ' : 'Nuevo ') + single : person!.name}
          close={() => {
            set(false)
            pick('')
          }}
        >
          {edit ? (
            <form
              className="formgrid"
              onSubmit={async (e) => {
                e.preventDefault()
                const v = values(e.currentTarget)
                if (
                  await run((x, c) => {
                    check(
                      v.name.trim() &&
                        v.doc.trim() &&
                        !x[kind].some((p) => p.doc === v.doc.trim() && p.id !== id),
                      'Nombre o documento inválido o duplicado',
                    )
                    if (staff && id === user)
                      check(
                        v.role === person?.role && v.active === 'Activo',
                        'Conserva el acceso del usuario actual',
                      )
                    const value = {
                      id: id || entry(x, c, 'R').id,
                      name: v.name.trim(),
                      doc: v.doc.trim(),
                      docType: v.docType || 'RUC',
                      kind: v.kind,
                      email: v.email,
                      phone: v.phone,
                      address: v.address,
                      branch: v.branch || '',
                      date: v.date,
                      role: (v.role || 'Vendedor') as Role,
                      active: v.active === 'Activo',
                    }
                    if (person)
                      Object.assign(
                        x[kind].find((y) => y.id === id)!,
                        value,
                      )
                    else x[kind].unshift(value)
                    log(x, c, title, value.name)
                  })
                ) {
                  set(false)
                  pick('')
                }
              }}
            >
              <p className="full">Utiliza únicamente información ficticia.</p>
              <Input
                label={supplier ? 'Empresa' : 'Nombre o razón social'}
                name="name"
                full
                defaultValue={person?.name}
              />
              {!supplier && (
                <Field label="Tipo de documento">
                  <Select name="docType" options={['DNI', 'RUC', 'CE']} defaultValue={person?.docType} />
                </Field>
              )}
              <Input
                label={supplier ? 'RUC ficticio' : 'Documento ficticio'}
                name="doc"
                defaultValue={person?.doc}
              />
              <Input label="Teléfono" name="phone" defaultValue={person?.phone} />
              <Input label="Correo ficticio" type="email" name="email" defaultValue={person?.email} />
              <Input label="Dirección" name="address" defaultValue={person?.address} />
              <Input
                label={supplier ? 'Contacto' : staff ? 'Cargo' : 'Tipo de cliente'}
                name="kind"
                defaultValue={person?.kind || (!staff && !supplier ? 'Minorista' : '')}
              />
              {staff && (
                <>
                  <Field label="Sucursal">
                    <Select name="branch" options={d.branches} defaultValue={person?.branch || site} />
                  </Field>
                  <Field label="Rol">
                    <Select name="role" options={roles} defaultValue={person?.role || 'Vendedor'} />
                  </Field>
                </>
              )}
              <Input
                label={staff ? 'Fecha de ingreso' : 'Registro'}
                name="date"
                type="date"
                defaultValue={person?.date || today()}
              />
              <Field label="Estado">
                <Select
                  name="active"
                  options={['Activo', 'Inactivo']}
                  defaultValue={person?.active === false ? 'Inactivo' : 'Activo'}
                />
              </Field>
              <footer>
                <Button type="submit">Guardar</Button>
              </footer>
            </form>
          ) : (
            person && (
              <>
                <div className="row">
                  <span className="avatar">{initials(person.name)}</span>
                  <div>
                    <h2>{person.kind}</h2>
                    <p>
                      {person.docType} {person.doc} · Alta {show(person.date)}
                    </p>
                  </div>
                </div>
                <p>
                  {person.email} · {person.phone}
                </p>
                <p>{person.address}</p>
                <footer>
                  <Button onClick={() => set(true)}>Editar</Button>
                </footer>
                {supplier ? (
                  <>
                    <h2>Productos suministrados</h2>
                    <Grid heads={['SKU', 'Producto']} rows={items(id).map((x) => [x.sku, x.name])} />
                    <h2>Órdenes</h2>
                    <Grid
                      heads={['Orden', 'Estado']}
                      rows={d.orders
                        .filter((o) => o.supplier === id && matches(o, b))
                        .map((o) => [o.id, o.status])}
                    />
                  </>
                ) : (
                  <>
                    <h2>
                      {staff ? 'Rendimiento comercial' : 'Historial de compras'} ·{' '}
                      {money(revenue(history(id)))}
                    </h2>
                    <Grid
                      heads={['Fecha', 'Venta', 'Total']}
                      rows={history(id).map((s) => [time(s.date), s.id, money(s.total)])}
                    />
                    {!staff && (
                      <>
                        <h2>Pagos pendientes</h2>
                        <Grid
                          heads={['Concepto', 'Vence', 'Saldo']}
                          rows={d.accounts
                            .filter((a) => !a.paid && a.person === id && matches(a, b))
                            .map((a) => [a.note, a.due, money(a.amount)])}
                        />
                      </>
                    )}
                  </>
                )}
              </>
            )
          )}
        </Modal>
      )}
    </>
  )
}
export function Sites({ warehouse }: { warehouse: boolean }) {
  const { d, b, run, role } = useScope(),
    [id, set] = useState(''),
    item = d.branches.find((x) => x.id === id)
  return (
    <>
      <Title title={warehouse ? 'Almacenes' : 'Sucursales'} sub={d.settings.company} />
      <Panel>
        <Grid
          heads={['Sucursal', 'Almacén', 'Dirección', 'Personal', 'Existencias', 'Ventas', 'Acciones']}
          rows={d.branches
            .filter((x) => matches({ branch: x.id }, b))
            .map((x) => [
              x.name,
              x.warehouse,
              x.address,
              d.staff.filter((s) => s.branch === x.id).length,
              sum(d.products, (p) => p.stock[x.id] || 0),
              role === 'Almacenero' ? '—' : money(revenue(salesOf(d, x.id))),
              <Button variant="outline" size="sm" onClick={() => set(x.id)}>
                Detalle
              </Button>,
            ])}
        />
      </Panel>
      {item && (
        <Modal title={item.name} close={() => set('')}>
          <form
            className="formgrid"
            onSubmit={async (e) => {
              e.preventDefault()
              const v = values(e.currentTarget)
              if (
                await run((x, c) => {
                  Object.assign(
                    x.branches.find((y) => y.id === id)!,
                    v,
                  )
                  log(x, { ...c, branch: id }, 'Sucursal actualizada', v.name)
                })
              )
                set('')
            }}
          >
            <Input full label="Nombre" name="name" defaultValue={item.name} />
            <Input label="Almacén" name="warehouse" defaultValue={item.warehouse} />
            <Input label="Dirección" name="address" defaultValue={item.address} />
            <footer>
              <Button type="submit">Guardar</Button>
            </footer>
          </form>
          <Grid
            heads={['Producto', 'Unidades']}
            rows={d.products.map((p) => [p.name, p.stock[id] || 0])}
          />
        </Modal>
      )}
    </>
  )
}
