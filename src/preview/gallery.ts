import { crew, drawKitten } from './crew.ts'
import { width as oldWidth, height as oldHeight } from '../pixels.ts'
import * as film from '../film.ts'
import {
  busyAt,
  defaultSpeed,
  keysPerSecond,
  limits,
  loadFor,
  renderHz,
  sources,
  type Speed,
} from '../motion.ts'

const cards = document.querySelector<HTMLElement>('#cards')!
const slider = document.querySelector<HTMLInputElement>('#memory')!
const cpuSlider = document.querySelector<HTMLInputElement>('#cpu')!
const cpuMeter = document.querySelector<HTMLElement>('#cpuMeter')!
const source = document.querySelector<HTMLSelectElement>('#source')!
const limit = document.querySelector<HTMLSelectElement>('#limit')!
for (const [value, label] of Object.entries(sources)) source.add(new Option(label, value))
for (const value of limits) limit.add(new Option('초당 ' + value + '타', String(value)))
source.value = defaultSpeed.source
limit.value = String(defaultSpeed.limit)
const meter = document.querySelector<HTMLElement>('#meter')!
const rate = document.querySelector<HTMLElement>('#rate')!
const pause = document.querySelector<HTMLButtonElement>('#pause')!
const mirror = document.querySelector<HTMLButtonElement>('#mirror')!
const modes = document.querySelectorAll<HTMLButtonElement>('[data-mode]')
const size = document.querySelector<HTMLSelectElement>('#size')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const sheets = Array.from(document.querySelectorAll<HTMLImageElement>('#sheets img'))
const width = sheets.length ? film.width : oldWidth
const height = sheets.length ? film.height : oldHeight
let mode = 'auto'
let paused = reduced
let elapsed = 0
let phase = 0
let clock = 0
let last = performance.now()
let autoStart = 0
let timer = 0

const pets = crew.map((name, i) => {
  const card = document.createElement('article')
  const heading = document.createElement('h2')
  const code = document.createElement('span')
  code.textContent = String.fromCharCode(65 + i)
  heading.append(code, name)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.setAttribute('aria-label', name + ' 타자 애니메이션')
  card.append(heading, canvas)
  cards.append(card)
  const ctx = canvas.getContext('2d')!
  return (load: number) => {
    if (sheets.length) {
      const busy = load >= busyAt
      const frame = film.frameAt(phase + i * 1.4, busy)
      const sheet = sheets[i * 2 + Number(busy)]!
      film.paintFrame(ctx, sheet, frame)
      return
    }
    ctx.clearRect(0, 0, width, height)
    drawKitten(
      (color, x, y, w, h) => {
        ctx.fillStyle = color
        ctx.fillRect(x, y, w, h)
      },
      name,
      phase + i * 1.4,
      clock,
      load,
    )
  }
})

function render() {
  clearTimeout(timer)
  const now = performance.now()
  const delta = paused ? 0 : Math.min(160, now - last)
  last = now
  elapsed += delta
  if (mode === 'auto') {
    const progress = (elapsed - autoStart) / 9600
    cpuSlider.value = String(Math.round(55 - 45 * Math.cos(4 * Math.PI * progress)))
    slider.value = String(Math.round(61 - 36 * Math.cos(2 * Math.PI * progress)))
  }
  const memory = Number(slider.value)
  const cpu = Number(cpuSlider.value)
  const load = loadFor({ cpu, memory }, source.value as Speed['source'])
  const speed = keysPerSecond(load, Number(limit.value))
  clock += delta * (1 + speed / 16)
  cpuMeter.textContent = cpu + '%'
  phase += (delta * Math.PI * speed) / 1000
  meter.textContent = memory + '%'
  rate.textContent = (load >= busyAt ? '열혈' : '일반') + ' · 초당 ' + speed.toFixed(1) + '타'
  rate.classList.toggle('busy', load >= busyAt)
  pets.forEach((paint) => paint(load))
  if (!paused && !document.hidden) timer = window.setTimeout(render, 1000 / Math.max(24, renderHz(speed)))
}
function select(next: string) {
  mode = next
  if (mode === 'auto') autoStart = elapsed
  else if (mode !== 'manual') slider.value = cpuSlider.value = mode
  modes.forEach((button) => button.setAttribute('aria-pressed', String(mode === button.dataset.mode)))
  render()
}
modes.forEach((button) => (button.onclick = () => select(button.dataset.mode!)))
slider.oninput = cpuSlider.oninput = () => select('manual')
source.onchange = limit.onchange = render
mirror.onclick = () => mirror.setAttribute('aria-pressed', String(cards.classList.toggle('flip')))
size.onchange = () =>
  cards.style.setProperty(
    '--sprite',
    ((sheets.length ? film.displayWidth : oldWidth * 2) * Number(size.value)) / 100 + 'px',
  )
function playback() {
  pause.textContent = paused ? '▶ 재생' : 'Ⅱ 일시정지'
  last = performance.now()
  render()
}
pause.onclick = () => {
  paused = !paused
  playback()
}
document.addEventListener('visibilitychange', playback)
if (sheets.length) Promise.all(sheets.map((sheet) => sheet.decode())).then(playback)
else playback()
