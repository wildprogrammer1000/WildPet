export const busyAt = 75
export type Reading = { cpu: number; memory: number }
export const sources = { higher: 'CPU와 메모리 중 높은 값', cpu: 'CPU', memory: '메모리' }
export const limits = [8, 12, 16] as const
export type Speed = { source: keyof typeof sources; limit: number }
export const defaultSpeed: Speed = { source: 'higher', limit: 12 }

export function loadFor(reading: Reading, source: Speed['source']) {
  return source === 'higher' ? Math.max(reading.cpu, reading.memory) : reading[source]
}

// A full turn is two keystrokes. Raising the ceiling doesn't speed up idle.
export function keysPerSecond(load: number, limit = defaultSpeed.limit) {
  const ratio = Math.max(0, Math.min(100, load)) / 100
  return 0.8 + (limit - 0.8) * ratio ** 2
}

// Give each stroke about four samples at speed, without rendering at 60 Hz when idle.
export function renderHz(rate: number) {
  return Math.min(60, Math.max(8, Math.ceil(rate * 4)))
}

export function smooth(previous: number, next: number) {
  if (Math.abs(next - previous) < 0.1) return next
  return previous + (next - previous) * (next > previous ? 0.55 : 0.28)
}
