// One unit is one pixel. Integer scanlines keep the diagonal edges crisp
// at every phase, including the laptop hinge and the cat's moving arms.
export const width = 104
export const height = 76

export type Rect = (color: string, x: number, y: number, w: number, h: number) => void

export function polygon(rect: Rect, color: string, ...points: number[]) {
  const ys = points.filter((_, i) => i % 2)
  const bottom = Math.max(...ys)
  for (let y = Math.min(...ys); y < bottom; y++) {
    const xs: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length
      const x1 = points[i]!,
        y1 = points[i + 1]!,
        y2 = points[j + 1]!
      if (y1 > y !== y2 > y) {
        xs.push(Math.round(x1 + ((y + 0.5 - y1) * (points[j]! - x1)) / (y2 - y1)))
      }
    }
    xs.sort((a, b) => a - b)
    for (let i = 1; i < xs.length; i += 2) {
      rect(color, xs[i - 1]!, y, xs[i]! - xs[i - 1]!, 1)
    }
  }
}
