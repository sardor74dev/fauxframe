import assert from 'node:assert/strict'

import {
    generateEngagement
} from '../src/services/engagementGenerator.js'

const params = {
    seed: '123456789',
    locale: 'en_US',
    page: 1,
    movieIndex: 1,
    likesAverage: 3.7,
    reviewsAverage: 4
}

const original = generateEngagement(params)

assert.deepEqual(
    original,
    generateEngagement(params)
)

const changedLikes = generateEngagement({
    ...params,
    likesAverage: 10
})

assert.equal(changedLikes.likes, 10)
assert.deepEqual(changedLikes.reviews, original.reviews)

const changedReviews = generateEngagement({
    ...params,
    reviewsAverage: 10
})

assert.equal(changedReviews.likes, original.likes)
assert.equal(changedReviews.reviews.length, 10)

assert.deepEqual(
    changedReviews.reviews.slice(0, original.reviews.length),
    original.reviews
)

assert.deepEqual(
    generateEngagement({
        ...params,
        likesAverage: 0,
        reviewsAverage: 0
    }),
    {
        likes: 0,
        reviews: []
    }
)

const sampleSize = 10000
let totalLikes = 0

for (let i = 1; i <= sampleSize; i++) {
    const result = generateEngagement({
        ...params,
        movieIndex: i,
        likesAverage: 3.7,
        reviewsAverage: 0
    })

    assert.ok(result.likes === 3 || result.likes === 4)

    totalLikes += result.likes
}

const actualAverage = totalLikes / sampleSize

assert.ok(Math.abs(actualAverage - 3.7) < 0.03)

console.log('Expected average:', 3.7)
console.log('Actual average:', actualAverage)
console.log('All engagement generator tests passed!')
console.log(original)