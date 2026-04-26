import type { WeatherData } from '../../types/weather'

interface Props {
  weather: WeatherData
}

export function WeatherPanel({ weather }: Props) {
  const hours = weather.hours.slice(0, 24)
  if (hours.length === 0) return null

  const n = hours.length
  const temps = hours.map((h) => h.temperature)
  const minT = Math.min(...temps)
  const maxT = Math.max(...temps)
  const rangeT = maxT - minT || 1

  // Find current hour (closest to now)
  const now = new Date()
  const currentIdx = hours.reduce((acc, h, i) => {
    const t = new Date(h.time).getTime()
    return Math.abs(t - now.getTime()) < Math.abs(new Date(hours[acc].time).getTime() - now.getTime()) ? i : acc
  }, 0)
  const current = hours[currentIdx]

  const W = 200
  const H = 60
  const PAD = 8
  const tempY = (t: number) => PAD + ((maxT - t) / rangeT) * (H - PAD * 2)
  const tempX = (i: number) => (i / (n - 1)) * W

  const linePoints = hours.map((h, i) => `${tempX(i)},${tempY(h.temperature)}`).join(' ')
  const areaPoints = `0,${H} ${linePoints} ${W},${H}`

  // Find max precip
  const maxPrecip = Math.max(...hours.map((h) => h.precipProb))
  const willRain = maxPrecip >= 30
  const peakRainHour = hours.find((h) => h.precipProb === maxPrecip)
  const peakRainLabel = peakRainHour ? peakRainHour.time.slice(11, 16) : '—'

  // Time labels every 6 hours
  const labelHours = hours
    .map((h, i) => ({ label: h.time.slice(11, 16), i }))
    .filter((_, i) => i % 6 === 0)

  return (
    <article className="bg-paper-deep border border-rule shadow-card relative overflow-hidden">
      {/* Top stripe — almanac header */}
      <div className="bg-ink text-paper px-4 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest">
        <span>Forecast · 24h</span>
        <span className="opacity-70">Open-Meteo</span>
      </div>

      <div className="px-5 pt-5 pb-4">
        {/* Hero readout */}
        <div className="grid grid-cols-[auto_1fr_auto] gap-5 items-start mb-5">
          {/* Current temperature — oversized */}
          <div className="flex items-start">
            <span
              className="font-display font-black text-ink leading-[0.82] tracking-tighter"
              style={{ fontSize: '92px', fontVariationSettings: "'opsz' 144, 'SOFT' 50" }}
            >
              {current.temperature.toFixed(0)}
            </span>
            <span className="font-display text-ink-soft text-3xl mt-2 italic">°C</span>
          </div>

          {/* Range */}
          <div className="pt-2 border-l border-rule-soft pl-4">
            <p className="eyebrow mb-1">Range</p>
            <div className="flex items-baseline gap-1.5 font-mono">
              <span className="text-vermillion font-bold tabular-nums text-lg">{maxT.toFixed(0)}°</span>
              <span className="text-ink-dim text-xs">/</span>
              <span className="text-cobalt font-bold tabular-nums text-lg">{minT.toFixed(0)}°</span>
            </div>
            <p className="mt-3 eyebrow mb-1">Sky</p>
            <p className="font-display text-ink text-base italic leading-tight">
              {describeWeather(current.temperature, current.precipProb)}
            </p>
          </div>

          {/* Rain stamp */}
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

        {/* Twin charts — paper aesthetic */}
        <div className="grid grid-cols-1 gap-3">
          {/* Temperature ribbon */}
          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="eyebrow">氣溫 · Temperature</span>
              <span className="text-[10px] font-mono text-ink-dim">°C</span>
            </div>
            <div className="relative" style={{ height: '64px' }}>
              <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="tempPaperGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c83a1f" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#c83a1f" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon points={areaPoints} fill="url(#tempPaperGrad)" />
                <polyline
                  points={linePoints}
                  fill="none"
                  stroke="#c83a1f"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                {/* current marker */}
                <circle
                  cx={tempX(currentIdx)}
                  cy={tempY(current.temperature)}
                  r="2.5"
                  fill="#181311"
                />
              </svg>

              {/* min/max badges */}
              {hours.map((h, i) => {
                const isMax = h.temperature === maxT && i === temps.indexOf(maxT)
                const isMin = h.temperature === minT && i === temps.indexOf(minT)
                if (!isMax && !isMin) return null
                const leftPct = `${(i / (n - 1)) * 100}%`
                const topPct = `${(tempY(h.temperature) / H) * 100}%`
                return (
                  <span
                    key={i}
                    className={`absolute font-mono text-[10px] font-bold -translate-x-1/2 px-1 ${
                      isMax ? 'text-vermillion -translate-y-[120%]' : 'text-cobalt translate-y-2'
                    }`}
                    style={{ left: leftPct, top: topPct }}
                  >
                    {h.temperature.toFixed(0)}°
                  </span>
                )
              })}
            </div>
          </div>

          {/* Precipitation strip */}
          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="eyebrow">降雨機率 · Precipitation</span>
              <span className="text-[10px] font-mono text-ink-dim">%</span>
            </div>
            <div className="relative" style={{ height: '40px' }}>
              <div className="flex items-end gap-px w-full h-full border-b border-rule">
                {hours.map((h, i) => (
                  <div
                    key={i}
                    className="flex-1"
                    style={{
                      height: `${Math.max(h.precipProb, 1.5)}%`,
                      backgroundColor: precipShade(h.precipProb),
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Time axis */}
          <div className="flex justify-between text-[10px] font-mono text-ink-dim tabular-nums pt-0.5">
            {labelHours.map(({ label, i }) => (
              <span key={i}>{label}</span>
            ))}
          </div>
        </div>
      </div>
    </article>
  )
}

function precipShade(p: number) {
  // Cobalt ink, alpha by probability
  const alpha = 0.1 + (p / 100) * 0.85
  return `rgba(31,58,138,${alpha.toFixed(2)})`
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
