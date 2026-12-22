import { useId } from 'react'
import type { Product } from '../../types/model'
import { catalog } from '../../database/catalog'
export function Art({ p }: { p: Product }) {
  const id = useId(),
    a = id + 'a',
    s = id + 's',
    f = id + 'f',
    i = p.art ?? catalog.findIndex((x) => x[0] === p.category),
    accent = ['#347dff', '#8657fe', '#0ab8d9', '#eb5378', '#20c9ac'][
      p.sku.charCodeAt(p.sku.length - 1) % 5
    ]
  if (p.image) return <img className="art" src={p.image} alt={p.name} />
  const dark = 'url(#' + a + ')',
    screen = 'url(#' + s + ')',
    fan = 'url(#' + f + ')'
  const display = (
    <>
      <rect x="26" y="16" width="128" height="77" rx="5" fill={dark} />
      <rect x="30" y="20" width="120" height="68" rx="2" fill={screen} />
      <path d="M30 73Q62 13 87 58T150 31V88H30" fill="#75efff" opacity=".4" />
      <path d="M30 82Q65 51 97 70T150 42V88H30" fill="#111555" opacity=".6" />
    </>
  )
  const tower = (
    <>
      <rect x="49" y="10" width="82" height="106" rx="5" fill={dark} />
      <path d="M55 17H91V108H55Z" fill="#395272" />
      {[30, 62, 94].map((y) => (
        <circle key={y} cx="111" cy={y} r="14" fill={fan} />
      ))}
    </>
  )
  const pins = Array.from({ length: 12 }, (_, j) => (
    <rect key={j} x={39 + j * 8} y="82" width="6" height="6" fill="#ddb86c" />
  ))
  const art = [
    <>
      {display}
      <path d="M26 93H154L171 108H9Z" fill="#acb9ce" />
      <path d="M9 108H171L166 113H14Z" fill="#56647d" />
      <path d="M32 95H148L156 102H24Z" fill={dark} />
    </>,
    <>
      <path d="M83 85H97L101 107L126 113H54L79 107Z" fill={dark} />
      {display}
    </>,
    <g transform="rotate(-12 90 65)">
      <rect x="43" y="18" width="94" height="94" rx="6" fill="#185951" />
      <rect
        x="51"
        y="26"
        width="78"
        height="78"
        rx="8"
        fill="#bdc9d9"
        stroke="#8996af"
        strokeWidth="4"
      />
      <text x="90" y="70" fontWeight="bold" textAnchor="middle" fill="#495a76">
        {p.brand}
      </text>
    </g>,
    <>
      {pins}
      <rect x="16" y="33" width="148" height="58" rx="7" fill={dark} />
      {[43, 90, 137].map((x) => (
        <circle key={x} cx={x} cy="62" r="22" fill={fan} />
      ))}
    </>,
    <>
      {pins}
      <rect x="14" y="43" width="152" height="40" rx="4" fill={dark} />
      <path d="M19 43H161" stroke={accent} strokeWidth="7" />
      <text x="90" y="70" fill="white" textAnchor="middle" fontStyle="italic">
        {p.brand}
      </text>
    </>,
    <g transform="rotate(-12 90 65)">
      <rect x="15" y="45" width="150" height="40" rx="3" fill="#132b36" />
      <path stroke="#deb35c" strokeWidth="9" d="M18 48V82" />
      <rect x="37" y="49" width="114" height="32" fill={dark} />
      <text x="93" y="71" fill="white" textAnchor="middle">
        NVMe
      </text>
    </g>,
    <g transform="rotate(22 90 65)">
      <rect x="57" y="10" width="66" height="109" rx="33" fill={dark} />
      <path d="M90 10V58M59 59H121" stroke="black" strokeWidth="2" />
      <rect x="86" y="24" width="8" height="23" rx="4" fill={accent} />
      <path d="M79 85L90 95L101 85" fill="none" stroke={accent} strokeWidth="4" />
    </g>,
    <g transform="rotate(-9 90 65)">
      <rect x="6" y="34" width="168" height="62" rx="4" fill={dark} />
      {Array.from({ length: 70 }, (_, j) => (
        <rect
          key={j}
          x={11 + (j % 14) * 11.4}
          y={39 + Math.floor(j / 14) * 11}
          width="9"
          height="8"
          rx="1"
          fill="#404d67"
          stroke={accent}
        />
      ))}
    </g>,
    <>
      <path d="M43 82V65C43 1 137 1 137 65V82" fill="none" stroke="#1d2636" strokeWidth="14" />
      {[34, 115].map((x) => (
        <rect
          key={x}
          x={x}
          y="58"
          width="31"
          height="53"
          rx="14"
          fill={dark}
          stroke={accent}
          strokeWidth="3"
        />
      ))}
    </>,
    <>
      <rect x="48" y="12" width="84" height="65" fill="#d3deeb" />
      <rect x="21" y="43" width="138" height="58" rx="10" fill={dark} />
      <rect x="42" y="78" width="96" height="19" />
      <path fill="#efefef" stroke="#bbb" d="M50 86H130L139 114H41Z" />
      <circle cx="138" cy="56" r="4" fill={accent} />
    </>,
    <>
      <path d="M33 80L23 22M71 80V14M108 80V14M147 80L157 22" stroke="#303744" strokeWidth="6" />
      <rect x="18" y="70" width="144" height="35" rx="8" fill={dark} />
      <path stroke="#20edac" strokeWidth="4" strokeDasharray="4 6" d="M50 91H130" />
    </>,
    <>
      <rect x="35" y="10" width="110" height="110" rx="3" fill={dark} />
      <rect x="57" y="25" width="43" height="43" fill="#bdd1dd" />
      <path stroke="#71889f" strokeWidth="7" d="M110 20V76M123 20V76M42 83H118M42 98H118" />
    </>,
    <>
      <rect x="29" y="23" width="122" height="84" rx="4" fill={dark} />
      <circle cx="74" cy="65" r="37" fill={fan} />
      <text x="112" y="69" fill="white" fontSize="10">
        ATX
      </text>
    </>,
    tower,
    <g transform="translate(0 12) scale(.85)">
      {display}
      <g transform="translate(105 0) scale(.72 1)">{tower}</g>
      <path stroke="#354358" strokeWidth="9" d="M90 88V107M60 108H120" />
    </g>,
    <>
      <rect x="57" y="68" width="66" height="39" rx="6" fill="#45536a" />
      <rect x="27" y="31" width="126" height="60" rx="28" fill={dark} />
      <circle cx="90" cy="61" r="24" fill={fan} />
    </>,
    <>
      <path d="M60 66Q1 66 28 18" fill="none" stroke="#18263a" strokeWidth="5" />
      <rect x="45" y="43" width="116" height="45" rx="8" fill="#8596af" />
      {[57, 90, 123].map((x) => (
        <rect key={x} x={x} y="57" width="25" height="10" fill={dark} />
      ))}
    </>,
  ]
  return (
    <svg className="art" viewBox="0 0 180 130" role="img" aria-label={p.category}>
      <defs>
        <linearGradient id={a} x2="1" y2="1">
          <stop stopColor="#57637a" />
          <stop offset=".5" stopColor="#171d29" />
          <stop offset="1" stopColor="#343d4c" />
        </linearGradient>
        <linearGradient id={s} x2="1" y2=".5">
          <stop stopColor="#211055" />
          <stop offset=".6" stopColor={accent} />
          <stop offset="1" stopColor="#62e1fb" />
        </linearGradient>
        <radialGradient id={f}>
          <stop stopColor={accent} />
          <stop offset=".3" stopColor="#081025" />
          <stop offset=".8" stopColor="#374363" />
          <stop offset=".9" stopColor={accent} />
          <stop offset="1" stopColor="#071329" />
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="119" rx="64" ry="5" fill="#708098" opacity=".13" />
      {art[i] || (
        <text x="90" y="68" textAnchor="middle" fill={accent}>
          {p.brand}
        </text>
      )}
    </svg>
  )
}
