import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ShieldCheck,
  ShoppingBag,
  Boxes,
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  LockKeyhole,
  ChevronRight,
  ChartNoAxesCombined,
  Store,
  Package,
  Info,
} from 'lucide-react'
import { useApp } from '../../stores/app'
import { Button, Icon } from '../../components/ui'
import { useNavigate } from 'react-router'
import { roles } from '../../types/model'
export function Logo() {
  const logo = useApp((s) => s.data.settings.logo)
  return (
    <div className="logo">
      <img src={logo || './branding.svg'} alt="Nexus" />
      <span>
        NEXUS <b>ERP</b>
      </span>
    </div>
  )
}
const schema = z.object({ email: z.email(), password: z.string().min(1) })
export default function Login() {
  const [visible, toggle] = useState(false),
    [remember, set] = useState(false),
    [error, fail] = useState('')
  const { data, login } = useApp(),
    navigate = useNavigate()
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: 'admin@nexus.test', password: 'demo' },
  })
  const names = ['admin', 'ventas', 'almacen']
  function enter(i: number) {
    const role = roles[i],
      staff = data.staff.find((p) => p.active && p.role === role)
    if (!staff || !data.permissions[role].length) return fail('Este perfil no tiene acceso.')
    login({ role, user: staff.id }, remember)
    navigate('/' + data.permissions[role][0], { replace: true })
  }
  return (
    <main className="login">
      <section className="intro">
        <Logo />
        <div className="pitch">
          <div className="eyebrow">
            <span /> Sistema de gestión empresarial
          </div>
          <h1>
            Todo tu negocio,
            <br />
            <em>en un solo lugar.</em>
          </h1>
          <p>Conecta ventas, inventario y finanzas para tomar mejores decisiones en tiempo real.</p>
        </div>
        <img
          src="./core.svg"
          className="core"
          alt="Núcleo digital de Nexus conectado con gráficos de negocio"
        />
        <div className="benefits">
          <span>
            <Store />
            Ventas ágiles
          </span>
          <span>
            <Package />
            Stock en vivo
          </span>
          <span>
            <ChartNoAxesCombined />
            Analítica
          </span>
        </div>
      </section>
      <section className="loginright">
        <div className="access">
          <Logo />
          <h1>Inicia sesión</h1>
          <p>Accede a tu espacio de trabajo en Nexus ERP.</p>
          <form
            onSubmit={handleSubmit(
              (f) => {
                const i = names.indexOf(f.email.split('@')[0])
                if (i < 0 || f.email !== names[i] + '@nexus.test' || f.password !== 'demo')
                  fail('Usa el acceso de demostración indicado.')
                else enter(i)
              },
              () => fail('Completa el correo y la contraseña de prueba.'),
            )}
            autoComplete="off"
          >
            <label>
              Correo electrónico
              <div className="search">
                <Mail />
                <input type="email" autoComplete="off" {...register('email')} />
              </div>
            </label>
            <label>
              Contraseña
              <div className="search">
                <LockKeyhole />
                <input
                  type={visible ? 'text' : 'password'}
                  autoComplete="off"
                  {...register('password')}
                />
                <Icon
                  title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => toggle(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </Icon>
              </div>
            </label>
            <div className="between wrap">
              <label className="row">
                <input type="checkbox" checked={remember} onChange={(e) => set(e.target.checked)} />
                Recordarme
              </label>
              <small>Clave de prueba · demo</small>
            </div>
            {error && (
              <p role="alert" className="negative">
                {error}
              </p>
            )}
            <Button type="submit">
              Iniciar sesión <ArrowRight />
            </Button>
          </form>
          <div className="divider">Acceso rápido de demostración</div>
          {[ShieldCheck, ShoppingBag, Boxes].map((Icon, i) => (
            <button key={i} className="profilebtn" onClick={() => enter(i)}>
              <span className={'tile t' + i}>
                <Icon />
              </span>
              <div>
                <strong>{roles[i]}</strong>
                <small>
                  {
                    [
                      'Acceso completo al sistema',
                      'Punto de venta, clientes y ventas',
                      'Inventario, movimientos y proveedores',
                    ][i]
                  }
                </small>
              </div>
              <ChevronRight />
            </button>
          ))}
          <div className="hint row">
            <Info />
            Demostración local. Usa solo datos ficticios.
          </div>
        </div>
      </section>
    </main>
  )
}
