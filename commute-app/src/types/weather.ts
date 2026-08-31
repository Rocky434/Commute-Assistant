export interface HourlyWeather {
  time: string         // "YYYY-MM-DDTHH:MM"
  temperature: number  // Celsius
  precipProb: number   // 0–100
}

export interface WeatherData {
  hours: HourlyWeather[]
}
