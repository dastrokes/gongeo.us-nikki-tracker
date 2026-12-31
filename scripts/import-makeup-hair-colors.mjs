// From the tracker root: node scripts/import-makeup-hair-colors.mjs <renderer>/data/makeup/dyes
// Copies the hair colors the renderer cut (tools/makeup/dyes.mjs) and records their place.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import {
  studioHairColorPath,
  studioHairFolder,
} from '../shared/utils/makeupStudioAssets.ts'

const site = process.argv[2]
if (!site) throw new Error('Provide the rendered hair colors')
const read = async (path) => JSON.parse(await readFile(path, 'utf8'))
const { hairs, tones } = await read('shared/data/makeupStudio.json')
const { colors, rects } = await read(join(site, 'site.json'))
const places = {}
for (const hair of hairs) {
  const folder = studioHairFolder(hair)
  if (rects[hair.id]?.length !== 4)
    throw new Error('Missing hairstyle: ' + hair.id)
  places[folder] = rects[hair.id]
  for (const { id } of colors)
    for (const tone of tones) {
      const file = join(
        'public/images/makeups',
        studioHairColorPath(folder, id, tone) + '.png'
      )
      await mkdir(dirname(file), { recursive: true })
      await copyFile(join(site, hair.id, 'site', id, tone + '.png'), file)
    }
}
await writeFile(
  'shared/data/makeupStudioHairColors.json',
  JSON.stringify({
    colors: colors.map(({ id, swatch }) => ({ id, swatch })),
    rects: places,
  }) + '\n'
)
