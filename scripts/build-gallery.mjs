import { readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// An offline preview, not part of the always-on desktop bundle.
const film = process.argv.includes('--film')
const result = await build({
  configFile: false,
  build: {
    write: false,
    lib: { entry: 'src/preview/gallery.ts', name: 'WildPetPreview', formats: ['iife'] },
  },
})
const code = result[0].output[0].code
let template = await readFile('src/preview/gallery.html', 'utf8')
if (film) {
  const sheets = []
  for (const name of 'ABCD') {
    for (const mode of ['calm', 'busy']) {
      const png = await readFile('artwork/frames/' + name + '-' + mode + '.png')
      sheets.push('<img alt="" src="data:image/png;base64,' + png.toString('base64') + '">')
    }
  }
  template = template
    .replace('<main>', '<div hidden id="sheets">' + sheets.join('') + '</div><main>')
    .replace('캐릭터 미리보기', '시안 원본 · 프레임 애니메이션')
    .replace('고양이 애니메이션 미리보기', '영상 프레임 미리보기')
    .replace('--sprite:260px', '--sprite:280px')
}
await writeFile(
  film ? 'artwork/WildPet-frames.html' : 'artwork/WildPet-preview.html',
  template.replace('/* gallery */', () => code),
)
