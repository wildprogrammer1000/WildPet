// Paste into the browser console of the local WildPet preview (npm run dev).
// Keep the tab visible. No external packages or changes to the app are needed.
(async () => {
  const canvas = document.querySelector('.stage canvas')
  const controls = document.querySelectorAll('.presets button')
  if (!canvas || !controls.length) throw new Error('Open the local preview first.')
  const ctx = canvas.getContext('2d')
  const original = ctx.drawImage
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const results = []
  let count = 0
  let interrupted = document.hidden
  const onVisibilityChange = () => { interrupted = true }
  document.addEventListener('visibilitychange', onVisibilityChange)
  ctx.drawImage = function (...args) {
    count++
    return original.apply(this, args)
  }
  try {
    for (let run = 1; run <= 3; run++) {
      for (const button of controls) {
        button.click()
        await pause(500)
        if (!button.matches('[aria-pressed=true]')) throw new Error('Preset not selected')
        count = 0
        const start = performance.now()
        await pause(10000)
        const ms = performance.now() - start
        if (interrupted || !canvas.isConnected) throw new Error('Keep the preview tab active.')
        results.push({ run, load: button.textContent, ms: Math.round(ms), draws: count })
      }
    }
  } finally {
    delete ctx.drawImage
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }
  console.table(results)
  return results
})()
