import { create } from 'zustand'
import type { Data, Session, Change } from '../types/model'
import { LocalRepository, type Repository } from '../database/local'
import { stamp, currency } from '../utils/format'
const db: Repository = new LocalRepository()
type State = {
  data: Data
  session: Session | null
  branch: string
  dark: boolean
  busy: boolean
  toast: string
  error: string
  select: (branch: string) => void
  toggle: () => void
  login: (session: Session | null, remember?: boolean) => void
  notify: (msg: string) => void
  run: (change: Change, msg?: string, branch?: string) => Promise<boolean>
  reset: () => Promise<void>
}
let timer: number
export const useApp = create<State>((set, get) => ({
  data: undefined as unknown as Data,
  session: null,
  branch: '',
  busy: false,
  error: '',
  toast: '',
  dark: localStorage.theme === 'dark',
  select: (branch) => {
    set({ branch })
    sessionStorage.branch = branch
  },
  toggle: () => {
    const dark = !get().dark
    set({ dark })
    localStorage.theme = dark ? 'dark' : 'light'
  },
  login: (session, remember) => {
    localStorage.removeItem('session')
    sessionStorage.removeItem('session')
    if (session) (remember ? localStorage : sessionStorage).session = JSON.stringify(session)
    set({ session })
    get().select(
      session?.role === 'Administrador'
        ? get().data.settings.home
        : get().data.staff.find((s) => s.id === session?.user)?.branch || 'B0',
    )
  },
  notify: (toast) => {
    set({ toast })
    clearTimeout(timer)
    timer = window.setTimeout(() => set({ toast: '' }), 3600)
  },
  run: async (
    change,
    msg = 'Cambios guardados',
    branch = get().branch || get().data.settings.home || 'B0',
  ) => {
    if (get().busy) return false
    set({ busy: true })
    try {
      const data = await db.commit(
        get().data.rev,
        { branch, user: get().session!.user, date: stamp() },
        change,
      )
      currency(data.settings.currency)
      set({ data })
      if (msg) get().notify(msg)
      return true
    } catch (e) {
      get().notify(e instanceof Error ? e.message : 'No se pudo guardar')
      set({ data: await db.load() })
      return false
    } finally {
      set({ busy: false })
    }
  },
  reset: async () => {
    if (get().busy) return
    set({ busy: true })
    try {
      const data = await db.reset()
      currency(data.settings.currency)
      set({ data })
      get().select(data.settings.home)
      get().notify('Demostración restablecida')
    } catch {
      get().notify('No se pudo restablecer')
    } finally {
      set({ busy: false })
    }
  },
}))
export async function init() {
  try {
    const data = await db.load()
    currency(data.settings.currency)
    const session: Session | null = JSON.parse(sessionStorage.session || localStorage.session || 'null')
    const user = data.staff.find((p) => p.id === session?.user && p.active)
    useApp.setState({
      data,
      session: user ? { user: user.id, role: user.role } : null,
      branch:
        user?.role === 'Administrador'
          ? (sessionStorage.branch ?? data.settings.home)
          : user?.branch || 'B0',
    })
  } catch {
    useApp.setState({
      error:
        'No se pudo abrir la demostración. Comprueba el almacenamiento local del navegador y recarga.',
    })
  }
}
export function useScope() {
  const app = useApp()
  const { data: d, session, branch: b } = app
  const branch = b || d.settings.home || 'B0'
  return { ...app, d, b, site: branch, role: session!.role, user: session!.user }
}
