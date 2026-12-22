import { lazy, Suspense, useEffect } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useApp } from './stores/app'
import { allowed } from './routes/menu'
import Login from './features/auth/Login'
import { Shell } from './components/layout/Shell'
const Dashboard = lazy(() =>
  import('./features/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })),
)
import { Products } from './features/products/Products'
import { Stock, Taxonomy } from './features/products/Stock'
import { Pos } from './features/pos/Pos'
import { Sales } from './features/sales/Sales'
import { Orders } from './features/purchases/Orders'
import { Directory, Sites } from './features/admin/Directory'
import { Admin } from './features/admin/Admin'
const Finance = lazy(() => import('./features/finance/Finance').then((m) => ({ default: m.Finance })))
const Accounts = lazy(() => import('./features/finance/Finance').then((m) => ({ default: m.Accounts })))
const Cash = lazy(() => import('./features/finance/Finance').then((m) => ({ default: m.Cash })))
import { Reports } from './features/reports/Reports'
const AI = lazy(() => import('./features/ai/AI').then((m) => ({ default: m.AI })))
function Page({ path }: { path: string }) {
  switch (path) {
    case 'dashboard':
    case 'analitica':
      return <Dashboard analytics={path === 'analitica'} />
    case 'productos':
      return <Products />
    case 'categorias':
    case 'marcas':
      return <Taxonomy brands={path === 'marcas'} />
    case 'movimientos':
      return <Stock />
    case 'pos':
      return <Pos />
    case 'ventas':
      return <Sales />
    case 'cotizaciones':
    case 'compras':
    case 'ordenes':
      return <Orders mode={path} />
    case 'clientes':
    case 'proveedores':
    case 'empleados':
      return (
        <Directory
          kind={path === 'clientes' ? 'customers' : path === 'proveedores' ? 'suppliers' : 'staff'}
        />
      )
    case 'almacenes':
    case 'sucursales':
      return <Sites warehouse={path === 'almacenes'} />
    case 'caja':
      return <Cash />
    case 'finanzas':
      return <Finance />
    case 'cobrar':
    case 'pagar':
      return <Accounts inbound={path === 'cobrar'} />
    case 'reportes':
      return <Reports />
    case 'ai':
    case 'prediccion':
    case 'reposicion':
      return <AI mode={path} />
    default:
      return <Admin mode={path} />
  }
}
export default function App() {
  const { data, session, error, toast, dark, busy } = useApp(),
    location = useLocation(),
    path = location.pathname.slice(1)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])
  if (!data)
    return (
      <div className="loading">
        <img width="46" src="./branding.svg" alt="Nexus" />
        {error || 'Preparando tu espacio…'}
      </div>
    )
  if (!session) return <Login />
  if (!allowed(data.permissions, session.role, path))
    return <Navigate to={'/' + data.permissions[session.role][0]} replace />
  return (
    <>
      <Shell path={path}>
        <Suspense fallback={<p>Cargando módulo…</p>}>
          <Page key={location.search} path={path} />
        </Suspense>
      </Shell>
      {busy && <div className="progress" />}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  )
}
