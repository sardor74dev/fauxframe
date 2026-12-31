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

export function probabilisticCount(rng, average) {
    if (
        !Number.isFinite(average) ||
        average < 0 ||
        average > 10
    ) {
        throw new RangeError('Average must be between 0 and 10')
    }
    const whole = Math.floor(average)
    const fraction = average - whole
    return whole + (rng() < fraction ? 1 : 0)
}