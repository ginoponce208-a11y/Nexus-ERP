export const roles = ['Administrador', 'Vendedor', 'Almacenero', 'Gerente', 'Cajero'] as const
export type Role = (typeof roles)[number]
export const methods = ['Efectivo', 'Yape', 'Plin', 'Tarjeta', 'Transferencia'] as const
export type Method = (typeof methods)[number]
export type Payment = Partial<Record<Method, number>>
export type Session = { role: Role; user: string }
export type Product = {
  art?: number
  id: string
  name: string
  sku: string
  barcode: string
  category: string
  brand: string
  model: string
  description: string
  specs: string
  cost: number
  price: number
  stock: Record<string, number>
  min: number
  supplier: string
  warranty: string
  active: boolean
  date: string
  image: string
}
export type Person = {
  id: string
  name: string
  docType: string
  doc: string
  phone: string
  email: string
  address: string
  kind: string
  active: boolean
  date: string
  branch: string
  role: Role
}
export type Branch = { id: string; name: string; warehouse: string; address: string }
export type Entry = { id: string; date: string; branch: string; user: string }
export type Line = { product: string; qty: number; price: number; cost: number }
export type Basket = { lines: Line[]; discount: number; tax: number; customer: string }
export type Sale = Entry &
  Basket & {
    payments: Payment
    total: number
    received: number
    status: 'Completada' | 'Anulada' | 'Devuelta'
    quote?: string
  }
export type Quote = Entry &
  Basket & {
    due: string
    note: string
    status: 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Convertida en venta'
  }
export type Order = Entry & {
  lines: Line[]
  supplier: string
  due: string
  status: 'Borrador' | 'Pendiente' | 'En tránsito' | 'Recibida' | 'Cancelada'
  arrival?: string
}
export type Movement = Entry & {
  product: string
  sku: string
  kind: string
  qty: number
  before: number
  after: number
  reason: string
  ref: string
}
export type Flow = Entry & {
  kind: 'Venta' | 'Reversión' | 'Ingreso' | 'Gasto' | 'Retiro' | 'Cobro' | 'Pago' | 'Compra'
  note: string
  amount: number
  method: Method
  drawer: string
}
export type Account = Entry & {
  kind: 'Cobrar' | 'Pagar'
  person: string
  amount: number
  due: string
  note: string
  paid?: string
}
export type Drawer = Entry & { initial: number; closed?: string; counted?: number; expected?: number }
export type EventLog = Entry & { action: string; note: string; read: boolean }
export type Settings = {
  company: string
  info: string
  logo: string
  currency: string
  tax: number
  alerts: boolean
  ticket: string
  home: string
}
export type Data = {
  rev: number
  seq: number
  settings: Settings
  branches: Branch[]
  products: Product[]
  categories: string[]
  brands: string[]
  customers: Person[]
  suppliers: Person[]
  staff: Person[]
  permissions: Record<Role, string[]>
  sales: Sale[]
  quotes: Quote[]
  orders: Order[]
  moves: Movement[]
  flows: Flow[]
  accounts: Account[]
  drawers: Drawer[]
  log: EventLog[]
  read: string[]
  chat: { q: string; a: string; branch: string; values: [string, number][] }[]
}
export type Context = { branch: string; user: string; date: string }
export type Period = { start: string; end: string }
export type Change = (data: Data, ctx: Context) => void
