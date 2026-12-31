import assert from 'node:assert/strict'

import {
    generateCatalog,
    PAGE_SIZE
} from '../src/services/catalogGenerator.js'

const params = {
    seed: '123456789',
    locale: 'en_US',
    page: 1,
    likesAverage: 3.7,
    reviewsAverage: 2.5
}

const first = generateCatalog(params)

assert.deepEqual(first, generateCatalog(params))

assert.equal(first.movies.length, PAGE_SIZE)

const second = generateCatalog({
    ...params,
    page: 2
})

assert.equal(first.movies[0].index, 1)
assert.equal(second.movies[0].index, PAGE_SIZE + 1)

const changedLikes = generateCatalog({
    ...params,
    likesAverage: 10
})

for (let i = 0; i < PAGE_SIZE; i++) {
    const { likes: originalLikes, ...original } = first.movies[i]
    const { likes: newLikes, ...updated } = changedLikes.movies[i]

    assert.deepEqual(original, updated)
    assert.equal(newLikes, 10)
}

const changedReviews = generateCatalog({
    ...params,
    reviewsAverage: 10
})

for (let i = 0; i < PAGE_SIZE; i++) {
    const { reviews: originalReviews, ...original } = first.movies[i]
    const { reviews: newReviews, ...updated } = changedReviews.movies[i]

    assert.deepEqual(original, updated)
    assert.equal(newReviews.length, 10)

    assert.deepEqual(
        newReviews.slice(0, originalReviews.length),
        originalReviews
    )
}

console.log('All catalog generator tests passed!')