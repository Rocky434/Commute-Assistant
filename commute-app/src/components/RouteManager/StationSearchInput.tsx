import { useEffect, useRef, useState } from 'react'
import type { TrainStation } from '../../types/train'
import { useTrainStations } from '../../hooks/useTrainStations'

interface Props {
  value: TrainStation | null
  onChange: (station: TrainStation) => void
  placeholder?: string
}

export function StationSearchInput({ value, onChange, placeholder = '搜尋車站...' }: Props) {
  const allStations = useTrainStations()
  const [query, setQuery] = useState(value?.name ?? '')
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Sync label when value prop changes externally
  useEffect(() => {
    setQuery(value?.name ?? '')
  }, [value])

  const matches = query.trim()
    ? allStations.filter((s) => s.name.toLowerCase().includes(query.toLowerCase())).slice(0, 10)
    : []

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        value={query}
        placeholder={placeholder}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        className="w-full border rounded px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-blue-400"
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-10 bg-white border rounded shadow-lg mt-1 w-full max-h-48 overflow-y-auto text-sm">
          {matches.map((s) => (
            <li key={s.id}>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onChange(s); setQuery(s.name); setOpen(false) }}
                className="w-full text-left px-3 py-2 hover:bg-gray-100"
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
