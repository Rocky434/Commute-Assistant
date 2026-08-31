/** Render TDX bus ETA + stop-status into a short label and a tone class. */
export function formatBusEta(
  estimateSec: number | null,
  stopStatus: number,
): { label: string; tone: string; minutes: number | null } {
  // Status > 0 means the bus is not actively running on this leg
  if (stopStatus === 1) return { label: '尚未發車', tone: 'text-ink-dim', minutes: null }
  if (stopStatus === 2) return { label: '交管不停', tone: 'text-vermillion', minutes: null }
  if (stopStatus === 3) return { label: '末班已過', tone: 'text-ink-dim', minutes: null }
  if (stopStatus === 4) return { label: '今日未營運', tone: 'text-ink-dim', minutes: null }

  if (estimateSec === null) {
    return { label: '—', tone: 'text-ink-dim', minutes: null }
  }

  if (estimateSec <= 30) return { label: '即將進站', tone: 'text-vermillion font-bold', minutes: 0 }

  const minutes = Math.round(estimateSec / 60)
  if (minutes <= 1) return { label: '1 分', tone: 'text-vermillion font-bold', minutes: 1 }
  if (minutes <= 3) return { label: `${minutes} 分`, tone: 'text-marigold-deep font-bold', minutes }
  if (minutes <= 10) return { label: `${minutes} 分`, tone: 'text-marigold-deep', minutes }
  return { label: `${minutes} 分`, tone: 'text-ink-soft', minutes }
}
