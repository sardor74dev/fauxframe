import assert from 'node:assert/strict'

import {
    createRng,
    randomInt,
    randomItem,
    generateSeed
} from '../src/utils/random.js'

const rng1 = createRng('12345', 'en_US', 1, 'movie')
const rng2 = createRng('12345', 'en_US', 1, 'movie')
const rng3 = createRng('54321', 'en_US', 1, 'movie')

const sequence1 = Array.from({ length: 5 }, () => rng1())
const sequence2 = Array.from({ length: 5 }, () => rng2())
const sequence3 = Array.from({ length: 5 }, () => rng3())

assert.deepEqual(sequence1, sequence2)
assert.notDeepEqual(sequence1, sequence3)

console.log('Sequence 1:', sequence1)
console.log('Sequence 2:', sequence2)
console.log('Sequence 3:', sequence3)

const rng = createRng('12345')

console.log('Random integer:', randomInt(rng, 1, 10))
console.log('Random genre:', randomItem(rng, [
    'Action',
    'Drama',
    'Comedy',
    'Horror'
]))

const seed = generateSeed()

assert.ok(BigInt(seed) >= 0n)
assert.ok(BigInt(seed) <= 2n ** 64n - 1n)

console.log('Random seed:', seed)
console.log('All tests passed!')