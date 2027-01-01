import { readFile } from 'node:fs/promises'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const exec = promisify(execFile)

const ROOT = fileURLToPath(new URL('../', import.meta.url))

const MANIFEST_PATH = path.join(
    ROOT,
    'src/data/mediaManifest.json'
)

const SEARCH_SCRIPT = path.join(
    ROOT,
    'scripts/searchVideos.js'
)

const PREPARE_SCRIPT = path.join(
    ROOT,
    'scripts/prepareMedia.js'
)

const PREVIEWS_SCRIPT = path.join(
    ROOT,
    'scripts/generatePreviews.js'
)

const categories = JSON.parse(
    await readFile(
        new URL('./mediaCategories.json', import.meta.url),
        'utf8'
    )
)

const TARGET = Number(process.argv[2] || 20)
const planOnly = process.argv.includes('--plan')

const MAX_SOURCE_SIZE = 30 * 1024 * 1024

if (
    !Number.isSafeInteger(TARGET) ||
    TARGET < 1 ||
    TARGET > 500
) {
    throw new Error('Invalid target number of clips')
}

let manifest = []

try {
    manifest = JSON.parse(
        await readFile(MANIFEST_PATH, 'utf8')
    )
} catch (error) {
    if (error.code !== 'ENOENT') throw error
}

const preparedIds = new Set(
    manifest.map(video => String(video.id))
)

const attemptedIds = new Set()

const groups = []

const delay = ms => new Promise(
    resolve => setTimeout(resolve, ms)
)

function runScript(script, args = []) {
    return new Promise((resolve, reject) => {
        const child = spawn(
            process.execPath,
            [script, ...args],
            {
                cwd: ROOT,
                stdio: 'inherit'
            }
        )

        child.on('error', reject)

        child.on('close', code => {
            resolve(code === 0)
        })
    })
}

async function searchCategory(category) {
    const { stdout } = await exec(
        process.execPath,
        [
            SEARCH_SCRIPT,
            category,
            '--json'
        ],
        {
            cwd: ROOT,
            maxBuffer: 4 * 1024 * 1024,
            timeout: 120000
        }
    )

    return JSON.parse(stdout)
}

console.log(`Current clips: ${preparedIds.size}`)
console.log(`Target clips: ${TARGET}`)

if (preparedIds.size >= TARGET && !planOnly) {
    console.log('Target already reached')
    process.exit(0)
}

// Collect candidates
for (const category of categories) {
    console.log(`\nSearching: ${category}`)

    try {
        const videos = await searchCategory(category)

        const candidates = videos
            .filter(video =>
                !preparedIds.has(String(video.id)) &&
                video.size <= MAX_SOURCE_SIZE &&
                video.source &&
                (
                    video.license === 'CC0' ||
                    (video.author && video.licenseUrl)
                )
            )
            .sort((a, b) => a.size - b.size)

        if (candidates.length) {
            groups.push({
                category,
                candidates
            })
        }

        console.log(
            `Found ${candidates.length} candidates`
        )
    } catch (error) {
        console.warn(
            `Search failed: ${error.message}`
        )
    }

    await delay(1000)
}

console.table(
    groups.map(group => ({
        category: group.category,
        candidates: group.candidates.length
    }))
)

if (planOnly) {
    console.log('Planning completed. Nothing downloaded.')
    process.exit(0)
}

// Download candidates using round-robin selection
let attempts = 0

const maxAttempts =
    (TARGET - preparedIds.size) * 3

while (
    preparedIds.size < TARGET &&
    attempts < maxAttempts
) {
    let foundCandidate = false

    for (const group of groups) {
        if (
            preparedIds.size >= TARGET ||
            attempts >= maxAttempts
        ) {
            break
        }

        let candidate = null

        while (group.candidates.length) {
            const video = group.candidates.shift()
            const id = String(video.id)

            if (
                !preparedIds.has(id) &&
                !attemptedIds.has(id)
            ) {
                candidate = video
                break
            }
        }

        if (!candidate) continue

        foundCandidate = true

        const id = String(candidate.id)

        attemptedIds.add(id)
        attempts++

        console.log('\n----------------------------')
        console.log(`Category: ${group.category}`)
        console.log(`Video: ${candidate.title}`)

        const success = await runScript(
            PREPARE_SCRIPT,
            [id]
        )

        if (success) {
            preparedIds.add(id)
        }

        console.log(
            `Progress: ${preparedIds.size}/${TARGET}`
        )

        await delay(1000)
    }

    if (!foundCandidate) break
}

console.log('\nGenerating previews...')

const previewsGenerated = await runScript(
    PREVIEWS_SCRIPT
)

console.log(`\nTotal clips: ${preparedIds.size}`)
console.log(`Download attempts: ${attempts}`)

if (!previewsGenerated || preparedIds.size < TARGET) {
    console.warn('Target not fully completed')
    process.exitCode = 1
} else {
    console.log('Media expansion completed!')
}