import { useState, type ReactNode, type ComponentProps } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  X,
  Search,
  Inbox,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  FileDown,
  Sheet,
  ImagePlus,
  CalendarDays,
} from 'lucide-react'
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { Button } from './button'
import { useApp } from '../../stores/app'
import { periods, range, show, today } from '../../utils/format'

import type { Report } from '../../services/documents'
export { Button }
export function Icon({ title, children, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button size="icon" variant="ghost" title={title} aria-label={title} {...props}>
      {children}
    </Button>
  )
}
export function Modal({
  title,
  children,
  close,
  side = false,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  side?: boolean
  wide?: boolean
}) {
  return (
    <Dialog.Root open onOpenChange={(v) => !v && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className={'modal ' + (side ? 'side ' : '') + (wide ? 'wide' : '')}
        >
          <header className="row between">
            <Dialog.Title>{title}</Dialog.Title>
            <Icon title="Cerrar" onClick={close}>
              <X />
            </Icon>
          </header>
          <div className="modalbody">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
export function Confirm({
  title,
  note,
  action,
  children,
  variant = 'outline',
}: {
  title: string
  note: string
  action: () => void
  children?: ReactNode
  variant?: ComponentProps<typeof Button>['variant']
}) {
  const [open, set] = useState(false)
  return (
    <>
      <Button variant={variant} size="sm" onClick={() => set(true)}>
        {children || title}
      </Button>
      {open && (
        <Modal title={title} close={() => set(false)}>
          <p>{note}</p>
          <footer>
            <Button variant="outline" onClick={() => set(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                set(false)
                action()
              }}
            >
              Confirmar
            </Button>
          </footer>
        </Modal>
      )}
    </>
  )
}
export function Title({
  title,
  sub,
  children,
}: {
  title: string
  sub?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="title between wrap">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      <div className="row wrap">{children}</div>
    </div>
  )
}
export function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={'panel ' + className}>
      {(title || action) && (
        <div className="between wrap panelhead">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
export function Empty({ text = 'Sin registros para esta selección' }: { text?: string }) {
  return (
    <div className="empty">
      <Inbox />
      {text}
    </div>
  )
}
export function Badge({ children, tone = 'blue' }: { children: ReactNode; tone?: string }) {
  return <span className={'badge ' + tone}>{children}</span>
}
export function Field({
  label,
  children,
  full = false,
}: {
  label: string
  children: ReactNode
  full?: boolean
}) {
  return (
    <label className={full ? 'full' : ''}>
      {label}
      {children}
    </label>
  )
}
export function Input({
  label,
  full,
  ...props
}: ComponentProps<'input'> & { label: string; full?: boolean }) {
  return (
    <Field label={label} full={full}>
      <input required {...props} />
    </Field>
  )
}
export type Options = readonly (string | { id: string; name: string })[]
export function Select({
  options,
  placeholder,
  ...props
}: ComponentProps<'select'> & { options: Options; placeholder?: string }) {
  return (
    <select aria-label={placeholder} {...props}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) =>
        typeof o === 'string' ? (
          <option key={o}>{o}</option>
        ) : (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ),
      )}
    </select>
  )
}
export function SearchBox({
  value,
  set,
  placeholder = 'Buscar…',
}: {
  value: string
  set: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="search">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </div>
  )
}
export function ImageField({ value, set }: { value: string; set: (s: string) => void }) {
  const notify = useApp((s) => s.notify)
  return (
    <div className="row full">
      {value && <img className="thumb" src={value} alt="Vista previa" />}
      <label className="btn outline-btn normal row rounded-lg">
        <ImagePlus /> Elegir imagen
        <input
          hidden
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (!file) return
            if (file.size > 1500000 || !/^image\/(png|jpeg|webp)$/.test(file.type))
              return notify('Usa PNG, JPG o WebP de hasta 1,5 MB')
            const reader = new FileReader()
            reader.onload = () => {
              const img = new Image()
              img.onload = () => set(String(reader.result))
              img.onerror = () => notify('Imagen no válida')
              img.src = String(reader.result)
            }
            reader.readAsDataURL(file)
          }}
        />
      </label>
      {value && (
        <Button variant="ghost" onClick={() => set('')}>
          Quitar
        </Button>
      )}
    </div>
  )
}
export function usePeriod(initial = 3) {
  const [index, setIndex] = useState(initial),
    [p, set] = useState(range(initial))
  return {
    p,
    period: show(p.start) + ' – ' + show(p.end),
    filter: (
      <div className="row wrap datefilter">
        <div className="datebox">
          <CalendarDays />
          <select
            aria-label="Periodo"
            value={index}
            onChange={(e) => {
              const i = +e.target.value
              setIndex(i)
              if (i !== 6) set(range(i))
            }}
          >
            {periods.map((n, i) => (
              <option value={i} key={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        {index === 6 && (
          <>
            <input
              type="date"
              aria-label="Desde"
              max={p.end}
              value={p.start}
              onChange={(e) => e.target.value && set({ ...p, start: e.target.value })}
            />
            <input
              aria-label="Hasta"
              type="date"
              min={p.start}
              max={today()}
              value={p.end}
              onChange={(e) => e.target.value && set({ ...p, end: e.target.value })}
            />
          </>
        )}
      </div>
    ),
  }
}
export type Row = ReactNode[]
export function Grid({
  heads,
  rows,
  limit = 10,
  compact = false,
}: {
  heads: string[]
  rows: Row[]
  limit?: number
  compact?: boolean
}) {
  const columns: ColumnDef<Row>[] = heads.map((id, i) => ({
    id,
    accessorFn: (r) => r[i],
    enableSorting: typeof rows[0]?.[i] === 'string' || typeof rows[0]?.[i] === 'number',
  }))
  const table = useReactTable({
    columns,
    data: rows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: limit, pageIndex: 0 } },
  })
  const page = table.getState().pagination.pageIndex,
    count = table.getPageCount()
  if (!rows.length) return <Empty />
  const data =
    page >= count ? table.getPrePaginationRowModel().rows.slice(0, limit) : table.getRowModel().rows
  return (
    <div className={'gridwrap ' + (compact ? 'compact' : '')}>
      <table>
        <thead>
          <tr>
            {table.getAllColumns().map((col) => (
              <th key={col.id}>
                {col.getCanSort() && !compact ? (
                  <button onClick={col.getToggleSortingHandler()}>
                    {col.id}
                    <ArrowUpDown size={12} />
                  </button>
                ) : (
                  col.id
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id}>
              {row.original.map((v, i) => (
                <td key={i} data-label={heads[i]}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {count > 1 && (
        <div className="pagination between">
          <span>{rows.length} registros</span>
          <div className="row">
            <Icon
              title="Página anterior"
              disabled={!page || page >= count}
              onClick={() => table.previousPage()}
            >
              <ChevronLeft />
            </Icon>
            {page >= count ? 1 : page + 1} / {count}
            <Icon
              title="Página siguiente"
              disabled={page < count && page + 1 >= count}
              onClick={() => (page >= count ? table.setPageIndex(1) : table.nextPage())}
            >
              <ChevronRight />
            </Icon>
          </div>
        </div>
      )}
    </div>
  )
}
export function Exports({
  report,
  excel = true,
  pdf = true,
  print = false,
}: {
  report: Report
  excel?: boolean
  pdf?: boolean
  print?: boolean
}) {
  const { data, notify } = useApp()
  async function download(kind: 'excel' | 'pdf' | 'print') {
    try {
      const doc = await import('../../services/documents')
      await doc.generate(data.settings, report, kind)
    } catch {
      notify('No se pudo generar el archivo. Revisa los permisos del navegador.')
    }
  }
  return (
    <div className="row wrap">
      {excel && (
        <Button variant="outline" onClick={() => download('excel')}>
          <Sheet />
          Excel
        </Button>
      )}
      {pdf && (
        <Button variant="outline" onClick={() => download('pdf')}>
          <FileDown />
          PDF
        </Button>
      )}
      {print && (
        <Button variant="outline" onClick={() => download('print')}>
          Imprimir
        </Button>
      )}
    </div>
  )
}
export const values = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>
export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="stats">
      {items.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
