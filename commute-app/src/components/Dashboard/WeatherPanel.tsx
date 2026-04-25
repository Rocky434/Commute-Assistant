import type { WeatherData } from '../../types/weather'

interface Props {
  weather: WeatherData
}

export function WeatherPanel({ weather }: Props) {
  const hours = weather.hours.slice(0, 24)
  if (hours.length === 0) return null

  const n = hours.length

  // Temperature
  const temps = hours.map((h) => h.temperature)
  const minT = Math.min(...temps)
  const maxT = Math.max(...temps)
  const rangeT = maxT - minT || 1

  // SVG viewBox coords for the line — 100 wide, 50 tall (shapes only, no text)
  const W = 100
  const H = 50
  const PAD = 4

  const tempY = (t: number) => PAD + ((maxT - t) / rangeT) * (H - PAD * 2)
  const tempX = (i: number) => (i / (n - 1)) * W

  const linePoints = hours.map((h, i) => `${tempX(i)},${tempY(h.temperature)}`).join(' ')
  const areaPoints = `0,${H} ${linePoints} ${W},${H}`

  // Precipitation color
  const precipColor = (p: number) => {
    const alpha = 0.15 + (p / 100) * 0.7
    return `rgba(56,189,248,${alpha.toFixed(2)})`
  }

  // Time labels every 4 hours
  const labelHours = hours
    .map((h, i) => ({ label: h.time.slice(11, 16), i }))
    .filter((_, i) => i % 4 === 0)

  return (
    <div className="bg-surface-800 border border-surface-600 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-gray-300 mb-3">🌤️ 今日天氣</h3>

      {/* Temperature line chart */}
      <p className="text-xs text-gray-500 mb-1">氣溫 (°C)</p>
      <div className="relative mb-1" style={{ height: '60px' }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          <polygon points={areaPoints} fill="url(#tempGrad)" />
          <polyline points={linePoints} fill="none" stroke="#fb923c" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>

        {hours.map((h, i) => {
          const isMax = h.temperature === maxT
          const isMin = h.temperature === minT
          if (!isMax && !isMin) return null
          const leftPct = `${(i / (n - 1)) * 100}%`
          const topPct = `${(tempY(h.temperature) / H) * 100}%`
          return (
            <span
              key={i}
              className={`absolute text-[10px] font-medium -translate-x-1/2 ${isMax ? 'text-accent-orange -translate-y-full' : 'text-accent-cyan translate-y-0'}`}
              style={{ left: leftPct, top: topPct }}
            >
              {h.temperature.toFixed(0)}°
            </span>
          )
        })}
      </div>

      {/* Precipitation bar chart */}
      <p className="text-xs text-gray-500 mb-1">降雨機率 (%)</p>
      <div className="relative mb-1" style={{ height: '44px' }}>
        <div className="flex items-end gap-px w-full h-full">
          {hours.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm"
              style={{
                height: `${Math.max(h.precipProb, 2)}%`,
                backgroundColor: precipColor(h.precipProb),
              }}
            />
          ))}
        </div>

        {hours.map((h, i) => {
          if (h.precipProb < 30) return null
          const leftPct = `${((i + 0.5) / n) * 100}%`
          const barPct = (h.precipProb / 100) * 100
          return (
            <span
              key={i}
              className="absolute text-[9px] text-accent-cyan -translate-x-1/2"
              style={{ left: leftPct, bottom: `${barPct + 2}%` }}
            >
              {h.precipProb}
            </span>
          )
        })}
      </div>

      {/* Time axis */}
      <div className="flex justify-between text-[10px] text-gray-600 mt-1">
        {labelHours.map(({ label, i }) => (
          <span key={i}>{label}</span>
        ))}
      </div>
    </div>
  )
}
