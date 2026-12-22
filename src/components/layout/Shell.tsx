import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import {
  PanelLeft,
  Menu,
  Bell,
  Moon,
  Sun,
  LogOut,
  ChevronDown,
  ChevronRight,
  Search,
  MapPin,
  CheckCheck,
  X,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Logo } from '../../features/auth/Login'
import { menu } from '../../routes/menu'
import { useScope } from '../../stores/app'
import { Button, Icon, Modal, Empty } from '../ui'
import { initials, label, norm, stock } from '../../utils/format'
import { alerts } from '../../services/alerts'
export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const { d, session, b, dark, toggle, select, role, user, login, run } = useScope(),
    navigate = useNavigate()
  const [mini, collapse] = useState(false),
    [mobile, expand] = useState(false),
    [panel, set] = useState(''),
    [q, search] = useState('')
  const items = menu.filter((x) => d.permissions[role].includes(x[0])),
    active = items.find((x) => x[0] === path),
    name = label(d.staff, user)
  const notifications = alerts(d, b, role, user),
    unread = notifications.filter((a) => !a.read)
  function go(p: string) {
    set('')
    expand(false)
    navigate('/' + p)
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        set('search')
      }
      if (e.key === 'Escape') {
        expand(false)
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.querySelector('.navlink.active')?.scrollIntoView({ block: 'nearest' })
  }, [path])
  return (
    <div className={'shell ' + (mini ? 'mini ' : '') + (mobile ? 'mobile' : '')}>
      {mobile && <div className="backdrop" onClick={() => expand(false)} />}
      <aside>
        <div className="between">
          <Logo />
          <Icon title="Cerrar navegación" className="mobileonly" onClick={() => expand(false)}>
            <X />
          </Icon>
        </div>
        <nav>
          {items.map(([key, title, I, group], i) => (
            <div key={key}>
              {items[i - 1]?.[3] !== group && <div className="groupname">{group}</div>}
              <NavLink title={title} className="navlink" to={'/' + key} onClick={() => expand(false)}>
                <I />
                <span>{title}</span>
              </NavLink>
            </div>
          ))}
        </nav>
        <button className="userblock" onClick={() => set('profile')}>
          <span className="avatar">{initials(name)}</span>
          <div>
            <strong>{name}</strong>
            <small>{role}</small>
          </div>
          <ChevronDown />
        </button>
      </aside>
      <div className="workspace">
        <div className="top">
          <Icon className="desktoponly" title="Contraer menú" onClick={() => collapse(!mini)}>
            <PanelLeft />
          </Icon>
          <Icon className="mobileonly" title="Abrir menú" onClick={() => expand(true)}>
            <Menu />
          </Icon>
          <span className="crumb">
            {active?.[3]} <ChevronRight />
            {active?.[1]}
          </span>
          <button
            className="global"
            aria-label="Buscar en Nexus"
            onClick={() => {
              search('')
              set('search')
            }}
          >
            <Search />
            <span>Buscar en Nexus…</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="branch">
            <MapPin />
            <select
              title={b ? label(d.branches, b) : 'Todas las sucursales'}
              aria-label="Sucursal"
              value={b}
              disabled={role !== 'Administrador'}
              onChange={(e) => select(e.target.value)}
            >
              {role === 'Administrador' && <option value="">Todas las sucursales</option>}
              {d.branches.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </div>
          <Icon title="Cambiar tema" onClick={toggle}>
            {dark ? <Sun /> : <Moon />}
          </Icon>
          <Icon title="Notificaciones" className="relative" onClick={() => set('alerts')}>
            <Bell />
            {!!unread.length && d.settings.alerts && <i className="dot" />}
          </Icon>
          <button className="avatar" title="Mi perfil" onClick={() => set('profile')}>
            {initials(name)}
          </button>
        </div>
        <motion.main
          className="content"
          key={path + b + session?.user}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
        >
          {children}
        </motion.main>
      </div>
      {panel === 'profile' && (
        <Modal title="Mi perfil" close={() => set('')}>
          <div className="row">
            <span className="avatar">{initials(name)}</span>
            <div>
              <strong>{name}</strong>
              <p>
                {role} · {d.settings.company}
              </p>
            </div>
          </div>
          <footer>
            <Button
              onClick={() => {
                login(null)
                navigate('/')
              }}
            >
              <LogOut />
              Cerrar sesión
            </Button>
          </footer>
        </Modal>
      )}
      {panel === 'alerts' && (
        <Modal title="Notificaciones" side close={() => set('')}>
          <Button
            variant="outline"
            disabled={!unread.length}
            onClick={() =>
              run((x) => {
                x.read.push(...unread.map((a) => user + a.id))
              }, 'Notificaciones leídas')
            }
          >
            <CheckCheck />
            Marcar todas como leídas
          </Button>
          {!notifications.length && <Empty />}
          {notifications.map((a) => (
            <button
              className="listitem"
              key={a.id}
              onClick={async () => {
                if (!a.read)
                  await run((x) => {
                    x.read.push(user + a.id)
                  }, '')
                go(a.link)
              }}
            >
              <div>
                <strong>{a.title}</strong>
                <small>{a.text}</small>
              </div>
              {!a.read && <i />}
            </button>
          ))}
        </Modal>
      )}
      {panel === 'search' && (
        <Modal title="Buscar en Nexus" close={() => set('')}>
          <input
            autoFocus
            value={q}
            onChange={(e) => search(e.target.value)}
            placeholder="Módulos, productos, SKU, clientes…"
          />
          {items
            .filter((x) => norm(x[1]).includes(norm(q)))
            .map(([key, title, I]) => (
              <button className="listitem" onClick={() => go(key)} key={key}>
                <I />
                {title}
              </button>
            ))}
          {q &&
            ['productos', 'clientes']
              .filter((key) => d.permissions[role].includes(key))
              .map((key) =>
                (key === 'productos' ? d.products : d.customers)
                  .filter(
                    (x) =>
                      norm(x.name + ('sku' in x ? x.sku + x.barcode : x.doc)).includes(norm(q)) &&
                      ('sku' in x && role === 'Vendedor' ? x.active && stock(x, b) > 0 : true),
                  )
                  .slice(0, 8)
                  .map((x) => (
                    <button
                      key={x.id}
                      className="listitem"
                      onClick={() => go(key + '?q=' + encodeURIComponent(x.name))}
                    >
                      {x.name}
                      <small>{key}</small>
                    </button>
                  )),
              )}
        </Modal>
      )}
    </div>
  )
}
