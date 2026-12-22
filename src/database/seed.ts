import type { Data, Context, Line, Person } from '../types/model'
import { methods } from '../types/model'
import { defaults } from '../routes/menu'
import { day, shift, stamp } from '../utils/format'
import {
  close,
  current,
  entry,
  expected,
  flow,
  move,
  open,
  receive,
  sell,
  totals,
} from '../services/operations'
import { catalog } from './catalog'
function person(i: number, type: string, date: string): Person {
  const employee = type === 'E',
    supplier = type === 'P'
  const name = supplier
    ? [
        'Andes Digital',
        'Tecno Red',
        'Pixel Lima',
        'Orbit Hardware',
        'Byte Import',
        'Nova Distribución',
        'Norte PC',
        'Circuito Sur',
        'Perú Chips',
        'Macro Tech',
        'Link Mayorista',
        'Conecta TI',
        'DigiPro',
        'Suma Data',
        'Red Global',
      ][i] + ' SAC'
    : employee
      ? [
          'Gino Pérez',
          'Lucía Montes',
          'Marco Vera',
          'Sara Ruiz',
          'Diego León',
          'Valeria Luna',
          'Carlos Prado',
          'Andrea Soto',
          'Luis Díaz',
          'Sofía Ríos',
          'David Ramos',
          'Elena Flores',
        ][i]
      : ['Ana', 'Bruno', 'Camila', 'Daniel', 'Eva', 'Felipe', 'Gabriela', 'Hugo', 'Isabel', 'José'][
          i % 10
        ] +
        ' ' +
        ['Vega', 'Salas', 'Torres', 'Paz', 'Costa'][Math.floor(i / 10)]
  const role = employee
    ? (
        [
          'Administrador',
          'Vendedor',
          'Almacenero',
          'Cajero',
          'Gerente',
          'Vendedor',
          'Almacenero',
          'Cajero',
          'Vendedor',
          'Vendedor',
          'Almacenero',
          'Cajero',
        ] as const
      )[i]
    : 'Vendedor'
  return {
    id: type + i,
    name,
    docType: supplier ? 'RUC' : 'DNI',
    doc: (supplier ? '2000000' : '0000') + String(1000 + i),
    email: type + i + '@example.test',
    phone: '000 000 ' + (100 + i),
    address: 'Av. Demo ' + (120 + i),
    kind: employee ? role : supplier ? 'Contacto ' + (i + 1) : i % 5 ? 'Minorista' : 'Mayorista',
    active: true,
    date,
    role,
    branch: employee ? 'B' + Math.floor(i / 4) : '',
  }
}
export function seed(now = stamp()): Data {
  let n = 42917
  const rand = (limit: number) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return Math.floor((n / 4294967296) * limit)
  }
  const date = shift(now, -364)
  const people = (num: number, type: string) =>
    Array.from({ length: num }, (_, i) => person(i, type, date))
  const d: Data = {
    rev: 1,
    seq: 0,
    settings: {
      company: 'Nexus Technology',
      info: 'Lima, Perú · nexus@example.test',
      logo: '',
      currency: 'S/',
      tax: 1800,
      alerts: true,
      ticket: 'A4',
      home: 'B0',
    },
    branches: ['Lima Centro', 'San Juan de Lurigancho', 'Miraflores'].map((name, i) => ({
      id: 'B' + i,
      name,
      warehouse: 'Almacén ' + name,
      address: 'Av. Tecnología ' + (100 + i),
    })),
    staff: people(12, 'E'),
    suppliers: people(15, 'P'),
    customers: people(50, 'D'),
    categories: catalog.map((x) => x[0]),
    brands: [],
    products: [],
    moves: [],
    orders: [],
    sales: [],
    flows: [],
    drawers: [],
    log: [],
    quotes: [],
    accounts: [],
    chat: [],
    read: [],
    permissions: structuredClone(defaults),
  }
  for (const [category, specs, list] of catalog)
    for (const item of list.split('|')) {
      const [name, amount] = item.split(':'),
        [brand, ...model] = name.split(' '),
        price = +amount * 100,
        i = d.products.length
      if (!d.brands.includes(brand)) d.brands.push(brand)
      d.products.push({
        art: d.categories.indexOf(category),
        id: 'P' + i,
        sku: 'NX-' + (1001 + i),
        barcode: String(7700000000001 + i),
        name,
        model: model.join(' '),
        category,
        brand,
        specs,
        description: category + ' · ' + name,
        cost: Math.round((price * (65 + rand(20))) / 100),
        price,
        stock: {},
        min: 4,
        supplier: 'P' + (i % 15),
        warranty: '12 meses',
        active: true,
        date,
        image: '',
      })
    }
  const line = (idx: number, qty: number, buy = false): Line => {
    const p = d.products[idx]
    return { product: p.id, price: buy ? p.cost : p.price, cost: p.cost, qty }
  }
  for (const [i, b] of d.branches.entries()) {
    const ctx: Context = { branch: b.id, user: 'E' + (i * 4 + 1), date }
    const plan = Array.from({ length: 365 }, (_, k) =>
      Array.from({ length: k === 364 ? 4 : k % 4 === 0 ? 0 : rand(3) + (k > 335 ? 1 : 0) }, () => [
        line(rand(4) ? rand(d.products.length) : [30, 35, 40, 8, 0][rand(5)], 1 + rand(2)),
      ]),
    )
    const incoming = Array.from({ length: 34 }, (_, j) =>
      line((j * 7 + i) % d.products.length, 2 + rand(4), true),
    )
    for (const [idx, p] of d.products.entries()) {
      const demand = plan
        .flat(2)
        .filter((l) => l.product === p.id)
        .reduce((s, l) => s + l.qty, 0)
      const supply = incoming.filter((l) => l.product === p.id).reduce((s, l) => s + l.qty, 0)
      let net = 0,
        required = 0
      for (const [k, orders] of plan.entries()) {
        if (k % 11 === 0 && incoming[k / 11].product === p.id) net += incoming[k / 11].qty
        for (const lines of orders) for (const l of lines) if (l.product === p.id) net -= l.qty
        required = Math.max(required, -net)
      }
      const initial = Math.max(1, required, demand + (idx % 11 === 0 ? idx % 4 : 8 + rand(22)) - supply)
      move(d, ctx, p.id, initial, 'Entrada', 'Saldo inicial', 'INV-001')
    }
    for (let k = 0; k < 365; k++) {
      const dt = shift(date, k)
      const setTime = (hour: number) => {
        const t =
          dt + 'T' + String(hour).padStart(2, '0') + ':' + String(rand(60)).padStart(2, '0') + ':00.000'
        ctx.date = t > now ? now : t
      }
      setTime(8)
      open(d, ctx, 100000)
      if (k % 11 === 0) {
        const l = incoming[k / 11],
          order = {
            ...entry(d, ctx, 'OC'),
            supplier: d.products.find((p) => p.id === l.product)!.supplier,
            lines: [l],
            status: 'Pendiente' as const,
            due: shift(dt, 5),
          }
        d.orders.unshift(order)
        receive(d, ctx, order.id, k >= 350)
      }
      if (k % 5 === 0)
        flow(
          d,
          ctx,
          'Gasto',
          -(5000 + rand(33000)),
          'Transferencia',
          ['Internet', 'Transporte', 'Publicidad', 'Mantenimiento'][rand(4)],
        )
      if (k % 23 === 0) flow(d, ctx, 'Ingreso', 12500, 'Yape', 'Soporte técnico')
      for (const [j, lines] of plan[k].entries()) {
        setTime(10 + j * 2)
        const basket = { lines, tax: 1800, discount: 0, customer: 'D' + rand(50) },
          total = totals(basket).total,
          method = methods[rand(5)]
        sell(
          d,
          { ...ctx, user: rand(3) ? ctx.user : 'E' + i * 4 },
          basket,
          { [method]: total },
          method === 'Efectivo' ? total : 0,
        )
      }
      if (k > 355) {
        d.quotes.unshift({
          ...entry(d, ctx, 'CT'),
          customer: 'D' + rand(50),
          lines: [line(rand(50), 2)],
          tax: 1800,
          discount: 0,
          due: shift(dt, 5),
          status: 'Pendiente',
          note: 'Entrega en tienda',
        })
        d.accounts.unshift({
          ...entry(d, ctx, 'CC'),
          kind: 'Cobrar',
          person: 'D' + rand(50),
          amount: 10000 + rand(35000),
          due: shift(dt, 7),
          note: 'Servicio técnico a crédito',
        })
        if (k % 3 === 0) {
          const l = line(rand(20), 5, true)
          d.orders.unshift({
            ...entry(d, ctx, 'OC'),
            supplier: d.products.find((p) => p.id === l.product)!.supplier,
            lines: [l],
            status: 'En tránsito',
            due: shift(dt, 8),
          })
        }
      }
      if (dt !== day(now)) {
        setTime(20)
        close(d, ctx, expected(d, current(d, b.id)!))
      }
    }
  }
  for (const list of [d.sales, d.log, d.flows, d.orders, d.quotes, d.moves, d.drawers, d.accounts])
    list.sort((a, b) => b.date.localeCompare(a.date))
  return d
}
