import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Line,
  LineChart,
} from 'recharts'
import { useId } from 'react'
import { money, sum } from '../../utils/format'
import type { Pair } from '../../services/metrics'
import { Empty } from '../ui'
export const colors = ['#2563eb', '#14b8a6', '#8b5cf6', '#f59e0b', '#38bdf8', '#fb7185']
const tip = (
  <Tooltip
    contentStyle={{
      background: 'var(--panel)',
      border: '1px solid var(--line)',
      borderRadius: 10,
      fontSize: 12,
    }}
    labelStyle={{ color: 'var(--text)' }}
    formatter={(v) => money(Number(v))}
  />
)
export function Trend({
  data,
  kind = 'ventas',
  height = 245,
}: {
  data: object[]
  kind?: 'ventas' | 'ganancia' | 'flujo' | 'pronostico'
  height?: number
}) {
  const id = useId().replaceAll(':', ''),
    color = kind === 'ganancia' ? '#10b981' : colors[0]
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
      <XAxis
        dataKey="name"
        tickLine={false}
        axisLine={false}
        tickMargin={9}
        minTickGap={22}
        fontSize={11}
        stroke="var(--muted)"
      />
      <YAxis
        width={48}
        tickLine={false}
        axisLine={false}
        fontSize={11}
        stroke="var(--muted)"
        tickFormatter={(x) => (x >= 100000 ? +(x / 100000).toFixed(1) + 'k' : String(x / 100))}
      />
      {tip}
    </>
  )
  return (
    <div style={{ height, width: '100%', minWidth: 0 }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        {kind === 'flujo' ? (
          <BarChart data={data}>
            {axes}
            <Bar dataKey="ingresos" name="Ingresos" fill={colors[0]} radius={4} />
            <Bar dataKey="egresos" name="Egresos" fill={colors[3]} radius={4} />
          </BarChart>
        ) : kind === 'pronostico' ? (
          <LineChart data={data}>
            {axes}
            <Line dataKey="real" name="Histórico" dot={false} strokeWidth={2.5} stroke={colors[0]} />
            <Line
              dataKey="future"
              name="Estimación"
              dot={false}
              strokeDasharray="6 4"
              strokeWidth={2.5}
              stroke={colors[1]}
            />
          </LineChart>
        ) : (
          <AreaChart data={data} margin={{ right: 12, top: 8, bottom: 3 }}>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                <stop offset="100%" stopColor={color} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            {axes}
            <Area
              dataKey={kind}
              type="monotone"
              name={kind === 'ventas' ? 'Ventas' : 'Utilidad'}
              fill={'url(#' + id + ')'}
              stroke={color}
              strokeWidth={2.7}
              animationDuration={450}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
export function Donut({ items }: { items: Pair[] }) {
  const data = items.slice(0, 5)
  if (items.length > 5) data.push(['Otros', sum(items.slice(5), (x) => x[1])])
  const total = sum(data, (x) => x[1])
  return total ? (
    <div className="donut">
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart>
            <Pie
              data={data.map(([name, value]) => ({ name, value }))}
              dataKey="value"
              innerRadius="69%"
              outerRadius="97%"
              paddingAngle={2}
              stroke="none"
              animationDuration={280}
            >
              {data.map((x, i) => (
                <Cell key={x[0]} fill={colors[i]} />
              ))}
            </Pie>
            {tip}
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="legend">
        {data.map(([name, x], i) => (
          <div className="between" key={name}>
            <span>
              <i style={{ background: colors[i] }} />
              {name}
            </span>
            <b>{((x * 100) / total).toFixed(1)}%</b>
          </div>
        ))}
      </div>
    </div>
  ) : (
    <Empty />
  )
}
export function Ranking({ items, units = false }: { items: Pair[]; units?: boolean }) {
  return items.length ? (
    <div className="ranking">
      {items.slice(0, 6).map(([name, x], i) => (
        <div key={name}>
          <div className="between">
            <span>{name}</span>
            <strong>{units ? x + ' uds.' : money(x)}</strong>
          </div>
          <div className="track">
            <div style={{ background: colors[i], width: (x / (items[0][1] || 1)) * 100 + '%' }} />
          </div>
        </div>
      ))}
    </div>
  ) : (
    <Empty />
  )
}
