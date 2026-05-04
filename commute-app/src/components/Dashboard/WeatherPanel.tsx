import type { WeatherData } from '../../types/weather'

interface Props {
  weather: WeatherData
}

const WINDOW_HOURS = 24
const W = 240        // SVG viewBox width — chart scales to container
const H_TEMP = 64    // temperature panel height
const H_RAIN = 44    // precipitation panel height
const PAD_X = 4      // horizontal inner padding (so endpoints don't touch edges)

export function WeatherPanel({ weather }: Props) {
  const allHours = weather.hours
  if (allHours.length === 0) return null

  // Anchor the 24h window at the hour closest to "now".
  const now = new Date()
  const startIdx = allHours.reduce((acc, h, i) => {
    const t = new Date(h.time).getTime()
    return Math.abs(t - now.getTime()) < Math.abs(new Date(allHours[acc].time).getTime() - now.getTime())
      ? i : acc
  }, 0)
  const hours = allHours.slice(startIdx, startIdx + WINDOW_HOURS)
  if (hours.length === 0) return null

  const n = hours.length
  const current = hours[0]

  const temps = hours.map((h) => h.temperature)
  const minT = Math.min(...temps)
  const maxT = Math.max(...temps)
  const rangeT = maxT - minT || 1
  const minIdx = temps.indexOf(minT)
  const maxIdx = temps.indexOf(maxT)

  const precip = hours.map((h) => h.precipProb)
  const maxPrecip = Math.max(...precip)
  const peakRainIdx = precip.indexOf(maxPrecip)
  const peakRainHour = hours[peakRainIdx]
  const willRain = maxPrecip >= 30
  const peakRainLabel = peakRainHour ? peakRainHour.time.slice(11, 16) : '—'

  // Coordinate helpers — temp chart uses domain (minT, maxT), rain chart uses (0, 100).
  const x = (i: number) => PAD_X + (i / (n - 1)) * (W - PAD_X * 2)
  const yTemp = (t: number) => 4 + ((maxT - t) / rangeT) * (H_TEMP - 8)
  const yRain = (p: number) => H_RAIN - (p / 100) * H_RAIN

  // Y-axis temperature ticks — denser scale so middle values are easy to read.
  const tempTicks = (() => {
    const range = maxT - minT
    if (range < 0.5) return [Math.round(maxT)]
    const step = range <= 8 ? 1 : range <= 16 ? 2 : range <= 25 ? 3 : 5
    const start = Math.ceil(minT / step) * step
    const out: number[] = []
    for (let t = start; t <= maxT; t += step) out.push(t)
    return out
  })()

  const tempLine = hours.map((h, i) => `${x(i)},${yTemp(h.temperature)}`).join(' ')
  const tempArea = `${PAD_X},${H_TEMP} ${tempLine} ${W - PAD_X},${H_TEMP}`

  // Hour labels: every 3 hours (00, 03, 06, …). Each shown only if its index lies in window.
  const hourTicks = hours
    .map((h, i) => ({ hour: parseInt(h.time.slice(11, 13), 10), i }))
    .filter(({ hour }) => hour % 3 === 0)

  // Threshold line for rain (30%) shown as reference.
  const rainThresholdY = yRain(30)

  return (
    <article className="bg-paper-deep border border-rule shadow-card relative overflow-hidden">
      {/* Top stripe — almanac header */}
      <div className="bg-ink text-paper px-4 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest">
        <span>Forecast · 未來 24 小時</span>
        <span className="opacity-70">Open-Meteo</span>
      </div>

      <div className="px-5 pt-5 pb-4">
        {/* Hero readout */}
        <div className="grid grid-cols-[auto_1fr_auto] gap-5 items-start mb-4">
          <div className="flex items-start">
            <span
              className="font-display font-black text-ink leading-[0.82] tracking-tighter"
              style={{ fontSize: '92px', fontVariationSettings: "'opsz' 144, 'SOFT' 50" }}
            >
              {current.temperature.toFixed(0)}
            </span>
            <span className="font-display text-ink-soft text-3xl mt-2 italic">°C</span>
          </div>

          <div className="pt-2 border-l border-rule-soft pl-4">
            <p className="eyebrow mb-1">高 / 低 · range</p>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-vermillion font-bold tabular-nums text-lg">{maxT.toFixed(0)}°</span>
              <span className="text-ink-dim text-xs">/</span>
              <span className="text-cobalt font-bold tabular-nums text-lg">{minT.toFixed(0)}°</span>
            </div>
            <p className="mt-3 eyebrow mb-1">天氣 · sky</p>
            <p className="font-display text-ink text-base italic leading-tight">
              {describeWeather(current.temperature, current.precipProb)}
            </p>
          </div>

          <div className="self-start">
            {willRain ? (
              <div className="text-center">
                <div className="stamp w-14 h-14 flex-col gap-0 text-vermillion shadow-stamp">
                  <span className="text-[20px] font-display font-bold leading-none italic">{maxPrecip}</span>
                  <span className="text-[8px] tracking-widest mt-0.5">% RAIN</span>
                </div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-vermillion mt-1.5">
                  ~{peakRainLabel}
                </p>
              </div>
            ) : (
              <div className="text-center opacity-60">
                <div className="w-14 h-14 rounded-full border-2 border-dashed border-ink-dim flex items-center justify-center text-ink-dim font-display italic text-xs">
                  Dry
                </div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-ink-dim mt-1.5">
                  No rain
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="rule-soft mb-3" />

        {/* === Temperature chart === */}
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="eyebrow">氣溫 · temperature</span>
            <span className="text-[10px] font-mono text-ink-dim">°C</span>
          </div>

          <div className="relative" style={{ height: `${H_TEMP}px` }}>
            <svg viewBox={`0 0 ${W} ${H_TEMP}`} className="absolute inset-0 w-full h-full"
                 preserveAspectRatio="none">
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#c83a1f" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#c83a1f" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Six-hour zone separators (subtle vertical guides at 06/12/18) */}
              {hourTicks.filter(({ hour }) => hour % 6 === 0).map(({ i }) => (
                <line key={i} x1={x(i)} x2={x(i)} y1={0} y2={H_TEMP}
                      stroke="#c9bb96" strokeWidth="0.5" strokeDasharray="1 2" />
              ))}

              {/* Y-axis temperature reference lines */}
              {tempTicks.map((t) => (
                <line key={`tg-${t}`} x1={PAD_X} x2={W - PAD_X} y1={yTemp(t)} y2={yTemp(t)}
                      stroke="#c9bb96" strokeWidth="0.4" strokeDasharray="1 3" opacity="0.55" />
              ))}

              <polygon points={tempArea} fill="url(#tempGrad)" />
              <polyline points={tempLine} fill="none" stroke="#c83a1f" strokeWidth="1.6"
                        strokeLinejoin="round" vectorEffect="non-scaling-stroke" />

              {/* NOW marker */}
              <line x1={x(0)} x2={x(0)} y1={0} y2={H_TEMP}
                    stroke="#181311" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.55" />
              <circle cx={x(0)} cy={yTemp(current.temperature)} r="2.4" fill="#181311" />
            </svg>

            {/* Y-axis tick labels (right edge) */}
            {tempTicks.map((t) => (
              <span
                key={`tl-${t}`}
                className="absolute right-0 font-mono text-[8px] text-ink-dim tabular-nums bg-paper-deep px-0.5 -translate-y-1/2 leading-none"
                style={{ top: `${(yTemp(t) / H_TEMP) * 100}%` }}
              >
                {t}°
              </span>
            ))}

            {/* Inline temperature labels along the line at 6-hour marks */}
            {hourTicks
              .filter(({ hour }) => hour % 6 === 0)
              .filter(({ i }) => i !== minIdx && i !== maxIdx && i !== 0)
              .map(({ i }) => (
                <ValueBadge
                  key={`tv-${i}`}
                  x={(x(i) / W) * 100}
                  y={(yTemp(hours[i].temperature) / H_TEMP) * 100}
                  label={`${hours[i].temperature.toFixed(0)}°`}
                  tone="text-ink-soft"
                  anchor="above"
                />
              ))}

            {/* Min / max value badges */}
            <ValueBadge x={x(maxIdx) / W * 100} y={yTemp(maxT) / H_TEMP * 100}
                        label={`${maxT.toFixed(0)}°`} tone="text-vermillion" anchor="above" />
            <ValueBadge x={x(minIdx) / W * 100} y={yTemp(minT) / H_TEMP * 100}
                        label={`${minT.toFixed(0)}°`} tone="text-cobalt" anchor="below" />

            {/* NOW label */}
            <span className="absolute font-mono text-[9px] tracking-widest font-bold text-ink bg-paper-deep px-1
                             -translate-x-1/2 top-0"
                  style={{ left: `${(x(0) / W) * 100}%` }}>
              現在
            </span>
          </div>
        </div>

        {/* === Precipitation chart === */}
        <div className="mt-3">
          <div className="flex items-baseline justify-between mb-1">
            <span className="eyebrow">降雨機率 · precipitation</span>
            <span className="text-[10px] font-mono text-ink-dim">%</span>
          </div>

          <div className="relative" style={{ height: `${H_RAIN}px` }}>
            <svg viewBox={`0 0 ${W} ${H_RAIN}`} className="absolute inset-0 w-full h-full"
                 preserveAspectRatio="none">
              {/* Six-hour zone separators */}
              {hourTicks.filter(({ hour }) => hour % 6 === 0).map(({ i }) => (
                <line key={i} x1={x(i)} x2={x(i)} y1={0} y2={H_RAIN}
                      stroke="#c9bb96" strokeWidth="0.5" strokeDasharray="1 2" />
              ))}

              {/* 30% rain reference line */}
              <line x1={PAD_X} x2={W - PAD_X} y1={rainThresholdY} y2={rainThresholdY}
                    stroke="#1f3a8a" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.45" />

              {/* Bars */}
              {hours.map((h, i) => {
                const cellW = (W - PAD_X * 2) / n
                const bx = x(i) - cellW / 2 + 0.4
                const by = yRain(h.precipProb)
                const bh = H_RAIN - by
                return (
                  <rect key={i} x={bx} y={by} width={cellW - 0.8} height={Math.max(bh, 0.6)}
                        fill={precipFill(h.precipProb)} />
                )
              })}

              {/* NOW marker */}
              <line x1={x(0)} x2={x(0)} y1={0} y2={H_RAIN}
                    stroke="#181311" strokeWidth="0.8" strokeDasharray="2 2" opacity="0.55" />
            </svg>

            {/* 30% reference label */}
            <span className="absolute right-0 font-mono text-[9px] text-cobalt/70 -translate-y-1/2 bg-paper-deep px-1"
                  style={{ top: `${(rainThresholdY / H_RAIN) * 100}%` }}>
              30%
            </span>

            {/* Peak precip label, only if it actually rains */}
            {willRain && (
              <ValueBadge
                x={(x(peakRainIdx) / W) * 100}
                y={(yRain(maxPrecip) / H_RAIN) * 100}
                label={`${maxPrecip}%`}
                tone="text-cobalt-deep font-bold"
                anchor="above"
              />
            )}
          </div>
        </div>

        {/* === Shared hour axis === */}
        <div className="relative h-4 mt-1">
          {hourTicks.map(({ hour, i }) => (
            <span
              key={i}
              className={`absolute font-mono text-[10px] tabular-nums -translate-x-1/2 ${
                hour === 0 ? 'text-ink font-bold' : 'text-ink-dim'
              }`}
              style={{ left: `${(x(i) / W) * 100}%` }}
            >
              {String(hour).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    </article>
  )
}

interface ValueBadgeProps {
  x: number      // percent left
  y: number      // percent top
  label: string
  tone: string
  anchor: 'above' | 'below'
}

function ValueBadge({ x, y, label, tone, anchor }: ValueBadgeProps) {
  const offset = anchor === 'above' ? '-translate-y-[110%]' : 'translate-y-2'
  return (
    <span
      className={`absolute font-mono text-[10px] font-bold tabular-nums -translate-x-1/2 ${offset} ${tone}`}
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      {label}
    </span>
  )
}

function precipFill(p: number): string {
  // Cobalt with stepped opacity — high contrast with paper background.
  if (p >= 70) return 'rgba(31,58,138,0.85)'
  if (p >= 40) return 'rgba(31,58,138,0.55)'
  if (p >= 20) return 'rgba(31,58,138,0.30)'
  if (p >= 5)  return 'rgba(31,58,138,0.15)'
  return 'rgba(31,58,138,0.06)'
}

function describeWeather(temp: number, precip: number): string {
  if (precip >= 70) return '大雨 · 帶傘'
  if (precip >= 40) return '可能下雨'
  if (precip >= 20) return '雲多偶陣雨'
  if (temp >= 30) return '炎熱晴朗'
  if (temp >= 24) return '宜人溫暖'
  if (temp >= 18) return '舒適微涼'
  if (temp >= 12) return '微涼'
  return '寒冷 · 添衣'
}
