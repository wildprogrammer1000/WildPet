// Paint once per layout change on a low-resolution grid, aligned with the desk.
const sky = document.querySelector('#landscape')
const cat = document.querySelector('#cat')
const ctx = sky.getContext('2d')

function paint() {
  const pixel = innerWidth < 740 ? 2 : 3
  const w = (sky.width = Math.round(sky.clientWidth / pixel))
  const h = (sky.height = Math.round(sky.clientHeight / pixel))
  const floor =
    Math.round((cat.getBoundingClientRect().bottom - sky.getBoundingClientRect().top) / pixel) - 3
  let seed = 67
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function block(x, y, width, height, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height))
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, floor)
  for (const [offset, color] of [
    [0, '#141532'],
    [0.4, '#28265a'],
    [0.69, '#4e4483'],
    [0.87, '#a1689b'],
    [1, '#ffad90'],
  ])
    gradient.addColorStop(offset, color)
  block(0, 0, w, h, gradient)
  for (let i = 0; i < (w * floor) / 390; i++) {
    const x = rand() * w,
      y = rand() * floor * 0.85
    if (innerWidth > 740 && x > w * 0.07 && x < w * 0.46 && y > 42) continue
    const tint = ['#a7a1ff88', '#d2b5ff66', '#fff4b999', '#fffbd9'][i % 4]
    block(x, y, 1, 1, tint)
    if (i % 17 === 0) {
      block(x - 1, y, 3, 1, tint)
      block(x, y - 2, 1, 5, tint)
    }
  }
  const mx = Math.round(w * 0.91),
    my = Math.round(floor * (innerWidth < 740 ? 0.21 : 0.31))
  const glow = ctx.createRadialGradient(mx, my, 6, mx, my, 32)
  glow.addColorStop(0, '#ffc89238')
  glow.addColorStop(1, '#ffc89200')
  block(mx - 32, my - 32, 64, 64, glow)
  for (let y = -9; y <= 9; y++)
    for (let x = -9; x <= 9; x++)
      if (x * x + y * y < 84 && (x - 4) ** 2 + (y + 4) ** 2 > 67) block(mx + x, my + y, 1, 1, '#ffe5aa')

  // Broken strips of sunset cloud and receding wooded hills.
  for (let i = 0; i < 32; i++) {
    const x = rand() * w,
      y = floor - 15 - rand() * 36
    for (let j = 0; j < 5; j++) block(x + rand() * 22, y + rand() * 4, rand() * 28, 1, '#f4a9ca21')
  }
  function pine(x, y, size, color) {
    block(x - 1, y - size, 2, size, color)
    for (let i = 1; i < size * 0.93; i++) {
      const span = Math.floor(
        i * 0.26 * (0.68 + ((i % Math.ceil(size * 0.18)) / size) * 2) + rand() * 1.5,
      )
      block(x - span, y - size + i, span * 2 + 1, 1, color)
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#60518c', '#3a366b', '#24254d'][layer]
    let noise = 0
    for (let x = 0; x < w; x++) {
      noise = noise * 0.96 + rand() * 1.6 - 0.8
      const y =
        floor - 21 + layer * 10 + noise + Math.sin(x / 28 + layer * 4) * 6 + Math.sin(x / 51 + layer) * 7
      block(x, y, 1, h, color)
      if (rand() < 0.27) pine(x, y + 2, 3 + rand() * (4 + layer * 4), color)
    }
  }
  for (const side of [0, 1]) {
    for (let i = 0; i < 16; i++) {
      const d = rand()
      pine((side ? 1 - d * 0.12 : d * 0.12) * w, floor + 4, (1 - d) * rand() * 51 + 16, '#1a1a3b')
    }
    pine(side ? w - 4 : 4, floor + 1, 73, '#14142f')
  }
  block(0, floor, w, h, '#171633')
  for (let x = 0; x < w; x++) {
    const y = floor + Math.floor(Math.sin(x * 0.09) * 1.3 + rand() * 2)
    block(x, y, 1, rand() * 7 + 3, '#292349')
    block(x, y - 1, 1, rand() * 3 + 1, '#544477')
    if (rand() < 0.4) block(x, y - rand() * 4, 1, 4, '#68548b')
    if (rand() < 0.08) {
      const top = y - 3 - Math.floor(rand() * 5)
      block(x, top, 1, y - top, '#6974a0')
      block(x - 1, top, 3, 1, rand() > 0.5 ? '#ffaeae' : '#a598ff')
      block(x, top - 1, 1, 2, '#ffe49b')
    }
    if (rand() < 0.16) block(x, y + rand() * 10 + 5, 2, 1, '#423460')
  }
  const fade = ctx.createLinearGradient(0, floor, 0, h)
  fade.addColorStop(0, '#11122700')
  fade.addColorStop(1, '#111227')
  block(0, floor, w, h, fade)
  if (innerWidth > 740) {
    const shade = ctx.createLinearGradient(0, 0, w * 0.57, 0)
    shade.addColorStop(0, '#13132c48')
    shade.addColorStop(0.6, '#15153370')
    shade.addColorStop(1, '#16153500')
    block(0, 0, w, h, shade)
  }
}
const observer = new ResizeObserver(paint)
observer.observe(sky.parentElement)
observer.observe(cat)
