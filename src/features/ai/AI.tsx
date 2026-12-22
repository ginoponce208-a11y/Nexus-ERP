import { useState } from 'react'
import { Sparkles, Send } from 'lucide-react'
import { localAssistant, projection, questions } from '../../services/assistant'
import { delta, demand } from '../../services/metrics'
import { money, range, sum } from '../../utils/format'
import { useScope } from '../../stores/app'
import { Button, Empty, Grid, Panel, Stats, Title, Badge } from '../../components/ui'
import { Ranking, Trend } from '../../components/charts/Charts'
export function AI({ mode }: { mode: string }) {
  const { d, b, run } = useScope(),
    [input, set] = useState(''),
    [pending, wait] = useState(false)
  async function ask(text: string) {
    if (!text.trim() || pending) return
    wait(true)
    set('')
    try {
      const result = await localAssistant.answer(d, b, text)
      await run((x) => {
        x.chat.unshift({ q: text, ...result, branch: b })
        x.chat = x.chat.slice(0, 100)
      }, '')
    } finally {
      wait(false)
    }
  }
  if (mode === 'ai')
    return (
      <>
        <Title
          title="Nexus AI"
          sub="Asistente de demostración · Consultas por reglas sobre datos locales"
        />
        <Panel className="assistant">
          <div className="tile t0">
            <Sparkles />
          </div>
          <h2>¿Qué quieres saber de tu negocio?</h2>
          <div className="row wrap">
            {questions.map((q) => (
              <Button variant="outline" size="sm" key={q} onClick={() => ask(q)}>
                {q}
              </Button>
            ))}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              void ask(input)
            }}
          >
            <input
              placeholder="Pregunta por tus ventas, gastos o stock…"
              maxLength={250}
              value={input}
              onChange={(e) => set(e.target.value)}
            />
            <Button type="submit" disabled={pending || !input.trim()} aria-label="Enviar">
              <Send />
            </Button>
          </form>
          {pending && <p role="status">Consultando registros…</p>}
          {d.chat
            .filter((x) => x.branch === b)
            .map((x, i) => (
              <article key={i}>
                <strong>{x.q}</strong>
                <p>{x.a}</p>
                {!!x.values.length && <Ranking items={x.values} />}
              </article>
            ))}
        </Panel>
      </>
    )
  const items = demand(d, b, range(3)),
    f = projection(d, b),
    change = f && delta(f.last, f.prior)
  const restock = (
    <Panel title="Reposición sugerida">
      <p>Demanda de los últimos 30 días más stock mínimo, descontando las existencias actuales.</p>
      <Grid
        heads={['Producto', 'Vendidas', 'Stock', 'Mínimo', 'Reponer']}
        rows={items
          .filter((x) => x.need > 0)
          .map(({ x, units, balance, need }) => [
            x.name,
            units,
            balance,
            x.min,
            <Badge tone="amber">{need} uds.</Badge>,
          ])}
      />
    </Panel>
  )
  if (mode === 'reposicion')
    return (
      <>
        <Title title="Recomendaciones de inventario" />
        {restock}
      </>
    )
  return (
    <>
      <Title
        title="Predicción de ventas"
        sub="Estimación estadística local en base a los últimos 60 días completos"
      />
      {!f ? (
        <Panel>
          <Empty text="Se necesitan al menos 14 días con ventas en los últimos 60 días." />
        </Panel>
      ) : (
        <>
          <Stats
            items={[
              ['Próximos 7 días', money(sum(f.future.slice(0, 7), (x) => x.future))],
              ['Próximos 30 días', money(sum(f.future, (x) => x.future))],
              ['Promedio diario de 7 días', money(Math.round(f.last))],
              ['Variación semanal', change === null ? '—' : change.toFixed(1) + '%'],
            ]}
          />
          <Panel title="Histórico y proyección" action={<Badge>Línea discontinua · Estimación</Badge>}>
            <Trend data={[...f.history, ...f.future]} kind="pronostico" />
            <p>
              Se promedian la media móvil de 7 días y la tendencia de una regresión lineal de 60 días.
              Los resultados pueden variar.
            </p>
          </Panel>
        </>
      )}
      <Panel title="Productos con mayor demanda">
        <Ranking units items={items.slice(0, 5).map((x) => [x.x.name, x.units])} />
      </Panel>
      {restock}
    </>
  )
}
