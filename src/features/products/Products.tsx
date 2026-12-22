import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Plus, LayoutGrid, List, Ellipsis, Copy, PenLine } from 'lucide-react'
import { useScope } from '../../stores/app'
import {
  Badge,
  Button,
  Confirm,
  Exports,
  Field,
  Grid,
  Icon,
  ImageField,
  Input,
  Modal,
  Panel,
  SearchBox,
  Select,
  Title,
  values,
} from '../../components/ui'
import { cents, label, money, norm, show, stock, today } from '../../utils/format'
import { entry, saveProduct, log } from '../../services/operations'
import type { Product } from '../../types/model'
import { Art } from './Art'
import { Kardex } from './Stock'
export const state = (p: Product, b: string) =>
  !p.active
    ? 'Inactivo'
    : stock(p, b) === 0
      ? 'Agotado'
      : stock(p, b) <= p.min
        ? 'Stock bajo'
        : 'Disponible'
export function Availability({ p, b }: { p: Product; b: string }) {
  const s = state(p, b)
  return (
    <Badge
      tone={s === 'Inactivo' ? 'gray' : s === 'Agotado' ? 'red' : s === 'Stock bajo' ? 'amber' : 'green'}
    >
      {s}
    </Badge>
  )
}
const margin = (p: Product) => (((p.price - p.cost) * 100) / p.price).toFixed(1) + '%'
export function Products() {
  const { d, b, run, role, notify } = useScope(),
    [params] = useSearchParams(),
    [q, search] = useState(params.get('q') || ''),
    [cat, category] = useState(''),
    [brand, setBrand] = useState(''),
    [status, setStatus] = useState(''),
    [sort, order] = useState(''),
    [grid, view] = useState(false),
    [mode, set] = useState(''),
    [id, pick] = useState(''),
    [image, picture] = useState('')
  const read = role === 'Vendedor',
    p = d.products.find((x) => x.id === id),
    edit = mode === 'Editar'
  const list = d.products.filter(
    (x) =>
      (!read || (x.active && stock(x, b) > 0)) &&
      (!cat || x.category === cat) &&
      (!brand || x.brand === brand) &&
      (!status || state(x, b) === status) &&
      norm(x.name + x.sku + x.barcode).includes(norm(q)),
  )
  if (sort) list.sort((a, b) => (a.price - b.price) * (sort === 'Menor precio' ? 1 : -1))
  function open(x?: Product) {
    pick(x?.id || '')
    picture(x?.image || '')
    set(x ? 'Detalle' : 'Nuevo')
  }
  const heads = ['Producto', 'SKU', 'Categoría', 'Marca', 'Precio', 'Stock', 'Estado']
  return (
    <>
      <Title title="Productos" sub={list.length + ' referencias · Precios antes de impuestos'}>
        <Exports
          pdf={false}
          report={{
            title: 'Productos',
            heads,
            rows: list.map((x) => [
              x.name,
              x.sku,
              x.category,
              x.brand,
              x.price / 100,
              stock(x, b),
              state(x, b),
            ]),
          }}
        />
        {!read && (
          <Button onClick={() => open()}>
            <Plus />
            Nuevo producto
          </Button>
        )}
      </Title>
      <Panel>
        <div className="toolbar">
          <SearchBox value={q} set={search} placeholder="Nombre, SKU o código de barras" />
          <Select
            placeholder="Categorías"
            options={d.categories}
            onChange={(e) => category(e.target.value)}
          />
          <Select placeholder="Marcas" options={d.brands} onChange={(e) => setBrand(e.target.value)} />
          <Select
            placeholder="Stock"
            options={['Disponible', 'Stock bajo', 'Agotado', 'Inactivo']}
            onChange={(e) => setStatus(e.target.value)}
          />
          <Select
            placeholder="Precio"
            options={['Menor precio', 'Mayor precio']}
            onChange={(e) => order(e.target.value)}
          />
          <Icon title="Tabla" onClick={() => view(false)}>
            <List />
          </Icon>
          <Icon title="Cuadrícula" onClick={() => view(true)}>
            <LayoutGrid />
          </Icon>
        </div>
        {grid && list.length ? (
          <div className="products">
            {list.map((x) => (
              <button className="product" key={x.id} onClick={() => open(x)}>
                <Art p={x} />
                <strong>{x.name}</strong>
                <code>{x.sku}</code>
                <div className="between wrap">
                  <b>{money(x.price)}</b>
                  <Availability p={x} b={b} />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <Grid
            heads={[...heads, 'Acciones']}
            rows={list.map((x) => [
              <button className="row left" onClick={() => open(x)}>
                <Art p={x} />
                <strong>{x.name}</strong>
              </button>,
              <code>{x.sku}</code>,
              x.category,
              x.brand,
              money(x.price),
              stock(x, b),
              <Availability p={x} b={b} />,
              <Icon title={'Acciones de ' + x.name} onClick={() => open(x)}>
                <Ellipsis />
              </Icon>,
            ])}
          />
        )}
      </Panel>
      {mode && (
        <Modal
          side
          wide
          title={mode === 'Detalle' ? 'Detalle de producto' : mode + ' producto'}
          close={() => set('')}
        >
          {mode === 'Detalle' && p ? (
            <>
              <div className="row feature">
                <Art p={p} />
                <div>
                  <code>
                    {p.sku} · {p.barcode}
                  </code>
                  <h2>{p.name}</h2>
                  <p>
                    {p.brand} · {p.category} · {p.model}
                  </p>
                  <Availability p={p} b={b} />
                </div>
              </div>
              <p>{p.description}</p>
              <p>
                {p.specs} · Garantía {p.warranty}
              </p>
              <p>
                {money(p.price)} · Alta {show(p.date)}
              </p>
              {!read && (
                <>
                  <p>
                    Costo {money(p.cost)} · Margen {margin(p)} · {label(d.suppliers, p.supplier)}
                  </p>
                  <p>Mínimo {p.min} uds.</p>
                  {d.branches.map((x) => (
                    <div className="listitem" key={x.id}>
                      {x.warehouse}
                      <b>{stock(p, x.id)} uds.</b>
                    </div>
                  ))}
                  <footer>
                    <Confirm
                      title={p.active ? 'Desactivar' : 'Activar'}
                      note={p.name}
                      action={async () => {
                        if (
                          await run((x, c) => {
                            x.products.find((v) => v.id === id)!.active = !p.active
                            log(x, c, p.active ? 'Producto desactivado' : 'Producto activado', p.name)
                          })
                        )
                          set('')
                      }}
                    />
                    <Button variant="outline" onClick={() => set('Duplicar')}>
                      <Copy />
                      Duplicar
                    </Button>
                    <Button onClick={() => set('Editar')}>
                      <PenLine />
                      Editar
                    </Button>
                  </footer>
                  <h2>Kardex</h2>
                  <Kardex product={id} />
                </>
              )}
            </>
          ) : (
            <form
              className="formgrid"
              onSubmit={async (e) => {
                e.preventDefault()
                const v = values(e.currentTarget)
                if (!v.name.trim() || !v.sku.trim() || !v.barcode.trim())
                  return notify('Completa los datos de identificación')
                if (
                  await run((x, c) =>
                    saveProduct(x, c, {
                      art: v.category === p?.category ? p?.art : undefined,
                      id: edit ? id : entry(x, c, 'PR').id,
                      name: v.name.trim(),
                      sku: v.sku.trim().toUpperCase(),
                      barcode: v.barcode.trim(),
                      category: v.category,
                      brand: v.brand,
                      model: v.model,
                      description: v.description,
                      specs: v.specs,
                      price: cents(v.price),
                      cost: cents(v.cost),
                      min: +v.min,
                      supplier: v.supplier,
                      warranty: v.warranty,
                      active: edit ? p!.active : true,
                      date: edit ? p!.date : today(),
                      image,
                      stock: Object.fromEntries(x.branches.map((a) => [a.id, +v[a.id]])),
                    }),
                  )
                )
                  set('')
              }}
            >
              <h3>Identificación</h3>
              <ImageField value={image} set={picture} />
              <Input full label="Nombre del producto" name="name" defaultValue={p?.name} />
              <Input label="SKU único" name="sku" defaultValue={edit ? p?.sku : ''} />
              <Input label="Código de barras" name="barcode" defaultValue={edit ? p?.barcode : ''} />
              <Field label="Categoría">
                <Select name="category" options={d.categories} defaultValue={p?.category} />
              </Field>
              <Field label="Marca">
                <Select name="brand" options={d.brands} defaultValue={p?.brand} />
              </Field>
              <Input label="Modelo" name="model" required={false} defaultValue={p?.model} />
              <Input label="Garantía" name="warranty" defaultValue={p?.warranty || '12 meses'} />
              <Input
                full
                label="Descripción"
                name="description"
                required={false}
                defaultValue={p?.description}
              />
              <Input
                full
                label="Especificaciones técnicas"
                name="specs"
                required={false}
                defaultValue={p?.specs}
              />
              <h3>Precios y abastecimiento</h3>
              <Input
                label="Precio de compra"
                type="number"
                step=".01"
                min="0"
                name="cost"
                defaultValue={p && p.cost / 100}
              />
              <Input
                label="Precio de venta"
                name="price"
                type="number"
                step=".01"
                min=".01"
                defaultValue={p && p.price / 100}
              />
              <Field label="Proveedor">
                <Select
                  name="supplier"
                  required
                  options={d.suppliers.filter((s) => s.active || s.id === p?.supplier)}
                  defaultValue={p?.supplier}
                />
              </Field>
              <Input label="Stock mínimo" name="min" type="number" min="0" defaultValue={p?.min ?? 4} />
              <h3>Stock por almacén</h3>
              {d.branches.map((x) => (
                <Input
                  key={x.id}
                  label={x.name}
                  name={x.id}
                  min="0"
                  max="1000000"
                  type="number"
                  defaultValue={edit ? stock(p!, x.id) : 0}
                />
              ))}
              <footer>
                <Button type="submit">Guardar producto</Button>
              </footer>
            </form>
          )}
        </Modal>
      )}
    </>
  )
}
