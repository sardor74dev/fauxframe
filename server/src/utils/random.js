import seedrandom from 'seedrandom'
import { randomBytes } from 'node:crypto'

export function createRng(...parts) {
    return seedrandom(JSON.stringify(parts))
}

export function randomInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min
}

export function randomItem(rng, items) {
    return items[randomInt(rng, 0, items.length - 1)]
}

export function generateSeed() {
    return randomBytes(8).readBigUInt64BE().toString()
}