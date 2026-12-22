import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useScope } from '../../stores/app'
import {
  Button,
  Grid,
  Title,
  Panel,
  Select,
  Field,
  Input,
  Modal,
  values,
  SearchBox,
} from '../../components/ui'
import { check, entry, log, move } from '../../services/operations'
import { label, matches, time, norm, stock } from '../../utils/format'
export function Kardex({ product = '', q = '' }: { product?: string; q?: string }) {
  const { d, b } = useScope()
  return (
    <Grid
      heads={['Fecha', 'Producto', 'Tipo', 'Cantidad', 'Antes', 'Después', 'Responsable', 'Referencia']}
      rows={d.moves
        .filter(
          (x) =>
            matches(x, b) &&
            (!product || x.product === product) &&
            norm(x.sku + x.ref + x.kind + label(d.products, x.product)).includes(norm(q)),
        )
        .map((x) => [
          time(x.date),
          <div>
            {label(d.products, x.product)}
            <small>
              {x.sku} · {label(d.branches, x.branch)}
            </small>
          </div>,
          x.kind,
          x.qty,
          x.before,
          x.after,
          label(d.staff, x.user),
          <div>
            {x.ref}
            <small>{x.reason}</small>
          </div>,
        ])}
    />
  )
}
export function Stock() {
  const { d, site, run } = useScope(),
    [open, set] = useState(false),
    [kind, choose] = useState('Entrada'),
    [product, pick] = useState(''),
    [q, search] = useState('')
  return (
    <>
      <Title title="Movimientos de stock" sub="Historial y Kardex por producto">
        <Button onClick={() => set(true)}>
          <Plus />
          Nuevo movimiento
        </Button>
      </Title>
      <Panel>
        <div className="toolbar">
          <SearchBox value={q} set={search} placeholder="SKU, tipo o referencia" />
          <Select
            options={d.products}
            placeholder="Todos los productos"
            onChange={(e) => pick(e.target.value)}
          />
        </div>
        <Kardex product={product} q={q} />
      </Panel>
      {open && (
        <Modal title="Movimiento de inventario" close={() => set(false)}>
          <form
            className="formgrid"
            onSubmit={async (e) => {
              e.preventDefault()
              const v = values(e.currentTarget)
              if (
                await run((x, c) => {
                  const ref = v.ref || entry(x, c, 'MV').id
                  const qty =
                    kind === 'Ajuste'
                      ? +v.qty -
                        stock(
                          x.products.find((p) => p.id === v.product)!,
                          site,
                        )
                      : +v.qty * (['Salida', 'Transferencia', 'Dañado'].includes(kind) ? -1 : 1)
                  move(x, c, v.product, qty, kind, v.reason, ref)
                  if (kind === 'Transferencia')
                    move(x, { ...c, branch: v.dest }, v.product, -qty, kind, v.reason, ref)
                  log(x, c, kind + ' de inventario', ref)
                })
              )
                set(false)
            }}
          >
            <Field full label={'Origen · ' + label(d.branches, site)}>
              <Select
                name="product"
                options={d.products.map((p) => ({
                  id: p.id,
                  name: p.name + ' · ' + stock(p, site) + ' uds.',
                }))}
                defaultValue={product}
              />
            </Field>
            <Field label="Tipo">
              <Select
                options={['Entrada', 'Salida', 'Ajuste', 'Transferencia', 'Dañado', 'Devolución']}
                value={kind}
                onChange={(e) => choose(e.target.value)}
              />
            </Field>
            <Input
              type="number"
              name="qty"
              label={kind === 'Ajuste' ? 'Stock final' : 'Cantidad'}
              min={kind === 'Ajuste' ? 0 : 1}
            />
            {kind === 'Transferencia' && (
              <Field full label="Destino">
                <Select name="dest" options={d.branches.filter((x) => x.id !== site)} />
              </Field>
            )}
            <Input full label="Motivo" name="reason" />
            <Input
              full
              label="Documento de referencia"
              name="ref"
              required={false}
              placeholder="Automático"
            />
            <footer>
              <Button type="submit">Registrar movimiento</Button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  )
}
export function Taxonomy({ brands }: { brands: boolean }) {
  const { d, run } = useScope(),
    key = brands ? 'brands' : 'categories',
    attr = brands ? 'brand' : 'category',
    name = brands ? 'Marca' : 'Categoría',
    [old, set] = useState<string | null>(null)
  return (
    <>
      <Title title={name + 's'}>
        <Button onClick={() => set('')}>
          <Plus />
          Nueva {name.toLowerCase()}
        </Button>
      </Title>
      <Panel>
        <Grid
          heads={[name, 'Productos', 'Acciones']}
          rows={d[key].map((n) => [
            n,
            d.products.filter((x) => x[attr] === n).length,
            <Button variant="outline" size="sm" onClick={() => set(n)}>
              Editar
            </Button>,
          ])}
        />
      </Panel>
      {old !== null && (
        <Modal title={name} close={() => set(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const n = values(e.currentTarget).name.trim()
              if (
                await run((x, c) => {
                  check(
                    n && !x[key].some((k) => norm(k) === norm(n) && k !== old),
                    'Nombre no válido o duplicado',
                  )
                  if (old) {
                    x[key][x[key].indexOf(old)] = n
                    x.products.forEach((p) => {
                      if (p[attr] === old) p[attr] = n
                    })
                  } else x[key].push(n)
                  log(x, c, name, n)
                })
              )
                set(null)
            }}
          >
            <Input label="Nombre" name="name" defaultValue={old} />
            <footer>
              <Button type="submit">Guardar</Button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  )
}
