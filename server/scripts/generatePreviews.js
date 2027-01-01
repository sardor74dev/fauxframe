import {
    readFileSync,
    mkdirSync,
    statSync
} from 'node:fs'

import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const manifest = JSON.parse(
    readFileSync(
        new URL('../src/data/mediaManifest.json', import.meta.url),
        'utf8'
    )
)

const publicDir = fileURLToPath(
    new URL('../public/', import.meta.url)
)

const outputDir = join(publicDir, 'media', 'previews')

mkdirSync(outputDir, { recursive: true })

let total = 0

for (const clip of manifest) {
    const input = join(
        publicDir,
        clip.path.replace(/^\/+/, '')
    )

    const lastSecond = Math.floor(
        Number(clip.duration) - 0.1
    )

    for (let second = 0; second <= lastSecond; second++) {
        const filename = `clip-${clip.id}-${second}.jpg`

        const output = join(outputDir, filename)

        if (statSync(output, { throwIfNoEntry: false })?.size > 0) {
            continue
        }

        const result = spawnSync('ffmpeg', [
            '-hide_banner',
            '-loglevel', 'error',
            '-y',
            '-ss', String(second),
            '-i', input,
            '-frames:v', '1',
            '-vf', 'scale=640:-2',
            '-q:v', '3',
            output
        ], {
            stdio: 'inherit'
        })

        if (result.error || result.status !== 0) {
            throw new Error(
                `Failed to generate preview: ${filename}`
            )
        }

        total++

        console.log(`Generated: ${filename}`)
    }
}

console.log(`\nGenerated ${total} previews`)