import { characters, loadCharacter } from '../src/characters.ts'
import names from '../src/characters.json'
import { frameAt, paintFrame } from '../src/film.ts'
import { keysPerSecond, renderHz } from '../src/motion.ts'
import './scenery.js'

const cat = document.querySelector('#cat')
const ctx = cat.getContext('2d')
const mode = document.querySelector('#mode')
const choices = document.querySelector('#choices')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const sheets = new Map()
let index = 0,
  busy = false,
  phase = 0,
  timer,
  last = performance.now()

function draw() {
  clearTimeout(timer)
  const images = sheets.get(characters[index])
  if (!images || document.hidden) return
  const now = performance.now()
  const rate = keysPerSecond(busy ? 90 : 42)
  phase += (Math.min(160, now - last) * rate * Math.PI) / 1000
  last = now
  paintFrame(ctx, images[Number(busy)], frameAt(phase, busy))
  if (!reduced.matches) timer = setTimeout(draw, 1000 / renderHz(rate))
}

async function select(i) {
  index = (i + characters.length) % characters.length
  const id = characters[index]
  if (!sheets.has(id)) sheets.set(id, await loadCharacter(id))
  if (id !== characters[index]) return
  document.querySelector('.name').textContent = names[id]
  cat.setAttribute('aria-label', names[id] + ' 타이핑 미리보기')
  Array.from(choices.children).forEach((button, n) => button.setAttribute('aria-pressed', n === index))
  draw()
}

characters.forEach((id, i) => {
  const button = document.createElement('button')
  button.setAttribute('aria-label', names[id] + ' 선택')
  button.onclick = () => select(i)
  choices.append(button)
})
document.querySelector('#next').onclick = () => select(index + 1)
document.querySelector('#prev').onclick = () => select(index - 1)
mode.onclick = () => {
  busy = !busy
  mode.setAttribute('aria-pressed', busy)
  draw()
}
document.addEventListener('visibilitychange', draw)
reduced.addEventListener('change', draw)
select(0)
