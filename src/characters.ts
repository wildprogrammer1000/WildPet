import names from './characters.json'
import { width, height, frames, columns } from './film.ts'

export type Character = keyof typeof names
export const characters = Object.keys(names) as Character[]
export function characterOrDefault(value: unknown): Character {
  return typeof value === 'string' && Object.hasOwn(names, value) ? (value as Character) : 'A'
}

// Vite bundles the eight PNGs, not the source board or production videos.
const sheets = import.meta.glob<string>('../artwork/frames/[A-D]-*.png', {
  eager: true,
  import: 'default',
  query: '?url',
})

export function sheetUrl(id: Character, mode: 'calm' | 'busy') {
  return sheets['../artwork/frames/' + id + '-' + mode + '.png']!
}

export async function loadCharacter(id: Character) {
  async function decode(mode: 'calm' | 'busy') {
    const image = new Image()
    image.src = sheetUrl(id, mode)
    await image.decode()
    if (image.naturalWidth !== width * columns || image.naturalHeight !== (height * frames) / columns)
      throw new Error('Invalid WildPet frame grid: ' + id + '-' + mode)
    return image
  }
  return Promise.all([decode('calm'), decode('busy')])
}
