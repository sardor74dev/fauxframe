import { mkdir, readFile, writeFile, mkdtemp, rm, rename } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const exec = promisify(execFile)

const ROOT = fileURLToPath(new URL('../', import.meta.url))
const CLIPS_DIR = path.join(ROOT, 'public/media/clips')
const MANIFEST_PATH = path.join(ROOT, 'src/data/mediaManifest.json')

const USER_AGENT = 'Fauxframe/0.1 (sardor777ibragimov@gmail.com)'

const ALLOWED_LICENSES = ['CC0', 'CC BY 3.0', 'CC BY 4.0']
const MAX_SIZE = 100 * 1024 * 1024

const ids = [...new Set(process.argv.slice(2))]

if (!ids.length || ids.some(id => !/^\d+$/.test(id))) {
    throw new Error('Provide valid Wikimedia video IDs')
}

await mkdir(CLIPS_DIR, { recursive: true })
await mkdir(path.dirname(MANIFEST_PATH), { recursive: true })

let manifest = []

try {
    manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'))
} catch (error) {
    if (error.code !== 'ENOENT') throw error
}

async function getVideo(id) {
    const params = new URLSearchParams({
        action: 'query',
        pageids: id,
        prop: 'imageinfo',
        iiprop: 'url|mime|size|extmetadata',
        format: 'json',
        formatversion: '2'
    })

    const response = await fetch(
        `https://commons.wikimedia.org/w/api.php?${params}`,
        {
            headers: { 'User-Agent': USER_AGENT }
        }
    )

    if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
    }

    const data = await response.json()

    if (data.error) {
        throw new Error(data.error.info)
    }

    const page = data.query?.pages?.[0]
    const info = page?.imageinfo?.[0]

    if (!info?.mime?.startsWith('video/')) {
        throw new Error(`Invalid video: ${id}`)
    }

    const metadata = info.extmetadata || {}
    const license = metadata.LicenseShortName?.value

    if (!ALLOWED_LICENSES.includes(license)) {
        throw new Error(`Unsupported license: ${license}`)
    }

    if (!info.size || info.size > MAX_SIZE) {
        throw new Error(`Unsupported file size: ${id}`)
    }

    if (license !== 'CC0' && !metadata.Artist?.value) {
        throw new Error(`Missing author information: ${id}`)
    }

    return {
        id,
        title: page.title,
        downloadUrl: info.url,
        source: info.descriptionurl,
        license,
        licenseUrl: metadata.LicenseUrl?.value,
        author: metadata.Artist?.value
    }
}

async function downloadVideo(video, input, attempts = 3) {
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            const response = await fetch(video.downloadUrl, {
                headers: {
                    'User-Agent': USER_AGENT
                },
                signal: AbortSignal.timeout(120000)
            })

            if (!response.ok || !response.body) {
                const error = new Error(
                    `Download failed: ${response.status}`
                )

                error.retryable =
                    response.status >= 500

                throw error
            }

            await pipeline(
                Readable.fromWeb(response.body),
                createWriteStream(input)
            )

            return

        } catch (error) {
            await rm(input, { force: true })

            console.warn(
                `Download attempt ${attempt}/${attempts} failed:`,
                error.message
            )

            if (
                attempt === attempts ||
                error.retryable === false
            ) {
                throw error
            }

            await new Promise(resolve =>
                setTimeout(resolve, attempt * 2000)
            )
        }
    }
}

async function prepareVideo(id) {
    if (manifest.some(video => video.id === id)) {
        console.log(`Skipping ${id}: already prepared`)
        return
    }

    const video = await getVideo(id)

    const tempDir = await mkdtemp(path.join(ROOT, '.media-'))
    const input = path.join(tempDir, 'input.video')
    const output = path.join(tempDir, 'output.mp4')

    const filename = `clip-${id}.mp4`

    try {
        console.log(`Downloading: ${video.title}`)

        await downloadVideo(video, input)

        console.log(`Processing: ${filename}`)

        await exec('ffmpeg', [
            '-nostdin',
            '-i', input,
            '-t', '6',
            '-vf',
            'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=30',
            '-c:v', 'libx264',
            '-crf', '25',
            '-maxrate', '1500k',
            '-bufsize', '3000k',
            '-preset', 'medium',
            '-pix_fmt', 'yuv420p',
            '-movflags', '+faststart',
            '-an',
            output
        ])

        const { stdout } = await exec('ffprobe', [
            '-v', 'error',
            '-show_entries', 'format=duration',
            '-of', 'default=noprint_wrappers=1:nokey=1',
            output
        ])

        const duration = Number(stdout.trim())

        if (!Number.isFinite(duration) || duration < 5.9) {
            throw new Error('Video is too short')
        }

        await rename(output, path.join(CLIPS_DIR, filename))

        manifest.push({
            id: video.id,
            title: video.title,
            path: `/media/clips/${filename}`,
            width: 1280,
            height: 720,
            duration,
            source: video.source,
            author: video.author,
            license: video.license,
            licenseUrl: video.licenseUrl,
            modifications: 'Trimmed, cropped, resized, transcoded and muted'
        })

        manifest.sort((a, b) => a.id.localeCompare(b.id))

        await writeFile(
            MANIFEST_PATH,
            JSON.stringify(manifest, null, 4)
        )

        console.log(`Successfully prepared: ${filename}`)

    } finally {
        await rm(tempDir, { recursive: true, force: true })
    }
}

for (const id of ids) {
    try {
        await prepareVideo(id)
    } catch (error) {
        console.error(`Failed to process ${id}: ${error.message}`)
        process.exitCode = 1
    }
}

console.log(`Total prepared videos: ${manifest.length}`)