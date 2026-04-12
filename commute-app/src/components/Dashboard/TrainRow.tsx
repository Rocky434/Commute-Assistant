import type { TrainService } from '../../types/train'

interface Props {
  service: TrainService
}

export function TrainRow({ service }: Props) {
  const now = new Date()
  const [depH, depM] = service.departure.split(':').map(Number)
  const depTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), depH, depM)
  const isPast = depTime < now

  return (
    <div className={`flex items-center gap-3 py-2.5 px-3 rounded-lg ${isPast ? 'opacity-40' : 'hover:bg-gray-50'}`}>
      <span className="text-xs font-mono font-bold text-gray-700 w-12">{service.trainNo}</span>
      <div className="flex items-center gap-1 flex-1">
        <span className="text-sm font-semibold text-gray-800">{service.departure}</span>
        <span className="text-gray-400 text-xs mx-1">→</span>
        <span className="text-sm text-gray-600">{service.arrival}</span>
      </div>
      {service.delayMin > 0 ? (
        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium">
          +{service.delayMin} 分
        </span>
      ) : (
        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">準時</span>
      )}
    </div>
  )
}
