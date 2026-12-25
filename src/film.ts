export const width = 160,
  height = 140,
  frames = 48,
  fps = 24,
  columns = 8
export const cycles = [2, 6] as const

// Input is measured in radians, one full turn per pair of keystrokes.
// Keeping this phase across clips avoids a double tap at the threshold.
export function frameAt(phase: number, busy: boolean) {
  const turns = phase / (2 * Math.PI)
  return Math.round((turns * frames) / cycles[busy ? 1 : 0]) % frames
}

export const displayWidth = 224
export function paintFrame(ctx: CanvasRenderingContext2D, sheet: HTMLImageElement, frame: number) {
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(
    sheet,
    (frame % columns) * width,
    Math.floor(frame / columns) * height,
    width,
    height,
    0,
    0,
    width,
    height,
  )
}
