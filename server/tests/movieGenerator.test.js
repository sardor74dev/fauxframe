import assert from 'node:assert/strict'
import { generateMovie } from '../src/services/movieGenerator.js'

const params = {
    seed: '123456789',
    locale: 'en_US',
    page: 1,
    movieIndex: 1
}

const movie1 = generateMovie(params)
const movie2 = generateMovie(params)

assert.deepEqual(movie1, movie2)

assert.notDeepEqual(
    movie1,
    generateMovie({ ...params, seed: '987654321' })
)

assert.notDeepEqual(
    movie1,
    generateMovie({ ...params, movieIndex: 2 })
)

assert.notDeepEqual(
    movie1,
    generateMovie({ ...params, page: 2 })
)

assert.notDeepEqual(
    movie1,
    generateMovie({ ...params, locale: 'de_DE' })
)

console.log('All movie generator tests passed!')

for (const locale of ['en_US', 'de_DE']) {
    console.log(`\nLocale: ${locale}`)

    for (let i = 1; i <= 5; i++) {
        console.log(
            generateMovie({
                ...params,
                locale,
                movieIndex: i
            })
        )
    }
}