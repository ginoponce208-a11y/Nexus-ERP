import type { Settings } from '../types/model'
import { time, stamp } from '../utils/format'
export type Report = {
  title: string
  period?: string
  heads: string[]
  rows: (string | number)[][]
  summary?: string[]
  ticket?: boolean
}
async function logo(url: string) {
  const img = new Image()
  img.src = url || './branding.svg'
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 110
  canvas.height = 110
  canvas.getContext('2d')!.drawImage(img, 0, 0, 110, 110)
  return canvas.toDataURL()
}
export async function generate(s: Settings, r: Report, kind: 'pdf' | 'print' | 'excel') {
  const mark = await logo(s.logo),
    date = time(stamp()),
    period = r.period || 'Todos los registros',
    foot = 'Demostración · Sin valor fiscal',
    name = r.title.replace(/[^a-zA-Z0-9áéíóúñ -]/g, '')
  if (kind === 'excel') {
    const { default: Excel } = await import('exceljs')
    const wb = new Excel.Workbook(),
      ws = wb.addWorksheet('Nexus', {
        pageSetup: {
          orientation: 'landscape',
          fitToPage: true,
          fitToWidth: 1,
          fitToHeight: 0,
          printTitlesRow: '1:5',
        },
        headerFooter: { oddFooter: '&L' + foot + '&RPágina &P de &N' },
      })
    ws.addImage(wb.addImage({ base64: mark, extension: 'png' }), {
      tl: { col: 0, row: 0 },
      ext: { width: 54, height: 54 },
    })
    for (const text of [s.company + ' · ' + r.title, 'Generado el ' + date, 'Periodo · ' + period])
      ws.addRow(['', text])
    ws.addRow([])
    const head = ws.addRow(r.heads)
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    head.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }
    head.height = 22
    ws.addRows(r.rows)
    for (const [i, h] of r.heads.entries())
      ws.getColumn(i + 1).width = Math.min(
        54,
        Math.max(18, h.length + 5, ...r.rows.map((x) => String(x[i]).length + 4)),
      )
    for (const t of r.summary || []) ws.addRow([t]).font = { bold: true }
    ws.addRow([foot])
    ws.views = [{ state: 'frozen', ySplit: 5 }]
    const href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()])),
      a = document.createElement('a')
    a.href = href
    a.download = name + '.xlsx'
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 30000)
    return
  }
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const small = r.ticket && s.ticket === '80 mm',
    doc = new jsPDF({
      format: small ? [80, 210] : 'a4',
      orientation: r.heads.length > 6 ? 'landscape' : 'portrait',
    }),
    w = doc.internal.pageSize.width,
    h = doc.internal.pageSize.height,
    m = small ? 4 : 14
  doc.addImage(mark, 'PNG', m, 7, 9, 9)
  doc.setFontSize(small ? 9 : 15).text(s.company, m + 11, 13, { maxWidth: w - m * 2 - 11 })
  doc.setFontSize(small ? 7 : 10).text(s.info, m, 21, { maxWidth: w - m * 2 })
  doc.setFontSize(small ? 10 : 14).text(r.title, m, 32)
  doc
    .setFontSize(small ? 7 : 9)
    .text('Generado el ' + date, m, 38)
    .text(period, m, 43)
  autoTable(doc, {
    head: [r.heads],
    body: r.rows,
    startY: 48,
    margin: { left: m, right: m, bottom: 15 },
    styles: { fontSize: small ? 6 : 9, cellPadding: small ? 1 : 2 },
    headStyles: { fillColor: [37, 99, 235] },
  })
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7
  for (const line of r.summary || []) {
    for (const t of doc.splitTextToSize(line, w - m * 2)) {
      if (y > h - 15) {
        doc.addPage()
        y = 14
      }
      doc.text(t, m, y)
      y += 5
    }
  }
  for (let i = 1; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i)
    doc
      .setFontSize(small ? 6 : 8)
      .text(foot, m, h - 6)
      .text(i + ' / ' + doc.getNumberOfPages(), w - m, h - 6, { align: 'right' })
  }
  if (kind === 'pdf') doc.save(name + '.pdf')
  else {
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;width:1px;height:1px;bottom:0;right:0;border:0'
    frame.src = doc.output('bloburl').toString()
    frame.onload = () => frame.contentWindow?.print()
    document.body.append(frame)
    setTimeout(() => {
      URL.revokeObjectURL(frame.src)
      frame.remove()
    }, 120000)
  }
}
