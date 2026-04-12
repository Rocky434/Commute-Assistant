export interface TrainStation {
  id: string
  name: string
  lat: number
  lng: number
  county: string
}

export interface TrainService {
  trainNo: string
  departure: string   // "HH:MM"
  arrival: string     // "HH:MM"
  delayMin: number    // 0 = on time
}
