import { useState } from 'react'
import { useScope } from '../../stores/app'
import {
  Button,
  Confirm,
  Field,
  Grid,
  ImageField,
  Input,
  Panel,
  SearchBox,
  Select,
  Title,
  values,
} from '../../components/ui'
import { cents, label, matches, norm, time } from '../../utils/format'
import { check, log } from '../../services/operations'
import { menu } from '../../routes/menu'
import { roles } from '../../types/model'
export function Admin({ mode }: { mode: string }) {
  const { d, b, user, login, run, reset, dark, toggle } = useScope(),
    s = d.settings,
    [generation, refresh] = useState(0),
    [logo, set] = useState(s.logo),
    [q, search] = useState(''),
    [permissions, update] = useState(d.permissions)
  if (mode === 'auditoria')
    return (
      <>
        <Title title="Auditoría" sub="Historial local de operaciones" />
        <Panel>
          <div className="toolbar">
            <SearchBox value={q} set={search} />
          </div>
          <Grid
            heads={['Referencia', 'Fecha', 'Usuario', 'Sucursal', 'Operación', 'Detalle']}
            rows={d.log
              .filter(
                (a) =>
                  matches(a, b) && norm(a.note + a.action + label(d.staff, a.user)).includes(norm(q)),
              )
              .map((a) => [
                a.id,
                time(a.date),
                label(d.staff, a.user),
                label(d.branches, a.branch),
                a.action,
                a.note,
              ])}
          />
        </Panel>
      </>
    )
  if (mode === 'roles')
    return (
      <>
        <Title
          title="Usuarios y roles"
          sub="Permisos de interfaz simulados. El administrador conserva acceso completo."
        >
          <Button
            onClick={() =>
              run((x, c) => {
                check(
                  roles.every((r) => permissions[r].length),
                  'Cada rol debe conservar un módulo',
                )
                x.permissions = permissions
                log(x, c, 'Permisos actualizados', 'Matriz de roles')
              })
            }
          >
            Guardar permisos
          </Button>
        </Title>
        <Panel>
          <Grid
            limit={30}
            compact
            heads={['Módulo', ...roles]}
            rows={menu.map(([k, title]) => [
              title,
              ...roles.map((r) => (
                <input
                  type="checkbox"
                  aria-label={r + ' · ' + title}
                  disabled={r === 'Administrador'}
                  checked={permissions[r].includes(k)}
                  onChange={(e) =>
                    update({
                      ...permissions,
                      [r]: e.target.checked
                        ? [...permissions[r], k]
                        : permissions[r].filter((p) => p !== k),
                    })
                  }
                />
              )),
            ])}
          />
        </Panel>
        <Panel title="Probar perfil">
          <Grid
            heads={['Usuario', 'Rol', 'Sucursal', 'Acciones']}
            rows={d.staff
              .filter((p) => p.active)
              .map((p) => [
                p.name,
                p.role,
                label(d.branches, p.branch),
                <Button
                  size="sm"
                  disabled={p.id === user}
                  onClick={() => login({ user: p.id, role: p.role })}
                >
                  Entrar
                </Button>,
              ])}
          />
        </Panel>
      </>
    )
  return (
    <>
      <Title title="Configuración" sub="Preferencias de esta demostración local" />
      <Panel title="Datos comerciales">
        <form
          key={generation}
          className="formgrid"
          onSubmit={async (e) => {
            e.preventDefault()
            const v = values(e.currentTarget)
            await run((x, c) => {
              const tax = cents(v.tax)
              check(tax <= 10000 && v.company.trim(), 'Verifica la empresa y el impuesto')
              x.settings = {
                company: v.company,
                info: v.info,
                logo,
                currency: v.currency,
                tax,
                alerts: !!v.alerts,
                ticket: v.ticket,
                home: v.home,
              }
              log(x, c, 'Configuración actualizada', v.company)
            })
          }}
        >
          <ImageField value={logo} set={set} />
          <Input label="Nombre de empresa" maxLength={36} name="company" defaultValue={s.company} />
          <Input label="Información comercial" name="info" maxLength={75} defaultValue={s.info} />
          <Field label="Símbolo de moneda (sin conversión)">
            <Select options={['S/', '$', '€']} name="currency" defaultValue={s.currency} />
          </Field>
          <Input
            label="Impuesto de demostración (%)"
            name="tax"
            type="number"
            step=".01"
            min="0"
            max="100"
            defaultValue={s.tax / 100}
          />
          <Field label="Formato del ticket">
            <Select options={['A4', '80 mm']} name="ticket" defaultValue={s.ticket} />
          </Field>
          <Field label="Sucursal predeterminada">
            <Select name="home" options={d.branches} defaultValue={s.home} />
          </Field>
          <label className="row">
            <input type="checkbox" name="alerts" defaultChecked={s.alerts} />
            Indicador de notificaciones
          </label>
          <label className="row">
            <input type="checkbox" checked={dark} onChange={toggle} />
            Modo oscuro
          </label>
          <footer>
            <Button type="submit">Guardar cambios</Button>
          </footer>
        </form>
      </Panel>
      <Panel title="Datos locales">
        <p>Recupera el catálogo y el historial originales de la demostración.</p>
        <Confirm
          title="Restablecer datos de demostración"
          variant="danger"
          note="Se perderán todas las operaciones y cambios locales. Esta acción es irreversible."
          action={async () => {
            await reset()
            refresh((g) => g + 1)
            set('')
          }}
        />
      </Panel>
    </>
  )
}
